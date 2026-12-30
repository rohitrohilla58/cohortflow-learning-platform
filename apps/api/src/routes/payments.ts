import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();

router.post('/enrolments/:enrolmentId/simulate', requireAuth, requireCsrf, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const parsed = z.object({ outcome: z.enum(['SUCCESS', 'FAILED', 'CANCELLED']) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Choose a simulated payment outcome.' } });
      return;
    }
    const enrolment = await prisma.enrolment.findUnique({
      where: { id: routeParam(request.params.enrolmentId) },
      include: { payments: { orderBy: { createdAt: 'desc' }, take: 1 } },
    });
    if (!enrolment || enrolment.studentId !== (request.auth?.id ?? '')) {
      response.status(404).json({ error: { code: 'ENROLMENT_NOT_FOUND', message: 'Enrolment not found.' } });
      return;
    }
    const payment = enrolment.payments[0];
    if (!payment || payment.provider !== 'SIMULATED') {
      response.status(409).json({ error: { code: 'PAYMENT_UNAVAILABLE', message: 'There is no simulated payment awaiting completion.' } });
      return;
    }
    if (payment.status !== 'PENDING') {
      response.status(200).json({ data: { payment, enrolment }, message: 'This payment has already been processed.' });
      return;
    }

    const status = parsed.data.outcome;
    const result = await prisma.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: payment.id },
        data: {
          status,
          receiptNumber: status === 'SUCCESS' ? 'CF-' + randomUUID().slice(0, 10).toUpperCase() : null,
        },
      });
      const updatedEnrolment = await tx.enrolment.update({
        where: { id: enrolment.id },
        data: { status: status === 'SUCCESS' ? 'CONFIRMED' : 'CANCELLED' },
      });
      await tx.auditLog.create({
        data: {
          actorId: request.auth?.id ?? '',
          action: 'SIMULATED_PAYMENT_' + status,
          entityType: 'Payment',
          entityId: payment.id,
          metadata: { provider: 'SIMULATED', outcome: status },
        },
      });
      return { payment: updatedPayment, enrolment: updatedEnrolment };
    });

    response.status(200).json({
      data: result,
      message: status === 'SUCCESS'
        ? 'Simulated payment successful. Your seat is confirmed.'
        : 'Simulated payment was ' + status.toLowerCase() + '. You can retry while enrolment remains open.',
    });
  } catch (error) {
    next(error);
  }
});

router.get('/mine', requireAuth, async (request, response, next) => {
  try {
    const payments = await prisma.payment.findMany({
      where: { userId: request.auth?.id ?? '' },
      include: { enrolment: { include: { cohort: { include: { course: true } } } } },
      orderBy: { createdAt: 'desc' },
    });
    response.status(200).json({ data: { payments } });
  } catch (error) {
    next(error);
  }
});

export { router as paymentsRouter };
