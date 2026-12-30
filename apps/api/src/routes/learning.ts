import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();

router.get('/cohorts/:cohortId', requireAuth, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const userId = request.auth?.id ?? '';
    const enrolment = await prisma.enrolment.findFirst({
      where: { cohortId: routeParam(request.params.cohortId), studentId: userId, status: { in: ['CONFIRMED', 'COMPLETED'] } },
      include: { cohort: { include: { course: true } } },
    });
    if (!enrolment) {
      response.status(404).json({ error: { code: 'ENROLMENT_NOT_FOUND', message: 'You are not enrolled in this cohort.' } });
      return;
    }
    const modules = await prisma.courseModule.findMany({
      where: { courseId: enrolment.cohort.courseId },
      orderBy: { position: 'asc' },
      include: {
        lessons: {
          orderBy: { position: 'asc' },
          include: { progress: { where: { userId }, select: { completedAt: true, lastViewedAt: true } } },
        },
      },
    });
    const lessons = modules.flatMap((module) => module.lessons);
    const completed = lessons.filter((lesson) => lesson.progress.some((item) => item.completedAt !== null)).length;
    response.status(200).json({
      data: {
        course: { id: enrolment.cohort.course.id, title: enrolment.cohort.course.title, slug: enrolment.cohort.course.slug },
        cohort: { id: enrolment.cohort.id, name: enrolment.cohort.name },
        modules: modules.map((module) => ({
          id: module.id,
          title: module.title,
          lessons: module.lessons.map(({ progress, ...lesson }) => ({
            ...lesson,
            completed: progress.some((item) => item.completedAt !== null),
            lastViewedAt: progress[0]?.lastViewedAt ?? null,
          })),
        })),
        progress: { completed, total: lessons.length, percent: lessons.length ? Math.round(completed / lessons.length * 100) : 0 },
      },
    });
  } catch (error) { next(error); }
});

router.post('/lessons/:lessonId/complete', requireAuth, requireCsrf, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const userId = request.auth?.id ?? '';
    const parsed = z.object({ cohortId: z.uuid(), completed: z.boolean().default(true) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide the cohort and completion state.' } });
      return;
    }
    const lesson = await prisma.lesson.findUnique({ where: { id: routeParam(request.params.lessonId) }, include: { module: true } });
    if (!lesson) {
      response.status(404).json({ error: { code: 'LESSON_NOT_FOUND', message: 'Lesson not found.' } });
      return;
    }
    const enrolment = await prisma.enrolment.findFirst({
      where: { cohortId: parsed.data.cohortId, studentId: userId, status: { in: ['CONFIRMED', 'COMPLETED'] }, cohort: { courseId: lesson.module.courseId } },
    });
    if (!enrolment) {
      response.status(403).json({ error: { code: 'NOT_ENROLLED', message: 'You cannot update progress for this lesson.' } });
      return;
    }
    const progress = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId: lesson.id } },
      update: { completedAt: parsed.data.completed ? new Date() : null, lastViewedAt: new Date() },
      create: { userId, lessonId: lesson.id, completedAt: parsed.data.completed ? new Date() : null },
    });
    response.status(200).json({ data: { progress }, message: parsed.data.completed ? 'Lesson marked complete.' : 'Lesson marked incomplete.' });
  } catch (error) { next(error); }
});

router.post('/lessons/:lessonId/viewed', requireAuth, requireCsrf, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const userId = request.auth?.id ?? '';
    const parsed = z.object({ cohortId: z.uuid() }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide the cohort ID.' } });
      return;
    }
    const lesson = await prisma.lesson.findUnique({ where: { id: routeParam(request.params.lessonId) }, include: { module: true } });
    const enrolment = lesson ? await prisma.enrolment.findFirst({
      where: { cohortId: parsed.data.cohortId, studentId: userId, status: { in: ['CONFIRMED', 'COMPLETED'] }, cohort: { courseId: lesson.module.courseId } },
    }) : null;
    if (!lesson || !enrolment) {
      response.status(404).json({ error: { code: 'LESSON_NOT_FOUND', message: 'Lesson not found or access denied.' } });
      return;
    }
    const progress = await prisma.lessonProgress.upsert({
      where: { userId_lessonId: { userId, lessonId: lesson.id } },
      update: { lastViewedAt: new Date() },
      create: { userId, lessonId: lesson.id },
    });
    response.status(200).json({ data: { progress } });
  } catch (error) { next(error); }
});

export { router as learningRouter };
