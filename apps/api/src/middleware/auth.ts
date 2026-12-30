import { createHash, timingSafeEqual } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';
import { prisma } from '../lib/prisma.js';

export const hashOpaqueToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

export async function requireAuth(request: Request, response: Response, next: NextFunction) {
  try {
    const token = request.cookies?.cf_session as string | undefined;
    if (!token) {
      response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Please sign in.' } });
      return;
    }
    const session = await prisma.session.findFirst({
      where: { tokenHash: hashOpaqueToken(token), revokedAt: null, expiresAt: { gt: new Date() } },
      include: { user: true },
    });
    if (!session || session.user.status !== 'ACTIVE' || session.user.deletedAt) {
      response.status(401).json({ error: { code: 'SESSION_EXPIRED', message: 'Your session has expired.' } });
      return;
    }
    request.auth = { id: session.user.id, email: session.user.email, role: session.user.role };
    request.authSession = { id: session.id, csrfToken: session.csrfToken };
    next();
  } catch (error) {
    next(error);
  }
}

export function requireCsrf(request: Request, response: Response, next: NextFunction) {
  const cookieToken = request.cookies?.cf_csrf as string | undefined;
  const headerToken = request.get('x-csrf-token');
  const sessionToken = request.authSession?.csrfToken;
  if (!cookieToken || !headerToken || !sessionToken) {
    response.status(403).json({ error: { code: 'CSRF_INVALID', message: 'CSRF validation failed.' } });
    return;
  }
  const supplied = Buffer.from(headerToken);
  const cookie = Buffer.from(cookieToken);
  const stored = Buffer.from(sessionToken);
  const matches = supplied.length === cookie.length
    && supplied.length === stored.length
    && timingSafeEqual(supplied, cookie)
    && timingSafeEqual(supplied, stored);
  if (!matches) {
    response.status(403).json({ error: { code: 'CSRF_INVALID', message: 'CSRF validation failed.' } });
    return;
  }
  next();
}

export function requireRoles(...roles: string[]) {
  return (request: Request, response: Response, next: NextFunction) => {
    if (!request.auth) {
      response.status(401).json({ error: { code: 'UNAUTHENTICATED', message: 'Please sign in.' } });
      return;
    }
    if (!roles.includes(request.auth.role)) {
      response.status(403).json({ error: { code: 'FORBIDDEN', message: 'You do not have permission.' } });
      return;
    }
    next();
  };
}
