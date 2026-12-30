import { randomBytes } from 'node:crypto';
import argon2 from 'argon2';
import { Router, type Request, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { hashOpaqueToken, requireAuth, requireCsrf } from '../middleware/auth.js';

const router = Router();
router.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: true,
  legacyHeaders: false,
}));

const SESSION_COOKIE = 'cf_session';
const CSRF_COOKIE = 'cf_csrf';
const SESSION_LIFETIME = 7 * 24 * 60 * 60 * 1000;
const VERIFICATION_LIFETIME = 24 * 60 * 60 * 1000;
const secureCookies = process.env.NODE_ENV === 'production';
const cookieOptions = { secure: secureCookies, sameSite: 'strict' as const, path: '/' };

function issueCookies(response: Response, sessionToken: string, csrfToken: string) {
  response.cookie(SESSION_COOKIE, sessionToken, {
    ...cookieOptions, httpOnly: true, maxAge: SESSION_LIFETIME,
  });
  response.cookie(CSRF_COOKIE, csrfToken, {
    ...cookieOptions, httpOnly: false, maxAge: SESSION_LIFETIME,
  });
}

function clearCookies(response: Response) {
  response.clearCookie(SESSION_COOKIE, { ...cookieOptions, httpOnly: true });
  response.clearCookie(CSRF_COOKIE, { ...cookieOptions, httpOnly: false });
}

async function createSession(userId: string, request: Request, response: Response) {
  const sessionToken = randomBytes(32).toString('base64url');
  const csrfToken = randomBytes(32).toString('base64url');
  await prisma.session.create({
    data: {
      userId,
      tokenHash: hashOpaqueToken(sessionToken),
      csrfToken,
      userAgent: request.get('user-agent')?.slice(0, 500),
      ipAddress: request.ip,
      expiresAt: new Date(Date.now() + SESSION_LIFETIME),
    },
  });
  issueCookies(response, sessionToken, csrfToken);
  return csrfToken;
}

const registerSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  email: z.email(),
  password: z.string().min(12).max(128),
});

router.post('/register', async (request, response, next) => {
  try {
    const parsed = registerSchema.safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Check the registration details.', details: parsed.error.flatten() } });
      return;
    }
    const email = parsed.data.email.trim().toLowerCase();
    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      response.status(409).json({ error: { code: 'EMAIL_IN_USE', message: 'An account with this email already exists.' } });
      return;
    }
    const passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id });
    const rawToken = randomBytes(32).toString('base64url');
    const user = await prisma.$transaction(async (tx) => {
      const created = await tx.user.create({
        data: {
          email,
          passwordHash,
          role: 'STUDENT',
          status: 'PENDING_VERIFICATION',
          profile: { create: { fullName: parsed.data.fullName } },
          preference: { create: {} },
        },
      });
      await tx.token.create({
        data: {
          userId: created.id,
          type: 'EMAIL_VERIFICATION',
          tokenHash: hashOpaqueToken(rawToken),
          expiresAt: new Date(Date.now() + VERIFICATION_LIFETIME),
        },
      });
      return created;
    });
    if (process.env.NODE_ENV !== 'production') {
      console.info('[CohortFlow email verification]', (process.env.WEB_URL ?? 'http://localhost:3000') + '/verify-email?token=' + rawToken);
    }
    response.status(201).json({
      data: { userId: user.id },
      message: 'Account created. Check your email for the verification link.',
    });
  } catch (error) {
    next(error);
  }
});

router.get('/verify-email', async (request, response, next) => {
  try {
    const token = z.string().min(20).safeParse(request.query.token);
    if (!token.success) {
      response.status(400).json({ error: { code: 'TOKEN_INVALID', message: 'The verification link is invalid.' } });
      return;
    }
    const record = await prisma.token.findFirst({
      where: {
        tokenHash: hashOpaqueToken(token.data),
        type: 'EMAIL_VERIFICATION',
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!record) {
      response.status(400).json({ error: { code: 'TOKEN_EXPIRED', message: 'The verification link is invalid or expired.' } });
      return;
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { status: 'ACTIVE', emailVerifiedAt: new Date() } }),
      prisma.token.update({ where: { id: record.id }, data: { consumedAt: new Date() } }),
    ]);
    response.status(200).json({ data: { verified: true }, message: 'Email verified. You can now sign in.' });
  } catch (error) {
    next(error);
  }
});

router.post('/login', async (request, response, next) => {
  try {
    const parsed = z.object({ email: z.email(), password: z.string().min(1).max(128) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Enter a valid email and password.' } });
      return;
    }
    const user = await prisma.user.findUnique({
      where: { email: parsed.data.email.trim().toLowerCase() },
      include: { profile: true },
    });
    const validPassword = user ? await argon2.verify(user.passwordHash, parsed.data.password) : false;
    if (!user || !validPassword) {
      response.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Email or password is incorrect.' } });
      return;
    }
    if (user.status !== 'ACTIVE' || !user.emailVerifiedAt || user.deletedAt) {
      response.status(403).json({ error: { code: 'ACCOUNT_UNAVAILABLE', message: 'Verify your email or contact support.' } });
      return;
    }
    const csrfToken = await createSession(user.id, request, response);
    response.status(200).json({
      data: {
        user: { id: user.id, email: user.email, role: user.role, fullName: user.profile?.fullName ?? '' },
        csrfToken,
      },
      message: 'Signed in successfully.',
    });
  } catch (error) {
    next(error);
  }
});

router.get('/me', requireAuth, async (request, response, next) => {
  try {
    const user = await prisma.user.findUnique({
      where: { id: request.auth?.id ?? '' },
      select: { id: true, email: true, role: true, status: true, profile: { select: { fullName: true, avatarUrl: true, headline: true } } },
    });
    response.status(200).json({ data: { user } });
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    await prisma.session.update({ where: { id: request.authSession?.id ?? '' }, data: { revokedAt: new Date() } });
    const csrfToken = await createSession(request.auth?.id ?? '', request, response);
    response.status(200).json({ data: { csrfToken }, message: 'Session refreshed.' });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', requireAuth, requireCsrf, async (request, response, next) => {
  try {
    await prisma.session.update({ where: { id: request.authSession?.id ?? '' }, data: { revokedAt: new Date() } });
    clearCookies(response);
    response.status(200).json({ message: 'Signed out successfully.' });
  } catch (error) {
    next(error);
  }
});

router.post('/forgot-password', async (request, response, next) => {
  try {
    const parsed = z.object({ email: z.email() }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Enter a valid email address.' } });
      return;
    }
    const user = await prisma.user.findUnique({ where: { email: parsed.data.email.trim().toLowerCase() } });
    if (user && user.status === 'ACTIVE') {
      const rawToken = randomBytes(32).toString('base64url');
      await prisma.token.create({
        data: {
          userId: user.id,
          type: 'PASSWORD_RESET',
          tokenHash: hashOpaqueToken(rawToken),
          expiresAt: new Date(Date.now() + 60 * 60 * 1000),
        },
      });
      if (process.env.NODE_ENV !== 'production') {
        console.info('[CohortFlow password reset]', (process.env.WEB_URL ?? 'http://localhost:3000') + '/reset-password?token=' + rawToken);
      }
    }
    response.status(200).json({ message: 'If an account exists, password reset instructions will be sent.' });
  } catch (error) {
    next(error);
  }
});

router.post('/reset-password', async (request, response, next) => {
  try {
    const parsed = z.object({ token: z.string().min(20), password: z.string().min(12).max(128) }).safeParse(request.body);
    if (!parsed.success) {
      response.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Provide a valid reset token and a password of at least 12 characters.' } });
      return;
    }
    const record = await prisma.token.findFirst({
      where: {
        tokenHash: hashOpaqueToken(parsed.data.token),
        type: 'PASSWORD_RESET',
        consumedAt: null,
        expiresAt: { gt: new Date() },
      },
    });
    if (!record) {
      response.status(400).json({ error: { code: 'TOKEN_EXPIRED', message: 'The reset link is invalid or expired.' } });
      return;
    }
    const passwordHash = await argon2.hash(parsed.data.password, { type: argon2.argon2id });
    await prisma.$transaction([
      prisma.user.update({ where: { id: record.userId }, data: { passwordHash } }),
      prisma.token.update({ where: { id: record.id }, data: { consumedAt: new Date() } }),
      prisma.session.updateMany({ where: { userId: record.userId, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
    response.status(200).json({ message: 'Password updated. Sign in with your new password.' });
  } catch (error) {
    next(error);
  }
});

export { router as authRouter };
