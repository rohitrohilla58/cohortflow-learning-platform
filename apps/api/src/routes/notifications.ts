import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCsrf } from '../middleware/auth.js';

const router = Router();

router.get('/mine', requireAuth, async (request, response, next) => {
  try {
    const page = Math.max(1, Number(request.query.page ?? 1) || 1);
    const pageSize = Math.min(50, Math.max(1, Number(request.query.pageSize ?? 20) || 20));
    const [items, unread] = await prisma.$transaction([
      prisma.notification.findMany({ where: { userId: request.auth?.id ?? '' }, orderBy: { createdAt: 'desc' }, skip: (page - 1) * pageSize, take: pageSize }),
      prisma.notification.count({ where: { userId: request.auth?.id ?? '', readAt: null } }),
    ]);
    response.status(200).json({ data: { items, unread, page, pageSize } });
  } catch (error) { next(error); }
});

router.patch('/:notificationId/read', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    const item = await prisma.notification.findFirst({ where: { id: routeParam(request.params.notificationId), userId: request.auth?.id ?? '' } });
    if (!item) {
      response.status(404).json({ error: { code: 'NOTIFICATION_NOT_FOUND', message: 'Notification not found.' } });
      return;
    }
    const notification = await prisma.notification.update({ where: { id: item.id }, data: { readAt: new Date() } });
    response.status(200).json({ data: { notification } });
  } catch (error) { next(error); }
});

router.post('/read-all', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    const result = await prisma.notification.updateMany({ where: { userId: request.auth?.id ?? '', readAt: null }, data: { readAt: new Date() } });
    response.status(200).json({ data: { updatedCount: result.count } });
  } catch (error) { next(error); }
});

router.get('/preferences', requireAuth, async (request, response, next) => {
  try {
    const preference = await prisma.preference.findUnique({ where: { userId: request.auth?.id ?? '' } });
    response.status(200).json({ data: { preference } });
  } catch (error) { next(error); }
});

router.patch('/preferences', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    const parsed = z.object({
      emailNotifications: z.boolean().optional(),
      classReminders: z.boolean().optional(),
      assignmentReminders: z.boolean().optional(),
      communityUpdates: z.boolean().optional(),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid notification preferences.' } });
      return;
    }
    const preference = await prisma.preference.upsert({
      where: { userId: request.auth?.id ?? '' },
      update: parsed.data,
      create: { userId: request.auth?.id ?? '', ...parsed.data },
    });
    response.status(200).json({ data: { preference } });
  } catch (error) { next(error); }
});

export { router as notificationsRouter };
