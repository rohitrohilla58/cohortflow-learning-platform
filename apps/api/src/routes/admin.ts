import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();

router.get('/analytics', requireAuth, requireRoles('ADMINISTRATOR', 'SUPER_ADMIN'), async (_request, response, next) => {
  try {
    const [totalUsers, activeUsers, publishedCourses, pendingCourses, activeCohorts, confirmedEnrolments, revenue, openTickets] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { status: 'ACTIVE', deletedAt: null } }),
      prisma.course.count({ where: { status: 'PUBLISHED', deletedAt: null } }),
      prisma.course.count({ where: { status: 'PENDING', deletedAt: null } }),
      prisma.cohort.count({ where: { status: { in: ['ENROLLING', 'ACTIVE'] } } }),
      prisma.enrolment.count({ where: { status: 'CONFIRMED' } }),
      prisma.payment.aggregate({ where: { status: 'SUCCESS' }, _sum: { amountPaise: true } }),
      prisma.supportTicket.count({ where: { status: { in: ['OPEN', 'IN_PROGRESS'] } } }),
    ]);
    response.status(200).json({ data: { totalUsers, activeUsers, publishedCourses, pendingCourses, activeCohorts, confirmedEnrolments, simulatedRevenuePaise: revenue._sum.amountPaise ?? 0, openTickets } });
  } catch (error) { next(error); }
});

router.get('/users', requireAuth, requireRoles('ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const query = typeof request.query.q === 'string' ? request.query.q.trim() : '';
    const users = await prisma.user.findMany({
      where: query ? { OR: [{ email: { contains: query, mode: 'insensitive' } }, { profile: { fullName: { contains: query, mode: 'insensitive' } } }] } : { deletedAt: null },
      include: { profile: true },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    response.status(200).json({ data: { users: users.map(({ passwordHash: _passwordHash, ...user }) => user) } });
  } catch (error) { next(error); }
});

router.patch('/users/:userId/status', requireAuth, requireCsrf, requireRoles('ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({ status: z.enum(['ACTIVE', 'SUSPENDED', 'DEACTIVATED']) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a valid account status.' } });
      return;
    }
    const actorId = request.auth?.id ?? '';
    const target = await prisma.user.findUnique({ where: { id: routeParam(request.params.userId) } });
    if (!target || target.role === 'SUPER_ADMIN' || target.id === actorId) {
      response.status(403).json({ error: { code: 'PROTECTED_ACCOUNT', message: 'This account cannot be changed by this action.' } });
      return;
    }
    const user = await prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({ where: { id: target.id }, data: { status: parsed.data.status } });
      await tx.auditLog.create({ data: { actorId, action: 'USER_STATUS_CHANGED', entityType: 'User', entityId: target.id, metadata: { status: parsed.data.status } } });
      return updated;
    });
    response.status(200).json({ data: { user: { id: user.id, email: user.email, status: user.status } } });
  } catch (error) { next(error); }
});

router.patch('/users/:userId/role', requireAuth, requireCsrf, requireRoles('SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({ role: z.enum(['STUDENT', 'INSTRUCTOR', 'MENTOR', 'ADMINISTRATOR', 'SUPER_ADMIN']) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Select a valid role.' } });
      return;
    }
    const actorId = request.auth?.id ?? '';
    if (routeParam(request.params.userId) === actorId) {
      response.status(409).json({ error: { code: 'SELF_ROLE_CHANGE', message: 'You cannot change your own role.' } });
      return;
    }
    const updated = await prisma.$transaction(async (tx) => {
      const user = await tx.user.update({ where: { id: routeParam(request.params.userId) }, data: { role: parsed.data.role } });
      await tx.auditLog.create({ data: { actorId, action: 'USER_ROLE_CHANGED', entityType: 'User', entityId: user.id, metadata: { role: parsed.data.role } } });
      return user;
    });
    response.status(200).json({ data: { user: { id: updated.id, email: updated.email, role: updated.role } } });
  } catch (error) { next(error); }
});

router.get('/audit-logs', requireAuth, requireRoles('SUPER_ADMIN'), async (_request, response, next) => {
  try {
    const logs = await prisma.auditLog.findMany({
      include: { actor: { select: { email: true, profile: { select: { fullName: true } } } } },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    response.status(200).json({ data: { logs } });
  } catch (error) { next(error); }
});

router.get('/settings', requireAuth, requireRoles('SUPER_ADMIN'), async (_request, response, next) => {
  try {
    const settings = await prisma.setting.findMany({ orderBy: { key: 'asc' } });
    response.status(200).json({ data: { settings } });
  } catch (error) { next(error); }
});

router.put('/settings/:key', requireAuth, requireCsrf, requireRoles('SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({ value: z.unknown() }).safeParse(request.body);
    if (!parsed.success || parsed.data.value === undefined || parsed.data.value === null || !/^[a-zA-Z0-9._-]{2,100}$/.test(routeParam(request.params.key))) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid setting key or value.' } });
      return;
    }
    const jsonValue = JSON.parse(JSON.stringify(parsed.data.value)) as never;
    const setting = await prisma.setting.upsert({
      where: { key: routeParam(request.params.key) },
      update: { value: jsonValue },
      create: { key: routeParam(request.params.key), value: parsed.data.value as Prisma.InputJsonValue },
    });
    await prisma.auditLog.create({ data: { actorId: request.auth?.id ?? '', action: 'SETTING_UPDATED', entityType: 'Setting', entityId: setting.id, metadata: { key: setting.key } } });
    response.status(200).json({ data: { setting } });
  } catch (error) { next(error); }
});

export { router as adminRouter };
