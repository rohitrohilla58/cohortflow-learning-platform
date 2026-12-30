import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();
const rulesSchema = z.object({
  lessonCompletionPercent: z.number().min(0).max(100).default(100),
  attendancePercent: z.number().min(0).max(100).default(75),
  assignmentCompletionPercent: z.number().min(0).max(100).default(100),
  quizPassPercent: z.number().min(0).max(100).default(60),
});

router.get('/mine', requireAuth, async (request, response, next) => {
  try {
    const certificates = await prisma.certificate.findMany({
      where: { studentId: request.auth?.id ?? '' },
      include: { course: { select: { title: true, slug: true } }, cohort: { select: { name: true } } },
      orderBy: { issuedAt: 'desc' },
    });
    response.status(200).json({ data: { certificates } });
  } catch (error) { next(error); }
});

router.post('/enrolments/:enrolmentId/check', requireAuth, requireCsrf, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const userId = request.auth?.id ?? '';
    const enrolment = await prisma.enrolment.findUnique({
      where: { id: routeParam(request.params.enrolmentId) },
      include: {
        cohort: {
          include: {
            course: { include: { modules: { include: { lessons: true } } } },
            sessions: true,
            assignments: true,
            quizzes: { include: { questions: true } },
          },
        },
      },
    });
    if (!enrolment || enrolment.studentId !== userId || !['CONFIRMED', 'COMPLETED'].includes(enrolment.status)) {
      response.status(404).json({ error: { code: 'ENROLMENT_NOT_FOUND', message: 'Confirmed enrolment not found.' } });
      return;
    }

    const lessons = enrolment.cohort.course.modules.flatMap((module) => module.lessons);
    const lessonIds = lessons.map((lesson) => lesson.id);
    const completedLessons = lessonIds.length
      ? await prisma.lessonProgress.count({ where: { userId, lessonId: { in: lessonIds }, completedAt: { not: null } } })
      : 0;
    const lessonPercent = lessonIds.length ? completedLessons / lessonIds.length * 100 : 0;

    const sessionIds = enrolment.cohort.sessions.map((session) => session.id);
    const attendedSessions = sessionIds.length
      ? await prisma.attendance.count({ where: { studentId: userId, sessionId: { in: sessionIds }, attended: true } })
      : 0;
    const attendancePercent = sessionIds.length ? attendedSessions / sessionIds.length * 100 : 100;

    const assignments = enrolment.cohort.assignments;
    const evaluatedAssignments = assignments.length
      ? await prisma.submission.count({ where: { studentId: userId, assignmentId: { in: assignments.map((assignment) => assignment.id) }, status: 'EVALUATED' } })
      : 0;
    const assignmentPercent = assignments.length ? evaluatedAssignments / assignments.length * 100 : 100;

    let passedQuizzes = 0;
    for (const quiz of enrolment.cohort.quizzes) {
      const maximum = quiz.questions.reduce((sum, question) => sum + question.points, 0);
      const attempts = await prisma.quizAttempt.findMany({
        where: { quizId: quiz.id, studentId: userId, submittedAt: { not: null } },
        select: { score: true },
      });
      if (maximum > 0 && attempts.some((attempt) => (attempt.score ?? 0) / maximum * 100 >= quiz.passPercent)) passedQuizzes += 1;
    }
    const quizPercent = enrolment.cohort.quizzes.length ? passedQuizzes / enrolment.cohort.quizzes.length * 100 : 100;

    const parsed = rulesSchema.safeParse(enrolment.cohort.course.completionRules ?? {});
    const rules = parsed.success ? parsed.data : rulesSchema.parse({});
    const metrics = { lessonPercent, attendancePercent, assignmentPercent, quizPercent };
    const complete =
      lessonPercent >= rules.lessonCompletionPercent &&
      attendancePercent >= rules.attendancePercent &&
      assignmentPercent >= rules.assignmentCompletionPercent &&
      quizPercent >= rules.quizPassPercent;

    if (!complete) {
      response.status(200).json({ data: { complete: false, metrics, rules }, message: 'Some course completion requirements are still outstanding.' });
      return;
    }

    const certificate = await prisma.$transaction(async (tx) => {
      await tx.enrolment.update({ where: { id: enrolment.id }, data: { status: 'COMPLETED', completedAt: enrolment.completedAt ?? new Date() } });
      const issued = await tx.certificate.upsert({
        where: { studentId_cohortId: { studentId: userId, cohortId: enrolment.cohortId } },
        update: {},
        create: { studentId: userId, courseId: enrolment.cohort.courseId, cohortId: enrolment.cohortId, verificationId: randomUUID() },
      });
      await tx.auditLog.create({ data: { actorId: userId, action: 'CERTIFICATE_ISSUED_OR_CONFIRMED', entityType: 'Certificate', entityId: issued.id } });
      return issued;
    });
    response.status(201).json({ data: { complete: true, metrics, certificate }, message: 'Congratulations! Your certificate is ready.' });
  } catch (error) { next(error); }
});

router.get('/verify/:verificationId', async (request, response, next) => {
  try {
    const certificate = await prisma.certificate.findUnique({
      where: { verificationId: routeParam(request.params.verificationId) },
      include: { student: { include: { profile: { select: { fullName: true } } } }, course: { select: { title: true } } },
    });
    if (!certificate) {
      response.status(404).json({ error: { code: 'CERTIFICATE_NOT_FOUND', message: 'No certificate matches this verification ID.' } });
      return;
    }
    response.status(200).json({ data: {
      valid: true,
      studentName: certificate.student.profile?.fullName ?? 'Learner',
      courseTitle: certificate.course.title,
      issuedAt: certificate.issuedAt,
      verificationId: certificate.verificationId,
    } });
  } catch (error) { next(error); }
});

router.get('/:certificateId/pdf', requireAuth, async (request, response, next) => {
  try {
    const userId = request.auth?.id ?? '';
    const certificate = await prisma.certificate.findUnique({
      where: { id: routeParam(request.params.certificateId) },
      include: { student: { include: { profile: { select: { fullName: true } } } }, course: { select: { title: true } }, cohort: { select: { name: true } } },
    });
    if (!certificate || (certificate.studentId !== userId && !['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? 'STUDENT'))) {
      response.status(404).json({ error: { code: 'CERTIFICATE_NOT_FOUND', message: 'Certificate not found.' } });
      return;
    }
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([842, 595]);
    const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
    const regular = await pdf.embedFont(StandardFonts.Helvetica);
    const heading = 'CERTIFICATE OF COMPLETION';
    const learner = certificate.student.profile?.fullName ?? 'Learner';
    page.drawRectangle({ x: 24, y: 24, width: 794, height: 547, borderColor: rgb(0.24, 0.29, 0.68), borderWidth: 3 });
    page.drawText('COHORTFLOW', { x: 60, y: 500, size: 14, font: bold, color: rgb(0.24, 0.29, 0.68) });
    page.drawText(heading, { x: (842 - bold.widthOfTextAtSize(heading, 28)) / 2, y: 420, size: 28, font: bold, color: rgb(0.08, 0.12, 0.22) });
    const subtitle = 'This certifies that';
    page.drawText(subtitle, { x: (842 - regular.widthOfTextAtSize(subtitle, 16)) / 2, y: 355, size: 16, font: regular, color: rgb(0.35, 0.39, 0.47) });
    page.drawText(learner, { x: (842 - bold.widthOfTextAtSize(learner, 30)) / 2, y: 300, size: 30, font: bold, color: rgb(0.24, 0.29, 0.68) });
    page.drawText('has successfully completed ' + certificate.course.title, { x: 70, y: 245, size: 16, font: regular, color: rgb(0.18, 0.22, 0.3), maxWidth: 700 });
    page.drawText('Cohort: ' + certificate.cohort.name, { x: 70, y: 180, size: 12, font: regular, color: rgb(0.35, 0.39, 0.47) });
    page.drawText('Issued: ' + certificate.issuedAt.toISOString().slice(0, 10), { x: 70, y: 155, size: 12, font: regular, color: rgb(0.35, 0.39, 0.47) });
    page.drawText('Verification ID: ' + certificate.verificationId, { x: 70, y: 130, size: 10, font: regular, color: rgb(0.35, 0.39, 0.47) });
    const bytes = await pdf.save();
    response.setHeader('Content-Type', 'application/pdf');
    response.setHeader('Content-Disposition', 'attachment; filename="cohortflow-certificate.pdf"');
    response.status(200).send(Buffer.from(bytes));
  } catch (error) { next(error); }
});

export { router as certificatesRouter };
