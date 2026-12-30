import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();

async function canManageCohort(cohortId: string, userId: string, role: string) {
  if (['ADMINISTRATOR', 'SUPER_ADMIN'].includes(role)) return true;
  const cohort = await prisma.cohort.findUnique({ where: { id: cohortId }, include: { staff: { where: { userId } } } });
  return Boolean(cohort && (cohort.instructorId === userId || cohort.staff.length > 0));
}

async function canManageAssignment(assignmentId: string, userId: string, role: string) {
  if (['ADMINISTRATOR', 'SUPER_ADMIN'].includes(role)) return true;
  const assignment = await prisma.assignment.findUnique({
    where: { id: assignmentId },
    include: { cohort: { include: { staff: { where: { userId } } } } },
  });
  return Boolean(assignment && (assignment.creatorId === userId || assignment.cohort.instructorId === userId || assignment.cohort.staff.length > 0));
}

router.get('/cohorts/:cohortId', requireAuth, async (request, response, next) => {
  try {
    const cohort = await prisma.cohort.findUnique({ where: { id: routeParam(request.params.cohortId) } });
    const staff = await prisma.cohortStaff.findFirst({ where: { cohortId: routeParam(request.params.cohortId), userId: request.auth?.id ?? '' } });
    const enrolment = await prisma.enrolment.findFirst({ where: { cohortId: routeParam(request.params.cohortId), studentId: request.auth?.id ?? '', status: { in: ['CONFIRMED', 'COMPLETED'] } } });
    const privileged = ['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? 'STUDENT');
    if (!cohort || (!enrolment && !staff && cohort.instructorId !== (request.auth?.id ?? '') && !privileged)) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You cannot access this cohort.' } });
      return;
    }
    const assignments = await prisma.assignment.findMany({
      where: { cohortId: cohort.id },
      orderBy: { dueAt: 'asc' },
      include: { _count: { select: { submissions: true } } },
    });
    response.status(200).json({ data: { assignments } });
  } catch (error) { next(error); }
});

router.post('/cohorts/:cohortId', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({
      courseId: z.uuid(),
      title: z.string().trim().min(3).max(160),
      instructions: z.string().trim().min(20).max(10000),
      dueAt: z.iso.datetime(),
      maxMarks: z.number().int().min(1).max(10000).default(100),
      allowLate: z.boolean().default(false),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Review assignment details.', details: parsed.error.flatten() } });
      return;
    }
    const cohort = await prisma.cohort.findUnique({ where: { id: routeParam(request.params.cohortId) } });
    if (!cohort || cohort.courseId !== parsed.data.courseId) {
      response.status(404).json({ error: { code: 'COHORT_NOT_FOUND', message: 'Cohort or course not found.' } });
      return;
    }
    if (!await canManageCohort(cohort.id, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You cannot create assignments for this cohort.' } });
      return;
    }
    const assignment = await prisma.assignment.create({
      data: {
        courseId: cohort.courseId,
        cohortId: cohort.id,
        creatorId: request.auth?.id ?? '',
        title: parsed.data.title,
        instructions: parsed.data.instructions,
        dueAt: new Date(parsed.data.dueAt),
        maxMarks: parsed.data.maxMarks,
        allowLate: parsed.data.allowLate,
      },
    });
    response.status(201).json({ data: { assignment }, message: 'Assignment created.' });
  } catch (error) { next(error); }
});

router.post('/:assignmentId/submissions', requireAuth, requireCsrf, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const parsed = z.object({
      textContent: z.string().max(20000).optional(),
      externalUrl: z.url().optional(),
    }).refine((value) => Boolean(value.textContent?.trim() || value.externalUrl), 'Provide written work or a project URL.').safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a written submission or valid project URL.', details: parsed.error.flatten() } });
      return;
    }
    const assignment = await prisma.assignment.findUnique({ where: { id: routeParam(request.params.assignmentId) } });
    if (!assignment) {
      response.status(404).json({ error: { code: 'ASSIGNMENT_NOT_FOUND', message: 'Assignment not found.' } });
      return;
    }
    const enrolment = await prisma.enrolment.findFirst({ where: { cohortId: assignment.cohortId, studentId: request.auth?.id ?? '', status: { in: ['CONFIRMED', 'COMPLETED'] } } });
    if (!enrolment) {
      response.status(403).json({ error: { code: 'NOT_ENROLLED', message: 'You must be enrolled to submit this assignment.' } });
      return;
    }
    const isLate = Date.now() > assignment.dueAt.getTime();
    if (isLate && !assignment.allowLate) {
      response.status(409).json({ error: { code: 'DEADLINE_PASSED', message: 'The submission deadline has passed.' } });
      return;
    }
    const existing = await prisma.submission.findUnique({
      where: { assignmentId_studentId: { assignmentId: assignment.id, studentId: request.auth?.id ?? '' } },
    });
    if (existing && !['RESUBMISSION_REQUESTED', 'DRAFT'].includes(existing.status)) {
      response.status(409).json({ error: { code: 'SUBMISSION_LOCKED', message: 'This submission can only be changed after an instructor requests resubmission.' } });
      return;
    }
    const saved = await prisma.$transaction(async (tx) => {
      const version = existing ? await tx.submissionVersion.count({ where: { submissionId: existing.id } }) + 1 : 1;
      const submission = existing
        ? await tx.submission.update({
            where: { id: existing.id },
            data: { textContent: parsed.data.textContent, externalUrl: parsed.data.externalUrl, status: isLate ? 'LATE' : 'SUBMITTED', submittedAt: new Date() },
          })
        : await tx.submission.create({
            data: { assignmentId: assignment.id, studentId: request.auth?.id ?? '', textContent: parsed.data.textContent, externalUrl: parsed.data.externalUrl, status: isLate ? 'LATE' : 'SUBMITTED', submittedAt: new Date() },
          });
      await tx.submissionVersion.create({
        data: { submissionId: submission.id, version, content: { textContent: parsed.data.textContent ?? null, externalUrl: parsed.data.externalUrl ?? null } },
      });
      return submission;
    });
    response.status(201).json({ data: { submission: saved }, message: isLate ? 'Late submission recorded.' : 'Assignment submitted.' });
  } catch (error) { next(error); }
});

router.get('/:assignmentId/submissions', requireAuth, requireRoles('INSTRUCTOR', 'MENTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    if (!await canManageAssignment(routeParam(request.params.assignmentId), request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You cannot review this assignment.' } });
      return;
    }
    const submissions = await prisma.submission.findMany({
      where: { assignmentId: routeParam(request.params.assignmentId) },
      include: { student: { include: { profile: true } }, versions: { orderBy: { version: 'desc' } } },
      orderBy: { submittedAt: 'asc' },
    });
    response.status(200).json({ data: { submissions } });
  } catch (error) { next(error); }
});

router.post('/:assignmentId/submissions/:submissionId/grade', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'MENTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({
      marks: z.number().int().min(0),
      feedback: z.string().trim().min(3).max(5000),
      requestResubmission: z.boolean().default(false),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide marks and feedback.' } });
      return;
    }
    if (!await canManageAssignment(routeParam(request.params.assignmentId), request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You cannot grade this assignment.' } });
      return;
    }
    const assignment = await prisma.assignment.findUnique({ where: { id: routeParam(request.params.assignmentId) } });
    const submission = await prisma.submission.findFirst({ where: { id: routeParam(request.params.submissionId), assignmentId: routeParam(request.params.assignmentId) } });
    if (!assignment || !submission) {
      response.status(404).json({ error: { code: 'SUBMISSION_NOT_FOUND', message: 'Submission not found.' } });
      return;
    }
    if (parsed.data.marks > assignment.maxMarks) {
      response.status(400).json({ error: { code: 'MARKS_OUT_OF_RANGE', message: 'Marks cannot exceed the assignment maximum.' } });
      return;
    }
    const updated = await prisma.submission.update({
      where: { id: submission.id },
      data: { marks: parsed.data.marks, feedback: parsed.data.feedback, gradedAt: new Date(), status: parsed.data.requestResubmission ? 'RESUBMISSION_REQUESTED' : 'EVALUATED' },
    });
    response.status(200).json({ data: { submission: updated }, message: 'Feedback saved.' });
  } catch (error) { next(error); }
});

export { router as assignmentsRouter };
