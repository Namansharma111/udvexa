import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { CircleCheck } from 'lucide-react';
import { CURRENT_CLASSES, LEARNING_MODES, enquirySchema } from '@udvexa/shared';
import { useAuth } from '@/context/AuthContext';
import { useCourses, useSite } from '@/hooks/queries';
import { enquiryService } from '@/services/auth';
import { showServerErrors } from '@/utils/forms';
import { whatsappLink } from '@/utils/format';
import { FormError, SelectField, TextAreaField, TextField } from './ui/Fields';

type Input = z.input<typeof enquirySchema>;
type Output = z.output<typeof enquirySchema>;

export function EnquiryForm({ type = 'enquiry', course = '', onDone }: { type?: Input['type']; course?: string; onDone?: () => void }) {
  const { user } = useAuth();
  const courses = useCourses();
  const site = useSite();
  const [sent, setSent] = useState<Output | null>(null);
  const userClass = CURRENT_CLASSES.find((c) => c === user?.currentClass);
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<Input, unknown, Output>({
    resolver: zodResolver(enquirySchema),
    defaultValues: {
      type, website: '', parentName: '', message: '', interestedCourse: course, preferredMode: 'Online',
      studentName: user?.role === 'student' ? user.name : '', mobile: user?.role === 'student' ? user.mobile : '',
      email: user?.role === 'student' ? user.email : '', ...(userClass && { currentClass: userClass }),
    },
  });

  if (sent) {
    const whatsapp = site.data?.contact.whatsapp;
    return (
      <div role="status" className="py-4">
        <CircleCheck className="size-10 text-success" />
        <h3 className="mt-4 text-2xl">Thank you, {sent.studentName.split(' ')[0]}</h3>
        <p className="mt-2">We have your {type === 'demo' ? 'demo request' : 'enquiry'} for {sent.interestedCourse} and will call you on {sent.mobile}.</p>
        <div className="mt-6 flex flex-wrap gap-3">
          {whatsapp && (
            <a className="btn btn-primary" target="_blank" rel="noopener noreferrer" href={whatsappLink(whatsapp, `Hello Udvexa, I am ${sent.studentName} (${sent.currentClass}). I have enquired about ${sent.interestedCourse}.`)}>Continue on WhatsApp</a>
          )}
          <button type="button" className="btn btn-outline" onClick={() => { if (onDone) onDone(); else { reset(); setSent(null); } }}>{onDone ? 'Close' : 'Send another enquiry'}</button>
        </div>
      </div>
    );
  }

  const submit = handleSubmit(async (data) => {
    try {
      await enquiryService.create(data);
      setSent(data);
    } catch (error) {
      showServerErrors(error, setError);
    }
  });
  const options = [...(courses.data?.map((c) => c.title) ?? (course ? [course] : [])), 'Not sure yet'];

  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <FormError>{errors.root?.message}</FormError>
      <div className="grid gap-5 sm:grid-cols-2">
        <TextField label="Student name" autoComplete="name" error={errors.studentName?.message} {...register('studentName')} />
        <TextField label="Parent name" optional error={errors.parentName?.message} {...register('parentName')} />
        <TextField label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" error={errors.mobile?.message} {...register('mobile')} />
        <TextField label="Email" optional type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <SelectField label="Current class" options={CURRENT_CLASSES} placeholder="Choose a class" error={errors.currentClass?.message} {...register('currentClass')} />
        {/* Remounts when courses arrive so a preselected course is picked up. */}
        <SelectField key={options.length} label="Interested course" options={options} placeholder="Choose a course" error={errors.interestedCourse?.message} {...register('interestedCourse')} />
      </div>
      <fieldset>
        <legend className="mb-2 font-medium text-navy">Preferred learning mode</legend>
        <div className="flex flex-wrap gap-x-6 gap-y-2">
          {LEARNING_MODES.map((m) => (
            <label key={m} className="flex cursor-pointer items-center gap-2"><input type="radio" value={m} className="size-4 accent-royal" {...register('preferredMode')} />{m}</label>
          ))}
        </div>
      </fieldset>
      <TextAreaField label="Message" optional rows={3} error={errors.message?.message} {...register('message')} />
      <div className="absolute -left-[9999px]" aria-hidden><label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label></div>
      <button className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Sending' : type === 'demo' ? 'Book a free demo' : 'Send enquiry'}</button>
    </form>
  );
}
