import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();

router.post('/tickets', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    const parsed = z.object({
      subject: z.string().trim().min(5).max(160),
      description: z.string().trim().min(15).max(5000),
      priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).default('NORMAL'),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a subject and a detailed description.', details: parsed.error.flatten() } });
      return;
    }
    const ticket = await prisma.supportTicket.create({
      data: { requesterId: request.auth?.id ?? '', subject: parsed.data.subject, description: parsed.data.description, priority: parsed.data.priority },
    });
    response.status(201).json({ data: { ticket }, message: 'Support request created.' });
  } catch (error) { next(error); }
});

router.get('/tickets/mine', requireAuth, async (request, response, next) => {
  try {
    const tickets = await prisma.supportTicket.findMany({ where: { requesterId: request.auth?.id ?? '' }, orderBy: { createdAt: 'desc' } });
    response.status(200).json({ data: { tickets } });
  } catch (error) { next(error); }
});

router.get('/tickets', requireAuth, requireRoles('ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const status = typeof request.query.status === 'string' ? request.query.status : undefined;
    const tickets = await prisma.supportTicket.findMany({
      where: status ? { status } : undefined,
      include: { requester: { include: { profile: true } }, assignee: { include: { profile: true } } },
      orderBy: [{ priority: 'desc' }, { createdAt: 'asc' }],
    });
    response.status(200).json({ data: { tickets } });
  } catch (error) { next(error); }
});

router.patch('/tickets/:ticketId', requireAuth, requireCsrf, requireRoles('ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({
      status: z.enum(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']).optional(),
      priority: z.enum(['LOW', 'NORMAL', 'HIGH', 'URGENT']).optional(),
      assigneeId: z.uuid().nullable().optional(),
    }).refine((value) => Object.keys(value).length > 0, 'Provide at least one update.').safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid support ticket update.' } });
      return;
    }
    const ticket = await prisma.supportTicket.update({ where: { id: routeParam(request.params.ticketId) }, data: parsed.data });
    response.status(200).json({ data: { ticket }, message: 'Support ticket updated.' });
  } catch (error) { next(error); }
});

export { router as supportRouter };
