import { Router, type Request, type Response } from 'express';
import { changePasswordSchema, forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, updateProfileSchema } from '@udvexa/shared';
import { env, isProduction } from '../../config/env';
import { requireAuth } from '../../middleware/auth';
import { accountLimiter, authLimiter } from '../../middleware/rateLimit';
import { validate } from '../../middleware/validate';
import { AppError, ok } from '../../utils/http';
import { Enquiry } from '../enquiries/enquiry.model';
import { pageOf, recordFormQuietly } from '../forms/form.service';
import type { UserDoc } from '../users/user.model';
import * as auth from './auth.service';

/**
 * Browsers keep the refresh token in an httpOnly cookie.
 * Apps send "X-Client: mobile" and get it in the response body, to keep in secure device storage.
 */
const COOKIE = 'udvexa_refresh';
const cookieOptions = { httpOnly: true, secure: isProduction, sameSite: 'lax', path: '/api/v1/auth' } as const;
const isMobile = (req: Request) => req.get('x-client') === 'mobile';
const refreshTokenFrom = (req: Request): string => {
  const value = isMobile(req) ? req.body?.refreshToken : req.cookies?.[COOKIE];
  return typeof value === 'string' ? value : '';
};

function sendSession(req: Request, res: Response, s: { user: UserDoc } & auth.Tokens, message: string, status = 200) {
  const data: Record<string, unknown> = { user: s.user, accessToken: s.accessToken };
  if (isMobile(req)) data.refreshToken = s.refreshToken;
  else res.cookie(COOKIE, s.refreshToken, { ...cookieOptions, maxAge: env.REFRESH_TTL_DAYS * 86_400_000 });
  ok(res, data, message, undefined, status);
}

export const authRoutes = Router();

authRoutes.post('/register', authLimiter, validate(registerSchema), async (req, res) => {
  const session = await auth.register(req.body);
  // Shown on the admin "Forms filled" page. The password is never copied.
  const { name, email, mobile, currentClass } = req.body;
  recordFormQuietly({ form: 'student-sign-up', title: 'Student sign-up', page: pageOf(req), user: session.user._id, fields: { Name: name, Email: email, Mobile: mobile, Class: currentClass } });
  sendSession(req, res, session, 'Your account is ready.', 201);
});
authRoutes.post('/login', authLimiter, accountLimiter, validate(loginSchema), async (req, res) => {
  sendSession(req, res, await auth.login(req.body.identifier, req.body.password), 'Logged in.');
});
authRoutes.post('/refresh', async (req, res) => {
  const token = refreshTokenFrom(req);
  if (!token) throw new AppError(401, 'NO_SESSION', 'Log in to continue.');
  sendSession(req, res, await auth.refresh(token), 'Session renewed.');
});
authRoutes.post('/logout', async (req, res) => {
  await auth.logout(refreshTokenFrom(req));
  res.clearCookie(COOKIE, cookieOptions);
  ok(res, null, 'Logged out.');
});
authRoutes.post('/forgot-password', authLimiter, accountLimiter, validate(forgotPasswordSchema), (req, res) => {
  // Not awaited, and the same answer either way, so this cannot be used to find out who has an account.
  auth.requestPasswordReset(req.body.email).catch(console.error);
  ok(res, null, 'If that email has an account, a reset link is on its way.');
});
authRoutes.post('/reset-password', authLimiter, validate(resetPasswordSchema), async (req, res) => {
  await auth.resetPassword(req.body.token, req.body.password);
  ok(res, null, 'Your password has been changed. Log in with the new one.');
});

authRoutes.get('/me', requireAuth, (req, res) => ok(res, req.user));
authRoutes.patch('/me', requireAuth, validate(updateProfileSchema), async (req, res) => {
  req.user!.set(req.body);
  await req.user!.save();
  ok(res, req.user, 'Profile saved.');
});
authRoutes.post('/change-password', authLimiter, requireAuth, validate(changePasswordSchema), async (req, res) => {
  sendSession(req, res, await auth.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword), 'Password changed.');
});
authRoutes.get('/me/enquiries', requireAuth, async (req, res) => {
  ok(res, await Enquiry.find({ user: req.user!._id }).select('-notes -user').sort({ createdAt: -1 }).limit(50));
});
