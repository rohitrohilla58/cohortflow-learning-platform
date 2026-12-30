import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { evaluateEnrolmentEligibility } from '../domain/enrolment.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();

const cohortInput = z.object({
  courseId: z.string().uuid(),
  name: z.string().trim().min(3).max(120),
  startsAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
  enrolmentEndsAt: z.iso.datetime(),
  capacity: z.number().int().min(1).max(500),
});

router.get('/', async (_request, response, next) => {
  try {
    const cohorts = await prisma.cohort.findMany({
      where: { status: 'ENROLLING', course: { status: 'PUBLISHED', deletedAt: null } },
      include: {
        course: { select: { id: true, title: true, slug: true, shortDescription: true, pricePaise: true, currency: true } },
        instructor: { include: { profile: { select: { fullName: true, avatarUrl: true } } } },
        _count: { select: { enrolments: { where: { status: 'CONFIRMED' } } } },
      },
      orderBy: { startsAt: 'asc' },
    });
    response.status(200).json({ data: { cohorts } });
  } catch (error) {
    next(error);
  }
});

router.post('/', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = cohortInput.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Review the cohort schedule and capacity.', details: parsed.error.flatten() } });
      return;
    }
    const startsAt = new Date(parsed.data.startsAt);
    const endsAt = new Date(parsed.data.endsAt);
    const enrolmentEndsAt = new Date(parsed.data.enrolmentEndsAt);
    if (endsAt <= startsAt || enrolmentEndsAt >= startsAt) {
      response.status(400).json({ error: { code: 'INVALID_SCHEDULE', message: 'The cohort must end after it starts and enrolment must close before the start date.' } });
      return;
    }
    const course = await prisma.course.findUnique({ where: { id: parsed.data.courseId } });
    if (!course || course.status !== 'PUBLISHED' || course.deletedAt) {
      response.status(404).json({ error: { code: 'COURSE_UNAVAILABLE', message: 'Only published courses can have cohorts.' } });
      return;
    }
    const isAdmin = ['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? 'STUDENT');
    if (!isAdmin && course.authorId !== (request.auth?.id ?? '') && course.instructorId !== (request.auth?.id ?? '')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You cannot create a cohort for this course.' } });
      return;
    }
    const slug = parsed.data.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '') + '-' + randomUUID().slice(0, 8);
    const cohort = await prisma.cohort.create({
      data: {
        courseId: parsed.data.courseId,
        name: parsed.data.name,
        slug,
        startsAt,
        endsAt,
        enrolmentEndsAt,
        capacity: parsed.data.capacity,
        instructorId: isAdmin ? course.instructorId ?? request.auth?.id ?? '' : request.auth?.id ?? '',
        status: 'ENROLLING',
      },
    });
    response.status(201).json({ data: { cohort }, message: 'Cohort created and opened for enrolment.' });
  } catch (error) {
    next(error);
  }
});

router.get('/:id', async (request, response, next) => {
  try {
    const cohort = await prisma.cohort.findUnique({
      where: { id: routeParam(request.params.id) },
      include: {
        course: { select: { id: true, title: true, slug: true, pricePaise: true, currency: true } },
        instructor: { include: { profile: true } },
        _count: { select: { enrolments: { where: { status: 'CONFIRMED' } } } },
      },
    });
    if (!cohort) {
      response.status(404).json({ error: { code: 'COHORT_NOT_FOUND', message: 'Cohort not found.' } });
      return;
    }
    response.status(200).json({ data: { cohort } });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/enrol', requireAuth, requireCsrf, requireRoles('STUDENT'), async (request, response, next) => {
  try {
    const parsed = z.object({ idempotencyKey: z.uuid() }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'A valid idempotency key is required.' } });
      return;
    }
    for (let attempt = 0; attempt < 3; attempt += 1) {
      try {
        const result = await prisma.$transaction(async (tx) => {
          const cohort = await tx.cohort.findUnique({ where: { id: routeParam(request.params.id) }, include: { course: true } });
          if (!cohort || cohort.course.status !== 'PUBLISHED' || cohort.course.deletedAt) return { error: 'COHORT_NOT_FOUND' as const };
          const existing = await tx.enrolment.findUnique({
            where: { cohortId_studentId: { cohortId: cohort.id, studentId: request.auth?.id ?? '' } },
            include: { payments: true },
          });
          if (existing && ['CONFIRMED', 'PENDING', 'COMPLETED'].includes(existing.status)) return { existing };
          const confirmedCount = await tx.enrolment.count({ where: { cohortId: cohort.id, status: { in: ['CONFIRMED', 'PENDING'] } } });
          const decision = evaluateEnrolmentEligibility({
            cohortStatus: cohort.status,
            enrolmentEndsAt: cohort.enrolmentEndsAt,
            capacity: cohort.capacity,
            confirmedCount,
            alreadyEnrolled: false,
          });
          if (!decision.eligible) return { error: decision.reason };
          const requiresPayment = cohort.course.pricePaise > 0;
          const enrolment = existing
            ? await tx.enrolment.update({ where: { id: existing.id }, data: { status: requiresPayment ? 'PENDING' : 'CONFIRMED', enrolledAt: new Date(), completedAt: null } })
            : await tx.enrolment.create({ data: { cohortId: cohort.id, studentId: request.auth?.id ?? '', status: requiresPayment ? 'PENDING' : 'CONFIRMED' } });
          const payment = requiresPayment
            ? await tx.payment.upsert({
                where: { idempotencyKey: parsed.data.idempotencyKey },
                update: {},
                create: { userId: request.auth?.id ?? '', enrolmentId: enrolment.id, idempotencyKey: parsed.data.idempotencyKey, amountPaise: cohort.course.pricePaise, currency: cohort.course.currency, provider: 'SIMULATED', status: 'PENDING' },
              })
            : null;
          return { enrolment, payment, requiresPayment };
        }, { isolationLevel: 'Serializable' });

        if ('error' in result) {
          const messages: Record<string, string> = {
            COHORT_NOT_FOUND: 'This cohort is not available.',
            COHORT_NOT_OPEN: 'Enrolment is not open for this cohort.',
            DEADLINE_PASSED: 'The enrolment deadline has passed.',
            COHORT_FULL: 'This cohort has reached its capacity.',
            ALREADY_ENROLLED: 'You are already enrolled in this cohort.',
          };
          const errorCode: keyof typeof messages = result.error && result.error in messages ? result.error as keyof typeof messages : 'COHORT_NOT_OPEN';
          response.status(errorCode === 'COHORT_NOT_FOUND' ? 404 : 409).json({ error: { code: errorCode, message: messages[errorCode] ?? 'Enrolment is unavailable.' } });
          return;
        }
        if ('existing' in result) {
          response.status(200).json({ data: { enrolment: result.existing }, message: 'You already have an enrolment for this cohort.' });
          return;
        }
        response.status(201).json({
          data: { enrolment: result.enrolment, payment: result.payment, requiresPayment: result.requiresPayment },
          message: result.requiresPayment ? 'Enrolment reserved. Complete the simulated payment to confirm your seat.' : 'You are enrolled in this cohort.',
        });
        return;
      } catch (error) {
        const code = typeof error === 'object' && error !== null && 'code' in error ? String(error.code) : '';
        if (code === 'P2034' && attempt < 2) continue;
        if (code === 'P2002') {
          response.status(409).json({ error: { code: 'ALREADY_ENROLLED', message: 'An enrolment already exists for this cohort.' } });
          return;
        }
        throw error;
      }
    }
  } catch (error) {
    next(error);
  }
});

router.get('/mine/list', requireAuth, async (request, response, next) => {
  try {
    const enrolments = await prisma.enrolment.findMany({
      where: { studentId: request.auth?.id ?? '' },
      include: { cohort: { include: { course: true, instructor: { include: { profile: true } } } }, payments: true },
      orderBy: { enrolledAt: 'desc' },
    });
    response.status(200).json({ data: { enrolments } });
  } catch (error) {
    next(error);
  }
});

export { router as cohortsRouter };
