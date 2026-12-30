import { randomUUID } from 'node:crypto';
import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';
import { makeSlug } from '../domain/slug.js';

const router = Router();


router.get('/mine/list', requireAuth, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const isAdmin = ['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? 'STUDENT');
    const courses = await prisma.course.findMany({
      where: isAdmin ? { deletedAt: null } : { deletedAt: null, OR: [{ authorId: request.auth?.id ?? '' }, { instructorId: request.auth?.id ?? '' }] },
      include: { category: true, cohorts: { orderBy: { startsAt: 'desc' }, take: 5 } },
      orderBy: { updatedAt: 'desc' },
    });
    response.status(200).json({ data: { courses } });
  } catch (error) {
    next(error);
  }
});

router.get('/pending/list', requireAuth, requireRoles('ADMINISTRATOR', 'SUPER_ADMIN'), async (_request, response, next) => {
  try {
    const courses = await prisma.course.findMany({
      where: { status: 'PENDING', deletedAt: null },
      include: { author: { include: { profile: true } }, instructor: { include: { profile: true } }, category: true },
      orderBy: { createdAt: 'asc' },
    });
    response.status(200).json({ data: { courses } });
  } catch (error) {
    next(error);
  }
});

const courseInput = z.object({
  title: z.string().trim().min(4).max(140),
  shortDescription: z.string().trim().min(20).max(240),
  description: z.string().trim().min(40).max(8000),
  categoryId: z.string().uuid().optional(),
  difficulty: z.enum(['BEGINNER', 'INTERMEDIATE', 'ADVANCED']).default('BEGINNER'),
  estimatedWeeks: z.number().int().min(1).max(52).default(4),
  pricePaise: z.number().int().min(0).max(100000000).default(0),
  outcomes: z.array(z.string().trim().min(3).max(200)).max(12).default([]),
  prerequisites: z.array(z.string().trim().min(2).max(200)).max(12).default([]),
});

router.get('/', async (request, response, next) => {
  try {
    const page = Math.max(1, Number(request.query.page ?? 1) || 1);
    const pageSize = Math.min(30, Math.max(1, Number(request.query.pageSize ?? 9) || 9));
    const query = typeof request.query.q === 'string' ? request.query.q.trim() : '';
    const category = typeof request.query.category === 'string' ? request.query.category : undefined;
    const difficulty = typeof request.query.difficulty === 'string' ? request.query.difficulty : undefined;
    const where = {
      status: 'PUBLISHED' as const,
      deletedAt: null,
      ...(query ? { OR: [{ title: { contains: query, mode: 'insensitive' as const } }, { shortDescription: { contains: query, mode: 'insensitive' as const } }] } : {}),
      ...(category ? { category: { slug: category } } : {}),
      ...(difficulty ? { difficulty } : {}),
    };
    const [items, total] = await prisma.$transaction([
      prisma.course.findMany({
        where,
        include: { category: true, instructor: { include: { profile: true } }, cohorts: { where: { status: 'ENROLLING' }, orderBy: { startsAt: 'asc' }, take: 2 } },
        orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.course.count({ where }),
    ]);
    response.status(200).json({ data: { items, pagination: { page, pageSize, total, totalPages: Math.ceil(total / pageSize) } } });
  } catch (error) {
    next(error);
  }
});

router.get('/:slug', async (request, response, next) => {
  try {
    const course = await prisma.course.findFirst({
      where: { slug: routeParam(request.params.slug), status: 'PUBLISHED', deletedAt: null },
      include: {
        category: true,
        instructor: { include: { profile: true } },
        modules: { orderBy: { position: 'asc' }, include: { lessons: { orderBy: { position: 'asc' }, select: { id: true, title: true, summary: true, durationMin: true, position: true, isPreview: true } } } },
        cohorts: { where: { status: 'ENROLLING' }, orderBy: { startsAt: 'asc' }, include: { instructor: { include: { profile: true } }, _count: { select: { enrolments: true } } } },
        reviews: { take: 10, orderBy: { createdAt: 'desc' }, include: { student: { include: { profile: true } } } },
      },
    });
    if (!course) {
      response.status(404).json({ error: { code: 'COURSE_NOT_FOUND', message: 'This programme is not available.' } });
      return;
    }
    response.status(200).json({ data: { course } });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/modules', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({
      title: z.string().trim().min(3).max(160),
      description: z.string().max(2000).optional(),
      position: z.number().int().min(1).optional(),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a valid module title.' } });
      return;
    }
    const course = await prisma.course.findUnique({ where: { id: routeParam(request.params.id) } });
    const isAdmin = ['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? '');
    if (!course || course.deletedAt || (!isAdmin && course.authorId !== (request.auth?.id ?? '') && course.instructorId !== (request.auth?.id ?? ''))) {
      response.status(404).json({ error: { code: 'COURSE_NOT_FOUND', message: 'Course not found or access denied.' } });
      return;
    }
    const position = parsed.data.position ?? (await prisma.courseModule.count({ where: { courseId: course.id } })) + 1;
    const module = await prisma.courseModule.create({
      data: { courseId: course.id, title: parsed.data.title, description: parsed.data.description, position },
    });
    response.status(201).json({ data: { module }, message: 'Course module created.' });
  } catch (error) { next(error); }
});

router.post('/modules/:moduleId/lessons', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({
      title: z.string().trim().min(3).max(160),
      summary: z.string().max(500).optional(),
      content: z.string().max(20000).optional(),
      videoUrl: z.url().optional(),
      resources: z.array(z.object({ label: z.string().max(160), url: z.url() })).max(20).optional(),
      codeSample: z.string().max(20000).optional(),
      durationMin: z.number().int().min(1).max(600).default(10),
      position: z.number().int().min(1).optional(),
      isPreview: z.boolean().default(false),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Review lesson details.', details: parsed.error.flatten() } });
      return;
    }
    const module = await prisma.courseModule.findUnique({ where: { id: routeParam(request.params.moduleId) }, include: { course: true } });
    const isAdmin = ['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? '');
    if (!module || (!isAdmin && module.course.authorId !== (request.auth?.id ?? '') && module.course.instructorId !== (request.auth?.id ?? ''))) {
      response.status(404).json({ error: { code: 'MODULE_NOT_FOUND', message: 'Module not found or access denied.' } });
      return;
    }
    const position = parsed.data.position ?? (await prisma.lesson.count({ where: { moduleId: module.id } })) + 1;
    const lesson = await prisma.lesson.create({
      data: { ...parsed.data, moduleId: module.id, position },
    });
    response.status(201).json({ data: { lesson }, message: 'Lesson created.' });
  } catch (error) { next(error); }
});

router.post('/', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = courseInput.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Review the course details.', details: parsed.error.flatten() } });
      return;
    }
    const user = await prisma.user.findUnique({ where: { id: request.auth?.id ?? '' } });
    if (!user || (user.role === 'INSTRUCTOR' && !user.instructorApproved)) {
      response.status(403).json({ error: { code: 'INSTRUCTOR_NOT_APPROVED', message: 'Instructor approval is required before creating courses.' } });
      return;
    }
    const slug = makeSlug(parsed.data.title) + '-' + randomUUID().slice(0, 8);
    const course = await prisma.course.create({
      data: {
        ...parsed.data,
        slug,
        authorId: user.id,
        instructorId: user.role === 'INSTRUCTOR' ? user.id : undefined,
        status: 'DRAFT',
      },
    });
    response.status(201).json({ data: { course }, message: 'Draft course created.' });
  } catch (error) {
    next(error);
  }
});

router.patch('/:id', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = courseInput.partial().safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Review the course details.', details: parsed.error.flatten() } });
      return;
    }
    const existing = await prisma.course.findUnique({ where: { id: routeParam(request.params.id) } });
    if (!existing || existing.deletedAt) {
      response.status(404).json({ error: { code: 'COURSE_NOT_FOUND', message: 'Course not found.' } });
      return;
    }
    const isAdmin = ['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? 'STUDENT');
    if (!isAdmin && existing.authorId !== (request.auth?.id ?? '') && existing.instructorId !== (request.auth?.id ?? '')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You cannot edit this course.' } });
      return;
    }
    if (!isAdmin && existing.status === 'PUBLISHED') {
      response.status(409).json({ error: { code: 'COURSE_LOCKED', message: 'Published courses must be sent for review after editing.' } });
      return;
    }
    const course = await prisma.course.update({
      where: { id: existing.id },
      data: { ...parsed.data, status: isAdmin ? existing.status : 'DRAFT' },
    });
    response.status(200).json({ data: { course }, message: 'Course updated.' });
  } catch (error) {
    next(error);
  }
});

router.put('/:id/curriculum', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({
      modules: z.array(z.object({
        title: z.string().trim().min(3).max(160),
        description: z.string().max(2000).optional(),
        lessons: z.array(z.object({
          title: z.string().trim().min(3).max(160),
          summary: z.string().max(500).optional(),
          content: z.string().max(20000).optional(),
          videoUrl: z.url().optional(),
          durationMin: z.number().int().min(1).max(600).default(10),
          isPreview: z.boolean().default(false),
        })).min(1).max(40),
      })).min(1).max(20),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Each module needs at least one valid lesson.', details: parsed.error.flatten() } });
      return;
    }
    const course = await prisma.course.findUnique({ where: { id: routeParam(request.params.id) } });
    const isAdmin = ['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? '');
    if (!course || course.deletedAt || course.status !== 'DRAFT' || (!isAdmin && course.authorId !== (request.auth?.id ?? '') && course.instructorId !== (request.auth?.id ?? ''))) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'Only the course owner can edit a draft curriculum.' } });
      return;
    }
    const modules = await prisma.$transaction(async (tx) => {
      await tx.courseModule.deleteMany({ where: { courseId: course.id } });
      const created = [];
      for (const [moduleIndex, module] of parsed.data.modules.entries()) {
        const item = await tx.courseModule.create({
          data: {
            courseId: course.id,
            title: module.title,
            description: module.description,
            position: moduleIndex + 1,
            lessons: {
              create: module.lessons.map((lesson, lessonIndex) => ({
                ...lesson,
                position: lessonIndex + 1,
              })),
            },
          },
          include: { lessons: true },
        });
        created.push(item);
      }
      return created;
    });
    response.status(200).json({ data: { modules }, message: 'Course curriculum saved.' });
  } catch (error) { next(error); }
});

router.post('/:id/submit', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const course = await prisma.course.findUnique({ where: { id: routeParam(request.params.id) } });
    if (!course || course.deletedAt) {
      response.status(404).json({ error: { code: 'COURSE_NOT_FOUND', message: 'Course not found.' } });
      return;
    }
    const isAdmin = ['ADMINISTRATOR', 'SUPER_ADMIN'].includes(request.auth?.role ?? 'STUDENT');
    if (!isAdmin && course.authorId !== (request.auth?.id ?? '') && course.instructorId !== (request.auth?.id ?? '')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You cannot submit this course.' } });
      return;
    }
    const updated = await prisma.course.update({ where: { id: course.id }, data: { status: 'PENDING' } });
    response.status(200).json({ data: { course: updated }, message: 'Course submitted for administrator review.' });
  } catch (error) {
    next(error);
  }
});

router.post('/:id/decision', requireAuth, requireCsrf, requireRoles('ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({ decision: z.enum(['APPROVE', 'REJECT']), reason: z.string().max(1000).optional() }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Choose approve or reject.' } });
      return;
    }
    const existing = await prisma.course.findUnique({ where: { id: routeParam(request.params.id) } });
    if (!existing || existing.status !== 'PENDING') {
      response.status(404).json({ error: { code: 'PENDING_COURSE_NOT_FOUND', message: 'No pending course was found.' } });
      return;
    }
    const course = await prisma.$transaction(async (tx) => {
      const updated = await tx.course.update({
        where: { id: existing.id },
        data: parsed.data.decision === 'APPROVE'
          ? { status: 'PUBLISHED', publishedAt: new Date(), rejectionReason: null }
          : { status: 'REJECTED', rejectionReason: parsed.data.reason ?? 'Please revise the course and resubmit.' },
      });
      await tx.auditLog.create({
        data: {
          actorId: request.auth?.id ?? '',
          action: parsed.data.decision === 'APPROVE' ? 'COURSE_APPROVED' : 'COURSE_REJECTED',
          entityType: 'Course',
          entityId: existing.id,
          metadata: { reason: parsed.data.reason ?? null },
        },
      });
      return updated;
    });
    response.status(200).json({ data: { course }, message: parsed.data.decision === 'APPROVE' ? 'Course published.' : 'Course returned for revision.' });
  } catch (error) {
    next(error);
  }
});

export { router as coursesRouter };
