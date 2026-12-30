import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { scoreQuiz } from '../domain/quiz.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();

async function canManage(cohortId: string, userId: string, role: string) {
  if (['ADMINISTRATOR', 'SUPER_ADMIN'].includes(role)) return true;
  const cohort = await prisma.cohort.findUnique({ where: { id: cohortId }, include: { staff: { where: { userId } } } });
  return Boolean(cohort && (cohort.instructorId === userId || cohort.staff.length > 0));
}

router.get('/cohorts/:cohortId', requireAuth, async (request, response, next) => {
  try {
    const cohort = await prisma.cohort.findUnique({ where: { id: routeParam(request.params.cohortId) } });
    const staff = await prisma.cohortStaff.findFirst({ where: { cohortId: routeParam(request.params.cohortId), userId: request.auth?.id ?? '' } });
    const enrolment = await prisma.enrolment.findFirst({ where: { cohortId: routeParam(request.params.cohortId), studentId: request.auth?.id ?? '', status: { in: ['CONFIRMED', 'COMPLETED'] } } });
    if (!cohort || (!staff && !enrolment && cohort.instructorId !== (request.auth?.id ?? '') && !['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? 'STUDENT'))) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You cannot access quizzes for this cohort.' } });
      return;
    }
    const quizzes = await prisma.quiz.findMany({
      where: { cohortId: cohort.id },
      include: { questions: { orderBy: { position: 'asc' }, include: { options: { orderBy: { position: 'asc' }, select: { id: true, label: true, position: true } } } } },
    });
    response.status(200).json({ data: { quizzes } });
  } catch (error) { next(error); }
});

router.post('/cohorts/:cohortId', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const schema = z.object({
      courseId: z.uuid(),
      title: z.string().trim().min(3).max(160),
      timeLimitMin: z.number().int().min(1).max(240).optional(),
      passPercent: z.number().int().min(0).max(100).default(60),
      questions: z.array(z.object({
        prompt: z.string().trim().min(5).max(2000),
        kind: z.enum(['SINGLE', 'MULTIPLE']).default('SINGLE'),
        points: z.number().int().min(1).max(100).default(1),
        options: z.array(z.object({ label: z.string().trim().min(1).max(500), isCorrect: z.boolean() })).min(2).max(8),
      })).min(1).max(50),
    });
    const parsed = schema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Review quiz details.', details: parsed.error.flatten() } });
      return;
    }
    const cohort = await prisma.cohort.findUnique({ where: { id: routeParam(request.params.cohortId) } });
    if (!cohort || cohort.courseId !== parsed.data.courseId || !await canManage(cohort.id, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You cannot create a quiz for this cohort.' } });
      return;
    }
    for (const question of parsed.data.questions) {
      const correct = question.options.filter((option) => option.isCorrect).length;
      if (question.kind === 'SINGLE' ? correct !== 1 : correct < 1) {
        response.status(400).json({ error: { code: 'INVALID_ANSWER_KEY', message: 'Each question needs a valid correct answer.' } });
        return;
      }
    }
    const quiz = await prisma.quiz.create({
      data: {
        courseId: cohort.courseId,
        cohortId: cohort.id,
        creatorId: request.auth?.id ?? '',
        title: parsed.data.title,
        timeLimitMin: parsed.data.timeLimitMin,
        passPercent: parsed.data.passPercent,
        questions: {
          create: parsed.data.questions.map((question, index) => ({
            prompt: question.prompt,
            kind: question.kind,
            points: question.points,
            position: index + 1,
            options: { create: question.options.map((option, position) => ({ ...option, position: position + 1 })) },
          })),
        },
      },
    });
    response.status(201).json({ data: { quiz }, message: 'Quiz created.' });
  } catch (error) { next(error); }
});

router.post('/:quizId/start', requireAuth, requireCsrf, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const quiz = await prisma.quiz.findUnique({ where: { id: routeParam(request.params.quizId) } });
    if (!quiz) {
      response.status(404).json({ error: { code: 'QUIZ_NOT_FOUND', message: 'Quiz not found.' } });
      return;
    }
    const enrolment = await prisma.enrolment.findFirst({ where: { cohortId: quiz.cohortId, studentId: request.auth?.id ?? '', status: { in: ['CONFIRMED', 'COMPLETED'] } } });
    if (!enrolment) {
      response.status(403).json({ error: { code: 'NOT_ENROLLED', message: 'You must be enrolled to attempt this quiz.' } });
      return;
    }
    const attempt = await prisma.quizAttempt.create({ data: { quizId: quiz.id, studentId: request.auth?.id ?? '', answers: {} } });
    response.status(201).json({ data: { attempt }, message: 'Quiz attempt started.' });
  } catch (error) { next(error); }
});

router.post('/attempts/:attemptId/submit', requireAuth, requireCsrf, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const parsed = z.object({ answers: z.record(z.string(), z.union([z.string(), z.array(z.string())])) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Submit valid answer selections.' } });
      return;
    }
    const attempt = await prisma.quizAttempt.findUnique({
      where: { id: routeParam(request.params.attemptId) },
      include: {
        quiz: {
          include: {
            questions: { include: { options: true } },
          },
        },
      },
    });
    if (!attempt || attempt.studentId !== (request.auth?.id ?? '')) {
      response.status(404).json({ error: { code: 'ATTEMPT_NOT_FOUND', message: 'Quiz attempt not found.' } });
      return;
    }
    if (attempt.submittedAt) {
      response.status(409).json({ error: { code: 'ATTEMPT_SUBMITTED', message: 'This attempt is already submitted.' } });
      return;
    }
    if (attempt.quiz.timeLimitMin && Date.now() > attempt.startedAt.getTime() + attempt.quiz.timeLimitMin * 60000 + 30000) {
      response.status(409).json({ error: { code: 'TIME_LIMIT_EXCEEDED', message: 'Quiz time limit expired.' } });
      return;
    }
    for (const [questionId, answer] of Object.entries(parsed.data.answers)) {
      const question = attempt.quiz.questions.find((item) => item.id === questionId);
      if (!question) {
        response.status(400).json({ error: { code: 'ANSWER_INVALID', message: 'An answer references an unknown question.' } });
        return;
      }
      const selected = Array.isArray(answer) ? answer : [answer];
      const validOptions = new Set(question.options.map((option) => option.id));
      if (selected.some((id) => !validOptions.has(id))) {
        response.status(400).json({ error: { code: 'ANSWER_INVALID', message: 'An answer references an option outside its question.' } });
        return;
      }
    }
    const score = scoreQuiz(attempt.quiz.questions, parsed.data.answers);
    const updated = await prisma.quizAttempt.update({
      where: { id: attempt.id },
      data: { answers: parsed.data.answers, score: score.score, submittedAt: new Date() },
    });
    const passed = score.maximum > 0 && score.score / score.maximum * 100 >= attempt.quiz.passPercent;
    response.status(200).json({ data: { attempt: updated, result: { ...score, passPercent: attempt.quiz.passPercent, passed } }, message: 'Quiz submitted and scored.' });
  } catch (error) { next(error); }
});

router.get('/mine', requireAuth, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const attempts = await prisma.quizAttempt.findMany({
      where: { studentId: request.auth?.id ?? '' },
      include: { quiz: { select: { id: true, title: true, passPercent: true } } },
      orderBy: { startedAt: 'desc' },
    });
    response.status(200).json({ data: { attempts } });
  } catch (error) { next(error); }
});

export { router as quizzesRouter };
