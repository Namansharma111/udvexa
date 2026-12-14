import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { CircleCheck } from 'lucide-react';
import { CURRENT_CLASSES, LEARNING_MODES, enquirySchema } from '@udvexa/shared';
import { courseImage } from '@/config/images';
import { useAuth } from '@/context/AuthContext';
import { useCourses, useSite } from '@/hooks/queries';
import { enquiryService } from '@/services/auth';
import { showServerErrors } from '@/utils/forms';
import { courseDates, rupees, whatsappLink } from '@/utils/format';
import { CourseStickers } from './CourseCard';
import { DemoTag } from './ui/DemoTag';
import { FormError, SelectField, TextField } from './ui/Fields';
import { Photo } from './ui/Photo';

/** An enrolment needs a little more than an ordinary enquiry. */
const enrolSchema = enquirySchema.extend({
  parentName: z.string().trim().min(2, 'Enter a parent’s name').max(80),
  email: z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address')),
});
type Input = z.input<typeof enrolSchema>;
type Output = z.output<typeof enrolSchema>;

export function EnrolForm({ course: title = '', onDone }: { course?: string; onDone: () => void }) {
  const { user } = useAuth();
  const courses = useCourses().data ?? [];
  const whatsapp = useSite().data?.contact.whatsapp;
  const [sent, setSent] = useState<{ data: Output; reference: string } | null>(null);
  const student = user?.role === 'student' ? user : null;
  const { register, handleSubmit, setError, watch, formState: { errors, isSubmitting } } = useForm<Input, unknown, Output>({
    resolver: zodResolver(enrolSchema),
    defaultValues: {
      type: 'enrol', website: '', message: '', interestedCourse: title, parentName: '', preferredMode: courses.find((c) => c.title === title)?.modes[0] ?? 'Online',
      studentName: student?.name ?? '', mobile: student?.mobile ?? '', email: student?.email ?? '',
    },
  });
  const course = courses.find((c) => c.title === watch('interestedCourse'));

  const submit = handleSubmit(async (data) => {
    try {
      const res = await enquiryService.create(data);
      setSent({ data, reference: res.data?.id.slice(-6).toUpperCase() ?? '' });
    } catch (error) {
      showServerErrors(error, setError);
    }
  });

  if (sent) {
    return (
      <div role="status">
        <CircleCheck className="size-11 text-success" aria-hidden />
        <h3 className="mt-4 text-2xl">We have your request, {sent.data.studentName.split(' ')[0]}</h3>
        <p className="mt-2 max-w-[52ch]">Your place in {sent.data.interestedCourse} is not confirmed yet, and nothing has been charged. Here is what happens next.</p>
        <ol className="mt-6 space-y-3">
          {[`We call you on ${sent.data.mobile} to answer questions.`, 'We confirm your batch, the fee and how to pay.', 'You pay the registration fee, and your place is booked.'].map((t, i) => <li key={t} className="flex gap-4"><span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-tint font-semibold text-royal">{i + 1}</span>{t}</li>)}
        </ol>
        {sent.reference && <p className="mt-6 rounded-lg bg-slate-100 px-4 py-3">Your reference is <strong className="text-navy">{sent.reference}</strong>. Keep it for the call.</p>}
        <div className="mt-7 flex flex-wrap gap-3">
          {whatsapp && <a className="btn btn-primary" target="_blank" rel="noopener noreferrer" href={whatsappLink(whatsapp, `Hello Udvexa, I would like to enrol in ${sent.data.interestedCourse}. My reference is ${sent.reference}.`)}>Continue on WhatsApp</a>}
          <button type="button" className={`btn ${whatsapp ? 'btn-outline' : 'btn-primary'}`} onClick={onDone}>Done</button>
        </div>
      </div>
    );
  }

  const titles = courses.map((c) => c.title);
  return (
    <div className="grid gap-x-8 gap-y-7 md:grid-cols-[15rem_1fr]">
      <aside aria-label="Selected course" className="self-start overflow-hidden rounded-2xl border border-line bg-mist">
        {course ? (
          <>
            <Photo image={courseImage(course)} sizes="(min-width: 768px) 15rem, 90vw" className="hidden aspect-[16/10] w-full md:block" />
            <div className="p-5">
              <div className="flex flex-wrap gap-2"><CourseStickers course={course} /></div>
              <p className="mt-3 text-xl font-bold text-navy">{course.title}</p>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 text-[0.9375rem] md:grid-cols-1">
                {([['Dates', courseDates(course)], ['Classes', course.scheduleSummary], ['Course fee', course.pricing.price ? rupees(course.pricing.price) : 'We will tell you'], ['Registration', course.pricing.registrationFee ? rupees(course.pricing.registrationFee) : '']] as const).filter(([, v]) => v).map(([k, v]) => <div key={k}><dt className="text-muted">{k}</dt><dd className="font-medium text-navy">{v}</dd></div>)}
              </dl>
              {(course.pricing.isDemo || course.scheduleIsDemo) && <p className="mt-3"><DemoTag>Demo details</DemoTag></p>}
            </div>
          </>
        ) : <p className="p-5 text-muted">Choose a course to see its dates and fee here.</p>}
      </aside>
      <form onSubmit={submit} noValidate className="relative space-y-5">
        <FormError>{errors.root?.message}</FormError>
        <div className="grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2"><SelectField key={titles.length} label="Course" options={titles.length ? titles : title ? [title] : []} placeholder="Choose a course" error={errors.interestedCourse?.message} {...register('interestedCourse')} /></div>
          <TextField label="Student name" autoComplete="name" error={errors.studentName?.message} {...register('studentName')} />
          <TextField label="Parent name" error={errors.parentName?.message} {...register('parentName')} />
          <TextField label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" error={errors.mobile?.message} {...register('mobile')} />
          <TextField label="Email" type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
          <SelectField label="Current class" options={CURRENT_CLASSES} placeholder="Choose a class" error={errors.currentClass?.message} {...register('currentClass')} />
          <SelectField label="Learning mode" options={course?.modes ?? LEARNING_MODES} error={errors.preferredMode?.message} {...register('preferredMode')} />
        </div>
        <div className="absolute -left-[9999px]" aria-hidden><label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label></div>
        <button className="btn btn-primary w-full" disabled={isSubmitting}>{isSubmitting ? 'Sending' : 'Request admission'}</button>
        <p className="text-[0.9375rem] text-muted">You pay nothing now. We will call to confirm your batch and fee.</p>
      </form>
    </div>
  );
}
