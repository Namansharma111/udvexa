import { rateLimit } from 'express-rate-limit';
import { env } from '../config/env';

const limiter = (limit: number, minutes: number, message: string, keyByAccount = false) =>
  rateLimit({
    windowMs: minutes * 60_000,
    limit,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => env.NODE_ENV === 'test',
    ...(keyByAccount && {
      keyGenerator: (req: any) => String(req.body?.identifier ?? req.body?.email ?? '').trim().toLowerCase().slice(0, 160),
    }),
    message: { success: false, error: { code: 'TOO_MANY_REQUESTS', message } },
  });

export const apiLimiter = limiter(600, 15, 'Too many requests. Try again in a few minutes.');
export const authLimiter = limiter(30, 15, 'Too many attempts. Try again in 15 minutes.');
/** Limits guesses against one account even when they come from many addresses. */
export const accountLimiter = limiter(10, 15, 'Too many attempts for this account. Try again in 15 minutes.', true);
export const enquiryLimiter = limiter(8, 60, 'You have sent several enquiries already. Try again in an hour, or email us.');
