import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import type { z } from 'zod';
import { CircleCheck, PhoneCall } from 'lucide-react';
import { CALLBACK_INTERESTS, CALLBACK_TIMES, callbackSchema } from '@udvexa/shared';
import { send } from '@/api/client';
import { showServerErrors } from '@/utils/forms';
import { FormError, SelectField, TextField } from '../ui/Fields';

type In = z.input<typeof callbackSchema>;
type Out = z.output<typeof callbackSchema>;

export function CallbackSection() {
  const [done, setDone] = useState<Out | null>(null);
  const { register, handleSubmit, setError, reset, formState: { errors, isSubmitting } } = useForm<In, unknown, Out>({
    resolver: zodResolver(callbackSchema),
    defaultValues: { studentName: '', mobile: '', preferredTime: '', website: '' },
  });
  const submit = handleSubmit(async (data) => {
    try {
      await send('post', '/enquiries/callback', data);
      setDone(data);
      reset();
    } catch (error) {
      showServerErrors(error, setError);
    }
  });

  return (
    <section id="callback" aria-labelledby="callback-title" className="wrap scroll-mt-24 pb-[clamp(4rem,8vw,7rem)]">
      <div className="goal-grid grid items-center gap-x-12 gap-y-8 overflow-hidden rounded-[32px] bg-royal p-6 sm:p-10 lg:grid-cols-[0.8fr_1.6fr] lg:p-12">
        <div className="text-white">
          <span className="grid size-12 place-items-center rounded-2xl bg-white/15"><PhoneCall className="size-6" aria-hidden /></span>
          <h2 id="callback-title" className="mt-5 text-[clamp(2rem,3.4vw,2.75rem)] !text-white">Request a callback</h2>
          <p className="mt-3 max-w-[32ch] text-lg text-blue-100">Leave your number and a counsellor will call you.</p>
        </div>
        <div className="rounded-3xl bg-white p-6 shadow-goal sm:p-7">
          {done ? (
            <div role="status" className="py-4">
              <CircleCheck className="size-10 text-success" aria-hidden />
              <p className="mt-3 text-2xl font-bold text-navy">Thank you, {done.studentName.split(' ')[0]}</p>
              <p className="mt-1">We will call {done.mobile}{done.preferredTime ? ` in the ${done.preferredTime.split(',')[0].toLowerCase()}` : ' soon'}.</p>
              <button type="button" className="btn btn-outline mt-5 !rounded-xl" onClick={() => setDone(null)}>Request another call</button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate className="relative grid gap-x-5 gap-y-4 sm:grid-cols-2">
              <div className="sm:col-span-2"><FormError>{errors.root?.message}</FormError></div>
              <TextField label="Student name" autoComplete="name" error={errors.studentName?.message} {...register('studentName')} />
              <TextField label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" maxLength={16} error={errors.mobile?.message} {...register('mobile')} />
              <SelectField label="Interested course or exam" options={CALLBACK_INTERESTS} placeholder="Choose one" error={errors.interestedCourse?.message} {...register('interestedCourse')} />
              <SelectField label="Preferred time to call" optional options={[{ value: '', label: 'Any time' }, ...CALLBACK_TIMES]} error={errors.preferredTime?.message} {...register('preferredTime')} />
              <div className="absolute -left-[9999px]" aria-hidden><label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label></div>
              <button className="btn btn-primary !rounded-xl sm:col-span-2" disabled={isSubmitting}>
                {isSubmitting ? <><span aria-hidden className="size-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />Sending</> : 'Call me back'}
              </button>
            </form>
          )}
        </div>
      </div>
    </section>
  );
}
