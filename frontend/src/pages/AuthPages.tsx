import { useState, type ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import type { z } from 'zod';
import { CURRENT_CLASSES, forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, type User } from '@udvexa/shared';
import { FormError, SelectField, TextField } from '@/components/ui/Fields';
import { PageSpinner } from '@/components/ui/States';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useSeo } from '@/seo/useSeo';
import { authService } from '@/services/auth';
import { showServerErrors } from '@/utils/forms';

function AuthShell({ title, text, children, footer }: { title: string; text?: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="wrap py-14 lg:py-20">
      <div className="mx-auto max-w-[27rem]">
        <h1 className="text-[2.5rem]">{title}</h1>
        {text && <p className="mt-3 text-lg text-muted">{text}</p>}
        <div className="mt-8">{children}</div>
        {footer && <p className="mt-8 border-t border-line pt-6">{footer}</p>}
      </div>
    </div>
  );
}

const homeFor = (user: User) => (user.role === 'student' ? '/dashboard' : '/admin');
function useReturnPath() {
  const from = (useLocation().state as { from?: string } | null)?.from;
  return (user: User) => (from && !(from.startsWith('/admin') && user.role === 'student') ? from : homeFor(user));
}

export function LoginPage() {
  useSeo('/login');
  const { user, checking, begin } = useAuth();
  const returnPath = useReturnPath();
  const location = useLocation();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.input<typeof loginSchema>>({ resolver: zodResolver(loginSchema) });
  if (checking) return <PageSpinner />;
  if (user) return <Navigate to={returnPath(user)} replace />;
  return (
    <AuthShell title="Log in" text="Welcome back to Udvexa." footer={<>New to Udvexa? <Link to="/register" state={location.state} className="link">Create an account</Link></>}>
      <form noValidate className="space-y-5" onSubmit={handleSubmit(async (d) => {
        try { begin((await authService.login(d)).data); } catch (e) { showServerErrors(e, setError); }
      })}>
        <FormError>{errors.root?.message}</FormError>
        <TextField label="Email or mobile number" autoComplete="username" error={errors.identifier?.message} {...register('identifier')} />
        <TextField label="Password" type="password" autoComplete="current-password" error={errors.password?.message} {...register('password')} />
        <Link to="/forgot-password" className="link inline-block">Forgot your password?</Link>
        <button className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Logging in' : 'Log in'}</button>
      </form>
    </AuthShell>
  );
}

export function RegisterPage() {
  useSeo('/register');
  const { user, checking, begin } = useAuth();
  const returnPath = useReturnPath();
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.input<typeof registerSchema>, unknown, z.output<typeof registerSchema>>({ resolver: zodResolver(registerSchema) });
  if (checking) return <PageSpinner />;
  if (user) return <Navigate to={returnPath(user)} replace />;
  return (
    <AuthShell title="Create an account" text="Follow your enquiries and get ready for class." footer={<>Already have an account? <Link to="/login" className="link">Log in</Link></>}>
      <form noValidate className="space-y-5" onSubmit={handleSubmit(async (d) => {
        try { begin((await authService.register(d)).data); } catch (e) { showServerErrors(e, setError); }
      })}>
        <FormError>{errors.root?.message}</FormError>
        <TextField label="Full name" autoComplete="name" error={errors.name?.message} {...register('name')} />
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <TextField label="Mobile number" type="tel" autoComplete="tel-national" error={errors.mobile?.message} {...register('mobile')} />
        <SelectField label="Current class" options={CURRENT_CLASSES} placeholder="Choose your class" error={errors.currentClass?.message} {...register('currentClass')} />
        <TextField label="Password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." error={errors.password?.message} {...register('password')} />
        <button className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Creating account' : 'Create account'}</button>
      </form>
    </AuthShell>
  );
}

export function ForgotPasswordPage() {
  useSeo({ title: 'Reset your password | Udvexa', noindex: true });
  const [sent, setSent] = useState('');
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.input<typeof forgotPasswordSchema>>({ resolver: zodResolver(forgotPasswordSchema) });
  if (sent) return <AuthShell title="Check your email" text={`If ${sent} has an Udvexa account, a reset link is on its way. It works for 30 minutes.`} footer={<Link to="/login" className="link">Back to log in</Link>}>{null}</AuthShell>;
  return (
    <AuthShell title="Reset your password" text="Enter your email and we will send you a link." footer={<Link to="/login" className="link">Back to log in</Link>}>
      <form noValidate className="space-y-5" onSubmit={handleSubmit(async ({ email }) => {
        try { await authService.forgotPassword(email); setSent(email); } catch (e) { showServerErrors(e, setError); }
      })}>
        <FormError>{errors.root?.message}</FormError>
        <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <button className="btn btn-primary w-full" disabled={isSubmitting}>Send reset link</button>
      </form>
    </AuthShell>
  );
}

export function ResetPasswordPage() {
  useSeo({ title: 'Choose a new password | Udvexa', noindex: true });
  const navigate = useNavigate();
  const toast = useToast();
  const token = useLocation().hash.slice(1);
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<z.input<typeof resetPasswordSchema>>({ resolver: zodResolver(resetPasswordSchema), defaultValues: { token } });
  if (!token) return <AuthShell title="This link is incomplete" text="Open the full link from your email, or request a new one." footer={<Link to="/forgot-password" className="link">Request a new link</Link>}>{null}</AuthShell>;
  return (
    <AuthShell title="Choose a new password" footer={<Link to="/forgot-password" className="link">Request a new link</Link>}>
      <form noValidate className="space-y-5" onSubmit={handleSubmit(async (d) => {
        try {
          await authService.resetPassword(d);
          toast('Your password has been changed.');
          navigate('/login', { replace: true });
        } catch (e) { showServerErrors(e, setError); }
      })}>
        <FormError>{errors.root?.message ?? errors.token?.message}</FormError>
        <TextField label="New password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." error={errors.password?.message} {...register('password')} />
        <button className="btn btn-primary w-full" disabled={isSubmitting}>Change password</button>
      </form>
    </AuthShell>
  );
}
