import type { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import type { Role } from '@udvexa/shared';
import { env } from '../config/env';
import { User, type UserDoc } from '../modules/users/user.model';
import { AppError } from '../utils/http';

declare global {
  namespace Express {
    interface Request { user?: UserDoc }
  }
}

async function readUser(req: Request): Promise<UserDoc | null> {
  const [scheme, token] = (req.headers.authorization ?? '').split(' ');
  if (scheme !== 'Bearer' || !token) return null;
  let id: string | undefined;
  try {
    id = jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'], issuer: 'udvexa' }).sub as string | undefined;
  } catch {
    return null;
  }
  // Loaded every time so a deactivated account or changed role takes effect immediately.
  const user = await User.findById(id);
  return user?.isActive ? user : null;
}

export const requireAuth: RequestHandler = async (req, _res, next) => {
  const user = await readUser(req);
  if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Log in to continue.');
  req.user = user;
  next();
};

export const optionalAuth: RequestHandler = async (req, _res, next) => {
  req.user = (await readUser(req)) ?? undefined;
  next();
};

export const requireRole = (...roles: Role[]): RequestHandler => (req, _res, next) => {
  if (!req.user || !roles.includes(req.user.role)) throw new AppError(403, 'FORBIDDEN', 'Your account does not have access to this.');
  next();
};
