import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();

async function cohortAccess(cohortId: string, userId: string, role: string, manage = false) {
  if (['ADMINISTRATOR', 'SUPER_ADMIN'].includes(role)) return true;
  const cohort = await prisma.cohort.findUnique({ where: { id: cohortId }, include: { staff: { where: { userId } } } });
  if (!cohort) return false;
  if (cohort.instructorId === userId || cohort.staff.length > 0) return true;
  if (manage) return false;
  return Boolean(await prisma.enrolment.findFirst({
    where: { cohortId, studentId: userId, status: { in: ['CONFIRMED', 'COMPLETED'] } },
  }));
}

router.get('/cohorts/:cohortId', requireAuth, async (request, response, next) => {
  try {
    if (!await cohortAccess(routeParam(request.params.cohortId), request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You are not a member of this cohort.' } });
      return;
    }
    const sessions = await prisma.liveSession.findMany({ where: { cohortId: routeParam(request.params.cohortId) }, orderBy: { startsAt: 'asc' } });
    response.status(200).json({ data: { sessions } });
  } catch (error) { next(error); }
});

router.post('/cohorts/:cohortId', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({
      title: z.string().trim().min(3).max(160),
      description: z.string().max(2000).optional(),
      meetingUrl: z.url(),
      startsAt: z.iso.datetime(),
      endsAt: z.iso.datetime(),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Review session details.', details: parsed.error.flatten() } });
      return;
    }
    const startsAt = new Date(parsed.data.startsAt);
    const endsAt = new Date(parsed.data.endsAt);
    if (endsAt <= startsAt || !await cohortAccess(routeParam(request.params.cohortId), request.auth?.id ?? '', request.auth?.role ?? 'STUDENT', true)) {
      response.status(403).json({ error: { code: 'FORBIDDEN_OR_INVALID_SCHEDULE', message: 'You cannot schedule this session or its dates are invalid.' } });
      return;
    }
    const session = await prisma.liveSession.create({
      data: { cohortId: routeParam(request.params.cohortId), title: parsed.data.title, description: parsed.data.description, meetingUrl: parsed.data.meetingUrl, startsAt, endsAt },
    });
    response.status(201).json({ data: { session }, message: 'Live session scheduled.' });
  } catch (error) { next(error); }
});

router.get('/:sessionId/join', requireAuth, async (request, response, next) => {
  try {
    const session = await prisma.liveSession.findUnique({ where: { id: routeParam(request.params.sessionId) } });
    if (!session || !await cohortAccess(session.cohortId, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(404).json({ error: { code: 'SESSION_NOT_FOUND', message: 'Session not found or access denied.' } });
      return;
    }
    const now = Date.now();
    if (session.status === 'CANCELLED' || now < session.startsAt.getTime() - 15 * 60 * 1000 || now > session.endsAt.getTime()) {
      response.status(409).json({ error: { code: 'SESSION_NOT_JOINABLE', message: 'The meeting link opens 15 minutes before the session and closes when it ends.' } });
      return;
    }
    response.status(200).json({ data: { meetingUrl: session.meetingUrl } });
  } catch (error) { next(error); }
});

router.patch('/:sessionId/status', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({
      status: z.enum(['LIVE', 'COMPLETED', 'CANCELLED', 'RESCHEDULED']),
      recordingUrl: z.url().optional(),
      notes: z.string().max(8000).optional(),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid session update.' } });
      return;
    }
    const session = await prisma.liveSession.findUnique({ where: { id: routeParam(request.params.sessionId) } });
    if (!session || !await cohortAccess(session.cohortId, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT', true)) {
      response.status(404).json({ error: { code: 'SESSION_NOT_FOUND', message: 'Session not found or access denied.' } });
      return;
    }
    const updated = await prisma.liveSession.update({ where: { id: session.id }, data: parsed.data });
    response.status(200).json({ data: { session: updated } });
  } catch (error) { next(error); }
});

router.post('/:sessionId/attendance', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'MENTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({ studentId: z.uuid(), attended: z.boolean() }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide student and attendance status.' } });
      return;
    }
    const session = await prisma.liveSession.findUnique({ where: { id: routeParam(request.params.sessionId) } });
    if (!session || !await cohortAccess(session.cohortId, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT', true)) {
      response.status(404).json({ error: { code: 'SESSION_NOT_FOUND', message: 'Session not found or access denied.' } });
      return;
    }
    const enrolment = await prisma.enrolment.findFirst({ where: { cohortId: session.cohortId, studentId: parsed.data.studentId, status: { in: ['CONFIRMED', 'COMPLETED'] } } });
    if (!enrolment) {
      response.status(404).json({ error: { code: 'STUDENT_NOT_ENROLLED', message: 'Learner is not enrolled in this cohort.' } });
      return;
    }
    const attendance = await prisma.attendance.upsert({
      where: { sessionId_studentId: { sessionId: session.id, studentId: parsed.data.studentId } },
      update: { attended: parsed.data.attended, joinedAt: parsed.data.attended ? new Date() : null },
      create: { sessionId: session.id, studentId: parsed.data.studentId, attended: parsed.data.attended, joinedAt: parsed.data.attended ? new Date() : null },
    });
    response.status(200).json({ data: { attendance } });
  } catch (error) { next(error); }
});

export { router as sessionsRouter };
