import type { z } from 'zod';
import type { Enquiry, User, changePasswordSchema, enquirySchema, loginSchema, registerSchema, resetPasswordSchema, updateProfileSchema } from '@udvexa/shared';
import { get, send } from '@/api/client';

type In<S extends z.ZodType> = z.input<S>;
interface Session { user: User; accessToken: string }

export const authService = {
  register: (body: In<typeof registerSchema>) => send<Session>('post', '/auth/register', body),
  login: (body: In<typeof loginSchema>) => send<Session>('post', '/auth/login', body),
  logout: () => send('post', '/auth/logout'),
  forgotPassword: (email: string) => send('post', '/auth/forgot-password', { email }),
  resetPassword: (body: In<typeof resetPasswordSchema>) => send('post', '/auth/reset-password', body),
  changePassword: (body: In<typeof changePasswordSchema>) => send<Session>('post', '/auth/change-password', body),
  updateProfile: (body: In<typeof updateProfileSchema>) => send<User>('patch', '/auth/me', body),
  myEnquiries: () => get<Enquiry[]>('/auth/me/enquiries'),
};
export const enquiryService = {
  create: (body: In<typeof enquirySchema>) => send<{ id: string } | null>('post', '/enquiries', body),
};
