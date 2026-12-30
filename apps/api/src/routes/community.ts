import { Router } from 'express';
import { routeParam } from '../lib/route-param.js';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { createInAppNotification } from '../services/notifications.js';
import { requireAuth, requireCsrf, requireRoles } from '../middleware/auth.js';

const router = Router();

async function canAccess(cohortId: string, userId: string, role: string) {
  if (['ADMINISTRATOR', 'SUPER_ADMIN'].includes(role)) return true;
  const cohort = await prisma.cohort.findUnique({ where: { id: cohortId }, include: { staff: { where: { userId } } } });
  if (!cohort) return false;
  if (cohort.instructorId === userId || cohort.staff.length > 0) return true;
  return Boolean(await prisma.enrolment.findFirst({ where: { cohortId, studentId: userId, status: { in: ['CONFIRMED', 'COMPLETED'] } } }));
}

router.get('/cohorts/:cohortId', requireAuth, async (request, response, next) => {
  try {
    if (!await canAccess(routeParam(request.params.cohortId), request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'Community access is limited to cohort members.' } });
      return;
    }
    const posts = await prisma.post.findMany({
      where: { cohortId: routeParam(request.params.cohortId) },
      include: {
        author: { include: { profile: { select: { fullName: true, avatarUrl: true } } } },
        comments: { orderBy: { createdAt: 'asc' }, include: { author: { include: { profile: { select: { fullName: true } } } } } },
        reactions: { where: { userId: request.auth?.id ?? '' }, select: { id: true } },
        follows: { where: { userId: request.auth?.id ?? '' }, select: { id: true } },
        _count: { select: { reactions: true, comments: true, follows: true } },
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    response.status(200).json({ data: { posts } });
  } catch (error) { next(error); }
});

router.post('/cohorts/:cohortId', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    const parsed = z.object({
      title: z.string().trim().min(3).max(160),
      body: z.string().trim().min(5).max(10000),
      category: z.enum(['GENERAL', 'QUESTION', 'ASSIGNMENT_HELP', 'PROJECT_SHOWCASE', 'CAREER']).default('GENERAL'),
    }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Add a title and message.', details: parsed.error.flatten() } });
      return;
    }
    if (!await canAccess(routeParam(request.params.cohortId), request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You are not a member of this cohort.' } });
      return;
    }
    const post = await prisma.post.create({ data: { cohortId: routeParam(request.params.cohortId), authorId: request.auth?.id ?? '', ...parsed.data } });
    const cohort = await prisma.cohort.findUnique({ where: { id: post.cohortId } });
    if (cohort && cohort.instructorId !== (request.auth?.id ?? '')) {
      await createInAppNotification({
        userId: cohort.instructorId,
        type: 'COMMUNITY_POST',
        title: 'New cohort discussion',
        message: `A learner started a discussion: ${post.title}`,
        href: '/instructor',
        dedupeKey: `post:${post.id}`,
      });
    }
    response.status(201).json({ data: { post }, message: 'Discussion posted.' });
  } catch (error) { next(error); }
});

router.post('/:postId/comments', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    const parsed = z.object({ body: z.string().trim().min(2).max(5000) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Write a comment before posting.' } });
      return;
    }
    const post = await prisma.post.findUnique({ where: { id: routeParam(request.params.postId) } });
    if (!post || !await canAccess(post.cohortId, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Discussion not found.' } });
      return;
    }
    const comment = await prisma.comment.create({ data: { postId: post.id, authorId: request.auth?.id ?? '', body: parsed.data.body } });
    if (post.authorId !== (request.auth?.id ?? '')) {
      await createInAppNotification({
        userId: post.authorId,
        type: 'DISCUSSION_REPLY',
        title: 'New reply to your discussion',
        message: `Someone replied to: ${post.title}`,
        href: '/dashboard/community',
        dedupeKey: `comment:${comment.id}`,
      });
    }
    response.status(201).json({ data: { comment }, message: 'Comment added.' });
  } catch (error) { next(error); }
});

router.post('/:postId/react', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    const post = await prisma.post.findUnique({ where: { id: routeParam(request.params.postId) } });
    if (!post || !await canAccess(post.cohortId, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Discussion not found.' } });
      return;
    }
    const existing = await prisma.reaction.findUnique({ where: { postId_userId_kind: { postId: post.id, userId: request.auth?.id ?? '', kind: 'LIKE' } } });
    if (existing) {
      await prisma.reaction.delete({ where: { id: existing.id } });
      response.status(200).json({ data: { reacted: false } });
    } else {
      await prisma.reaction.create({ data: { postId: post.id, userId: request.auth?.id ?? '', kind: 'LIKE' } });
      response.status(201).json({ data: { reacted: true } });
    }
  } catch (error) { next(error); }
});

router.post('/:postId/follow', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    const post = await prisma.post.findUnique({ where: { id: routeParam(request.params.postId) } });
    if (!post || !await canAccess(post.cohortId, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Discussion not found.' } });
      return;
    }
    const existing = await prisma.follow.findUnique({ where: { postId_userId: { postId: post.id, userId: request.auth?.id ?? '' } } });
    if (existing) {
      await prisma.follow.delete({ where: { id: existing.id } });
      response.status(200).json({ data: { following: false } });
    } else {
      await prisma.follow.create({ data: { postId: post.id, userId: request.auth?.id ?? '' } });
      response.status(201).json({ data: { following: true } });
    }
  } catch (error) { next(error); }
});

router.post('/:postId/report', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    const parsed = z.object({ reason: z.string().trim().min(5).max(1000) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Explain why this post should be reviewed.' } });
      return;
    }
    const post = await prisma.post.findUnique({ where: { id: routeParam(request.params.postId) } });
    if (!post || !await canAccess(post.cohortId, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(404).json({ error: { code: 'POST_NOT_FOUND', message: 'Discussion not found.' } });
      return;
    }
    const report = await prisma.report.create({ data: { postId: post.id, reporterId: request.auth?.id ?? '', reason: parsed.data.reason } });
    response.status(201).json({ data: { report }, message: 'Report sent to moderation.' });
  } catch (error) { next(error); }
});

router.post('/:postId/comments/:commentId/accept', requireAuth, requireCsrf, requireRoles('INSTRUCTOR', 'MENTOR', 'ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const post = await prisma.post.findUnique({ where: { id: routeParam(request.params.postId) } });
    const comment = await prisma.comment.findFirst({ where: { id: routeParam(request.params.commentId), postId: routeParam(request.params.postId) } });
    if (!post || !comment || !await canAccess(post.cohortId, request.auth?.id ?? '', request.auth?.role ?? 'STUDENT')) {
      response.status(404).json({ error: { code: 'COMMENT_NOT_FOUND', message: 'Comment not found or access denied.' } });
      return;
    }
    await prisma.$transaction([
      prisma.comment.updateMany({ where: { postId: post.id }, data: { isAccepted: false } }),
      prisma.comment.update({ where: { id: comment.id }, data: { isAccepted: true } }),
    ]);
    response.status(200).json({ data: { acceptedCommentId: comment.id } });
  } catch (error) { next(error); }
});

router.get('/reports/list', requireAuth, requireRoles('ADMINISTRATOR', 'SUPER_ADMIN'), async (_request, response, next) => {
  try {
    const reports = await prisma.report.findMany({
      include: { post: true, reporter: { include: { profile: true } } },
      orderBy: { createdAt: 'asc' },
    });
    response.status(200).json({ data: { reports } });
  } catch (error) { next(error); }
});

router.patch('/reports/:reportId', requireAuth, requireCsrf, requireRoles('ADMINISTRATOR', 'SUPER_ADMIN'), async (request, response, next) => {
  try {
    const parsed = z.object({ status: z.enum(['REVIEWED', 'DISMISSED', 'ACTIONED']) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Choose a moderation outcome.' } });
      return;
    }
    const report = await prisma.report.update({ where: { id: routeParam(request.params.reportId) }, data: { status: parsed.data.status } });
    response.status(200).json({ data: { report } });
  } catch (error) { next(error); }
});

export { router as communityRouter };
