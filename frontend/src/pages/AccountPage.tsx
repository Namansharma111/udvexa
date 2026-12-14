import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { Link } from 'react-router-dom';
import type { z } from 'zod';
import { CURRENT_CLASSES, changePasswordSchema, updateProfileSchema } from '@udvexa/shared';
import { messageOf } from '@/api/client';
import { FormError, SelectField, TextField } from '@/components/ui/Fields';
import { Loaded, Notice, Skeleton } from '@/components/ui/States';
import { useAuth } from '@/context/AuthContext';
import { useEnquiry } from '@/context/EnquiryContext';
import { useToast } from '@/context/ToastContext';
import { useSeo } from '@/seo/useSeo';
import { authService } from '@/services/auth';
import { showServerErrors } from '@/utils/forms';
import { formatDate } from '@/utils/format';

const statusText = { new: 'Received', contacted: 'We have contacted you', enrolled: 'Enrolled', closed: 'Closed' };

function ProfileForm() {
  const { user, setUser } = useAuth();
  const toast = useToast();
  type In = z.input<typeof updateProfileSchema>;
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<In>({ resolver: zodResolver(updateProfileSchema), defaultValues: { name: user!.name, currentClass: user!.currentClass as In['currentClass'] } });
  return (
    <form noValidate className="space-y-5" onSubmit={handleSubmit(async (d) => {
      try { setUser((await authService.updateProfile(d)).data); toast('Profile saved.'); } catch (e) { showServerErrors(e, setError); }
    })}>
      <FormError>{errors.root?.message}</FormError>
      <TextField label="Full name" error={errors.name?.message} {...register('name')} />
      <SelectField label="Current class" options={CURRENT_CLASSES} placeholder="Not set" error={errors.currentClass?.message} {...register('currentClass')} />
      <p className="text-muted">{user!.rollNumber && <>Roll no. {user!.rollNumber}<br /></>}{user!.email}<br />{user!.mobile}</p>
      <button className="btn btn-primary" disabled={isSubmitting}>Save profile</button>
    </form>
  );
}

function PasswordForm() {
  const { begin } = useAuth();
  const toast = useToast();
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<z.input<typeof changePasswordSchema>>({ resolver: zodResolver(changePasswordSchema) });
  return (
    <form noValidate className="space-y-5" onSubmit={handleSubmit(async (d) => {
      try { begin((await authService.changePassword(d)).data); reset(); toast('Password changed.'); } catch (e) { showServerErrors(e, setError); }
    })}>
      <TextField label="Current password" type="password" autoComplete="current-password" error={errors.currentPassword?.message} {...register('currentPassword')} />
      <TextField label="New password" type="password" autoComplete="new-password" hint="At least 8 characters, with a letter and a number." error={errors.newPassword?.message} {...register('newPassword')} />
      <button className="btn btn-outline" disabled={isSubmitting}>Change password</button>
    </form>
  );
}

export function AccountPage() {
  useSeo({ title: 'My account | Udvexa', noindex: true });
  const { user, logout } = useAuth();
  const toast = useToast();
  const enquire = useEnquiry();
  const enquiries = useQuery({ queryKey: ['me', 'enquiries'], queryFn: authService.myEnquiries });
  return (
    <div className="wrap py-14">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-[2.75rem]">Hello, {user!.name.split(' ')[0]}</h1>
        <div className="flex gap-3">
          <Link to={user!.role === 'student' ? '/dashboard' : '/admin'} className="btn btn-primary">Dashboard</Link>
          <button type="button" className="btn btn-outline" onClick={() => logout().catch((e) => toast(messageOf(e), 'error'))}>Log out</button>
        </div>
      </div>
      <div className="mt-12 grid gap-x-16 gap-y-14 lg:grid-cols-[1.5fr_1fr]">
        <section>
          <h2 className="mb-5 text-2xl">Your enquiries</h2>
          <Loaded query={enquiries} loading={<Skeleton className="h-40" />}>
            {(items) => items.length === 0 ? (
              <Notice title="No enquiries yet" action={<button type="button" className="btn btn-primary" onClick={() => enquire()}>Enquire Now</button>}>Interested in a course? Send an enquiry and follow it here.</Notice>
            ) : (
              <ul className="divide-y divide-line border-y border-line">
                {items.map((e) => <li key={e.id} className="flex flex-wrap items-baseline justify-between gap-x-6 py-4"><span><span className="block text-lg font-semibold text-navy">{e.interestedCourse}</span><span className="text-muted">{formatDate(e.createdAt)}</span></span><span>{statusText[e.status]}</span></li>)}
              </ul>
            )}
          </Loaded>
        </section>
        <div className="space-y-12">
          <section><h2 className="mb-5 text-2xl">Profile</h2><ProfileForm /></section>
          <section className="border-t border-line pt-9"><h2 className="mb-5 text-2xl">Password</h2><PasswordForm /></section>
        </div>
      </div>
    </div>
  );
}
