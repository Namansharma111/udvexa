import { createHash, randomBytes, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import type { z } from 'zod';
import type { registerSchema } from '@udvexa/shared';
import { env } from '../../config/env';
import { sendEmail } from '../../services/email';
import { AppError } from '../../utils/http';
import { User, type UserDoc } from '../users/user.model';
import { Session } from './session.model';

const ROUNDS = env.NODE_ENV === 'test' ? 4 : 12;
const REUSE_GRACE_MS = 30_000;
const RESET_TTL_MINUTES = 30;

const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
const randomToken = () => randomBytes(48).toString('base64url');
// Compared against when no account matches, so response time does not reveal which emails exist.
const decoyHash = bcrypt.hashSync('decoy', ROUNDS);

export const hashPassword = (password: string) => bcrypt.hash(password, ROUNDS);

export interface Tokens { accessToken: string; refreshToken: string }

async function issueTokens(user: UserDoc, family: string = randomUUID()): Promise<Tokens> {
  const refreshToken = randomToken();
  await Session.create({
    user: user._id, family, tokenHash: sha256(refreshToken),
    expiresAt: new Date(Date.now() + env.REFRESH_TTL_DAYS * 86_400_000),
  });
  const accessToken = jwt.sign({ role: user.role }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256', issuer: 'udvexa', subject: user.id, expiresIn: env.JWT_ACCESS_TTL_MINUTES * 60,
  });
  return { accessToken, refreshToken };
}

export async function register(input: z.output<typeof registerSchema>) {
  const { password, ...rest } = input;
  const clash = await User.findOne({ $or: [{ email: rest.email }, { mobile: rest.mobile }] });
  if (clash) {
    const field = clash.email === rest.email ? 'email' : 'mobile';
    const message = `An account with this ${field === 'email' ? 'email' : 'mobile number'} already exists. Log in instead.`;
    throw new AppError(409, 'ACCOUNT_EXISTS', message, [{ field, message }]);
  }
  const user = await User.create({ ...rest, role: 'student', passwordHash: await hashPassword(password), lastLoginAt: new Date() });
  return { user, ...(await issueTokens(user)) };
}

export async function login(identifier: string, password: string) {
  const id = identifier.trim().toLowerCase();
  const phone = id.replace(/[\s()-]/g, '').replace(/^(\+?91|0)(?=\d{10}$)/, '');
  const user = await User.findOne(id.includes('@') ? { email: id } : { mobile: phone }).select('+passwordHash');
  const matches = await bcrypt.compare(password, user?.passwordHash ?? decoyHash);
  if (!user || !matches) throw new AppError(401, 'INVALID_LOGIN', 'That email, mobile number or password is not right.');
  if (!user.isActive) throw new AppError(403, 'ACCOUNT_DISABLED', 'This account has been deactivated. Contact Udvexa for help.');
  user.lastLoginAt = new Date();
  await user.save();
  return { user, ...(await issueTokens(user)) };
}

export async function refresh(token: string) {
  const expired = new AppError(401, 'SESSION_EXPIRED', 'Your session has ended. Log in again.');
  const tokenHash = sha256(token);
  // Claiming the token and reading it happen in one step, so two simultaneous calls cannot both be "first".
  const claimed = await Session.findOneAndUpdate({ tokenHash, replacedAt: null }, { replacedAt: new Date() });
  const session = claimed ?? (await Session.findOne({ tokenHash }));
  if (!session || session.expiresAt < new Date()) throw expired;
  if (!claimed && session.replacedAt && Date.now() - session.replacedAt.getTime() > REUSE_GRACE_MS) {
    // An old token came back: it was probably copied, so end every session descended from it.
    await Session.deleteMany({ family: session.family });
    throw expired;
  }
  const user = await User.findById(session.user);
  if (!user?.isActive) throw expired;
  return { user, ...(await issueTokens(user, session.family)) };
}

export async function logout(token: string) {
  const session = await Session.findOne({ tokenHash: sha256(token) });
  if (session) await Session.deleteMany({ family: session.family });
}

export async function requestPasswordReset(email: string) {
  const user = await User.findOne({ email });
  if (!user?.isActive) return;
  const token = randomToken();
  user.resetTokenHash = sha256(token);
  user.resetExpiresAt = new Date(Date.now() + RESET_TTL_MINUTES * 60_000);
  await user.save();
  await sendEmail({
    to: user.email,
    subject: 'Reset your Udvexa password',
    // The token sits after "#" so it is never sent to a server or written to access logs.
    text: `Hello ${user.name},\n\nUse this link within ${RESET_TTL_MINUTES} minutes to choose a new password:\n${env.WEB_URL}/reset-password#${token}\n\nIf you did not ask for this, you can ignore this email.\n\nUdvexa`,
  });
}

async function setPassword(user: UserDoc, password: string) {
  user.passwordHash = await hashPassword(password);
  user.resetTokenHash = undefined;
  user.resetExpiresAt = undefined;
  await user.save();
  await Session.deleteMany({ user: user._id });
}

export async function resetPassword(token: string, password: string) {
  const user = await User.findOne({ resetTokenHash: sha256(token), resetExpiresAt: { $gt: new Date() } });
  if (!user) throw new AppError(400, 'RESET_LINK_EXPIRED', 'This reset link has expired or was already used. Request a new one.');
  await setPassword(user, password);
}

export async function changePassword(userId: string, current: string, next: string) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) {
    const message = 'Your current password is not right.';
    throw new AppError(400, 'WRONG_PASSWORD', message, [{ field: 'currentPassword', message }]);
  }
  await setPassword(user, next);
  return { user, ...(await issueTokens(user)) };
}
