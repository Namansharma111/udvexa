import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { z } from 'zod';
import { Award, BadgePercent, CalendarDays, ChevronRight, CircleCheck, ClipboardList, Gauge, House, Languages, MapPin, Trophy, Users, type LucideIcon } from 'lucide-react';
import { CURRENT_CLASSES, USAT_GOALS, enquirySchema, type Usat } from '@udvexa/shared';
import { ImageReveal, Reveal } from '@/components/motion';
import { Photo } from '@/components/ui/Photo';
import { images } from '@/config/images';
import { Accordion } from '@/components/ui/Accordion';
import { DemoTag } from '@/components/ui/DemoTag';
import { FormError, SelectField, TextField } from '@/components/ui/Fields';
import { Breadcrumbs } from '@/components/ui/Section';
import { Loaded, Notice, Skeleton } from '@/components/ui/States';
import { Sticker } from '@/components/ui/Sticker';
import { useEnquiry } from '@/context/EnquiryContext';
import { useSite } from '@/hooks/queries';
import { useSeo } from '@/seo/useSeo';
import { contentService } from '@/services/content';
import { enquiryService } from '@/services/auth';
import { showServerErrors } from '@/utils/forms';
import { rupees, whatsappLink } from '@/utils/format';

const MODES = [
  { value: 'Online', label: 'Online at home', icon: House },
  { value: 'Classroom', label: 'At an Udvexa centre', icon: MapPin },
] as const;
const goalColour: Record<(typeof USAT_GOALS)[number], string> = { Foundation: '#157A3A', JEE: '#B84A08', NEET: '#1D5FD1' };
const goalFor = (cls: string): (typeof USAT_GOALS)[number] | undefined =>
  ['Class 5', 'Class 6', 'Class 7', 'Class 8', 'Class 9'].includes(cls) ? 'Foundation' : undefined;

const formSchema = z.object({
  studentName: enquirySchema.shape.studentName,
  mobile: enquirySchema.shape.mobile,
  email: enquirySchema.shape.email,
  currentClass: enquirySchema.shape.currentClass,
  goal: z.enum(USAT_GOALS, { error: 'Choose a goal' }),
  mode: z.enum(['Online', 'Classroom'], { error: 'Choose how to take the test' }),
  testDate: z.string().max(60).default(''),
  website: z.string().max(200).default(''),
});
type In = z.input<typeof formSchema>;
type Out = z.output<typeof formSchema>;

function Choice({ name, value, label, icon: Icon, register, checked, colour }: { name: string; value: string; label: string; icon?: LucideIcon; register: ReturnType<ReturnType<typeof useForm<In, unknown, Out>>['register']>; checked: boolean; colour?: string }) {
  return (
    <label className={`flex min-h-12 cursor-pointer items-center gap-2 rounded-xl border-2 px-4 font-medium transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-royal ${checked ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-slate-400'}`}>
      <input type="radio" value={value} className="sr-only" {...register} name={name} />
      {Icon && <Icon className="size-[18px] shrink-0" aria-hidden />}
      {colour && <span aria-hidden className="size-2.5 shrink-0 rounded-full" style={{ background: checked ? '#fff' : colour }} />}
      {label}
    </label>
  );
}

function RegisterCard({ usat }: { usat: Usat }) {
  const whatsapp = useSite().data?.contact.whatsapp;
  const [sent, setSent] = useState<{ data: Out; reference: string } | null>(null);
  const { register, handleSubmit, watch, setValue, setError, getValues, formState: { errors, isSubmitting } } = useForm<In, unknown, Out>({
    resolver: zodResolver(formSchema),
    defaultValues: { studentName: '', mobile: '', email: '', testDate: usat.testDates[0]?.date ?? '', website: '' },
  });
  const goal = watch('goal');
  const mode = watch('mode');
  const classField = register('currentClass', { onChange: (e) => { const g = goalFor(e.target.value); if (g && !getValues('goal')) setValue('goal', g); } });

  const submit = handleSubmit(async (d) => {
    try {
      const res = await enquiryService.create({
        type: 'usat', studentName: d.studentName, mobile: d.mobile, email: d.email, currentClass: d.currentClass,
        interestedCourse: `${usat.name}: ${d.goal}`, preferredMode: d.mode,
        message: [d.testDate && `Test date: ${d.testDate}`, `Takes the test: ${MODES.find((m) => m.value === d.mode)!.label}`].filter(Boolean).join('\n'),
        website: d.website,
      });
      setSent({ data: d, reference: res.data?.id.slice(-6).toUpperCase() ?? '' });
    } catch (error) {
      showServerErrors(error, setError);
    }
  });

  const shell = 'rounded-3xl border border-line bg-white p-6 shadow-goal sm:p-7';
  if (!usat.isOpen) {
    return (
      <div className={shell}>
        <h2 className="text-2xl">Registration is closed</h2>
        <p className="mt-2">The next USAT dates will be announced soon. Send us an enquiry and we will tell you when registration opens.</p>
        <Link to="/contact" className="btn btn-primary mt-6 w-full !rounded-xl">Contact us</Link>
      </div>
    );
  }
  if (sent) {
    return (
      <div className={shell} role="status">
        <CircleCheck className="size-11 text-success" aria-hidden />
        <h2 className="mt-4 text-2xl">You are registered, {sent.data.studentName.split(' ')[0]}</h2>
        <p className="mt-2">We will call {sent.data.mobile} to confirm your {sent.data.goal} test{sent.data.testDate ? ` on ${sent.data.testDate}` : ''} and how to pay the registration fee. Nothing has been charged yet.</p>
        {sent.reference && <p className="mt-5 rounded-lg bg-slate-100 px-4 py-3">Your USAT reference is <strong className="text-navy">{sent.reference}</strong>.</p>}
        <div className="mt-6 flex flex-wrap gap-3">
          {whatsapp && <a className="btn btn-primary !rounded-xl" target="_blank" rel="noopener noreferrer" href={whatsappLink(whatsapp, `Hello Udvexa, I registered for ${usat.name}. My reference is ${sent.reference}.`)}>Message us on WhatsApp</a>}
          <button type="button" className="btn btn-outline !rounded-xl" onClick={() => setSent(null)}>Register another student</button>
        </div>
      </div>
    );
  }
  return (
    <div className={`${shell} relative`}>
      {usat.registrationFee > 0 && <Sticker colour="#c2410c" className="absolute -top-4 left-6 -rotate-2">Registration {rupees(usat.registrationFee)}{usat.originalFee > usat.registrationFee ? ` (was ${rupees(usat.originalFee)})` : ''}</Sticker>}
      <h2 className="pt-2 text-2xl">Register for {usat.name}</h2>
      <form onSubmit={submit} noValidate className="mt-5 space-y-5">
        <FormError>{errors.root?.message}</FormError>
        <TextField label="Student name" autoComplete="name" error={errors.studentName?.message} {...register('studentName')} />
        <TextField label="Mobile number" type="tel" inputMode="tel" autoComplete="tel-national" error={errors.mobile?.message} {...register('mobile')} />
        <SelectField label="Current class" options={CURRENT_CLASSES} placeholder="Choose a class" error={errors.currentClass?.message} {...classField} />
        <fieldset>
          <legend className="mb-2 font-medium text-navy">Goal</legend>
          <div className="flex flex-wrap gap-2">{USAT_GOALS.map((g) => <Choice key={g} name="goal" value={g} label={g === 'Foundation' ? 'Class 6 to 10' : g} colour={goalColour[g]} register={register('goal')} checked={goal === g} />)}</div>
          {errors.goal && <p className="mt-1.5 text-danger">{errors.goal.message}</p>}
        </fieldset>
        <fieldset>
          <legend className="mb-2 font-medium text-navy">How will you take the test?</legend>
          <div className="grid gap-2 min-[400px]:grid-cols-2">{MODES.map((m) => <Choice key={m.value} name="mode" value={m.value} label={m.label} icon={m.icon} register={register('mode')} checked={mode === m.value} />)}</div>
          {errors.mode && <p className="mt-1.5 text-danger">{errors.mode.message}</p>}
        </fieldset>
        {usat.testDates.length > 0 && <SelectField label="Test date" options={[...usat.testDates.map((t) => t.date), 'Not sure yet']} error={errors.testDate?.message} {...register('testDate')} />}
        <TextField label="Email" optional type="email" autoComplete="email" error={errors.email?.message} {...register('email')} />
        <div className="absolute -left-[9999px]" aria-hidden><label>Website<input tabIndex={-1} autoComplete="off" {...register('website')} /></label></div>
        <button className="btn btn-primary btn-go w-full !rounded-xl" disabled={isSubmitting}>{isSubmitting ? 'Registering' : 'Register now'}{!isSubmitting && <ChevronRight className="size-[18px]" aria-hidden />}</button>
        <p className="text-[0.9375rem] text-muted">{usat.feeNote || 'Nothing is charged on this page.'} By registering you accept our <Link to="/terms" className="link">terms</Link>.</p>
      </form>
    </div>
  );
}

const whyIcons = [BadgePercent, Gauge, House, Trophy, Award, ClipboardList];

function Section({ id, title, intro, children, tint }: { id?: string; title: string; intro?: string; children: React.ReactNode; tint?: boolean }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className={tint ? 'bg-mist' : ''}>
      <div className="wrap section">
        <h2 id={`${id}-title`} className="h-section">{title}</h2>
        {intro && <p className="mt-3 max-w-[60ch] text-lg">{intro}</p>}
        <div className="mt-10">{children}</div>
      </div>
    </section>
  );
}

function PatternTabs({ rows }: { rows: Usat['pattern'] }) {
  const [active, setActive] = useState(0);
  const row = rows[active] ?? rows[0];
  return (
    <div>
      <div role="tablist" aria-label="Goal" className="flex flex-wrap gap-2">
        {rows.map((r, i) => <button key={r.goal} type="button" role="tab" id={`pattern-${i}`} aria-controls="pattern-panel" aria-selected={i === active} onClick={() => setActive(i)} className={`btn btn-sm border ${i === active ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-navy'}`}>{r.goal}</button>)}
      </div>
      <dl id="pattern-panel" role="tabpanel" aria-labelledby={`pattern-${active}`} key={row.goal} className="fade-in mt-6 grid gap-px overflow-hidden rounded-2xl border border-line bg-line sm:grid-cols-3">
        {[['Who takes it', row.classes], ['Subjects', row.subjects], ['Format', row.format]].map(([k, v]) => <div key={k} className="bg-white p-6"><dt className="text-muted">{k}</dt><dd className="mt-1 text-lg font-semibold text-navy">{v}</dd></div>)}
      </dl>
    </div>
  );
}

function UsatContent({ usat }: { usat: Usat }) {
  const enquire = useEnquiry();
  const stepImages = [images.usat.register, images.usat.test, images.usat.scholarship];
  const steps = [
    { title: 'Register', text: `Fill in the form and choose a test date${usat.registrationFee ? `. The registration fee is ${rupees(usat.registrationFee)}` : ''}.` },
    { title: 'Take the test', text: 'Sit USAT online at home or at an Udvexa centre on your chosen date.' },
    { title: 'Use your scholarship', text: usat.resultNote || 'Get your result and use the scholarship when you enrol.' },
  ];
  const facts: [LucideIcon, string, string][] = ([[Users, 'Who can take it', usat.eligibility], [Languages, 'Language', usat.language], [House, 'Where', 'Online at home, or at an Udvexa centre'], [BadgePercent, 'Scholarship', usat.maxScholarship]] as [LucideIcon, string, string][]).filter(([, , v]) => v);
  return (
    <>
      <header className="goal-sky">
        <div className="wrap grid items-start gap-x-14 gap-y-12 pt-10 pb-16 lg:grid-cols-[1fr_25rem] lg:grid-rows-[auto_1fr]">
          <div className="lg:pt-4">
            <Breadcrumbs items={[{ label: 'Scholarships' }, { label: 'USAT' }]} />
            <div className="flex flex-wrap items-center gap-2"><Sticker className="-rotate-2">{usat.name}</Sticker>{usat.isDemo && <DemoTag>Demo dates, fees and scholarships</DemoTag>}</div>
            <h1 className="h-page mt-5 max-w-[16ch]">Udvexa Scholarship Admission Test</h1>
            <p className="mt-5 max-w-[50ch] text-xl leading-relaxed">{usat.tagline}</p>
            <ul className="mt-7 flex flex-wrap gap-2">
              {['For Classes 6 to 12 and droppers', usat.maxScholarship, 'Online or at a centre'].filter(Boolean).map((c) => <li key={c} className="rounded-full border border-line bg-white px-4 py-2 font-medium text-navy">{c}</li>)}
            </ul>
            <div className="relative mt-9">
              <Photo image={images.usat.hero} eager sizes="(min-width: 1024px) 55vw, 100vw" className="aspect-[16/10] w-full rounded-3xl border-[6px] border-white shadow-goal sm:aspect-[2/1]" />
              {usat.testDates[0] && (
                <div className="absolute -bottom-6 left-4 rounded-2xl bg-white px-5 py-3 shadow-goal sm:left-8">
                  <p className="text-[0.9375rem] text-muted">Next test</p>
                  <p className="font-bold text-navy">{usat.testDates[0].date}</p>
                </div>
              )}
            </div>
          </div>
          <div id="register" className="scroll-mt-28 lg:sticky lg:top-28 lg:row-span-2"><RegisterCard usat={usat} /></div>
          <div>
            {usat.highlights.length > 0 && (
              <ul className="grid gap-4 pt-4 sm:grid-cols-2">
                {usat.highlights.map((h, i) => {
                  const Icon = whyIcons[i % whyIcons.length];
                  return (
                    <Reveal key={h.title} delay={i * 0.06} className="h-full">
                      <li className="flex h-full gap-4 rounded-2xl border border-line bg-white p-5">
                        <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-tint text-royal"><Icon className="size-[22px]" strokeWidth={1.75} aria-hidden /></span>
                        <div><h3 className="!text-lg">{h.title}</h3><p className="mt-1 text-[0.9375rem]">{h.text}</p></div>
                      </li>
                    </Reveal>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </header>

      <section aria-labelledby="details-title" className="wrap pb-[clamp(4rem,8vw,7rem)]">
        <div className="goal-grid overflow-hidden rounded-[32px] bg-navy text-white">
          <div className="grid gap-x-10 gap-y-10 p-7 sm:p-12 lg:grid-cols-[1.4fr_1fr]">
            <div>
              <h2 id="details-title" className="h-section !text-white">Test details</h2>
              <dl className="mt-8 grid gap-x-8 gap-y-6 sm:grid-cols-2">
                {facts.map(([Icon, k, v]) => <div key={k} className="flex gap-3"><Icon className="mt-0.5 size-5 shrink-0 text-amber" strokeWidth={1.75} aria-hidden /><div><dt className="text-slate-300">{k}</dt><dd className="mt-0.5 text-lg font-medium">{v}</dd></div></div>)}
              </dl>
            </div>
            {usat.testDates.length > 0 && (
              <div className="rounded-2xl bg-white p-6 text-ink">
                <h3 className="flex items-center gap-2 !text-xl"><CalendarDays className="size-5 text-royal" aria-hidden />Test dates</h3>
                <ul className="mt-4 divide-y divide-line">
                  {usat.testDates.map((t) => <li key={t.date} className="py-3"><p className="font-semibold text-navy">{t.date}</p><p className="text-[0.9375rem] text-muted">{[t.mode, t.lastDate && `Register by ${t.lastDate}`].filter(Boolean).join('. ')}</p></li>)}
                </ul>
              </div>
            )}
          </div>
        </div>
      </section>

      {usat.pattern.length > 0 && <Section id="pattern" title="Exam pattern and syllabus" intro="Questions come from the class you are in now. Choose your goal to see the test."><PatternTabs rows={usat.pattern} /></Section>}

      {usat.slabs.length > 0 && (
        <Section id="scholarships" title="How much scholarship can you get?" intro="The scholarship is taken off the tuition fee of the Udvexa course you join." tint>
          <div className="max-w-2xl overflow-hidden rounded-2xl border border-line bg-white">
            <table className="w-full text-left">
              <caption className="sr-only">Scholarship by USAT score</caption>
              <thead className="bg-slate-100 text-navy"><tr><th scope="col" className="px-6 py-3.5 font-semibold">USAT score</th><th scope="col" className="px-6 py-3.5 font-semibold">Scholarship</th></tr></thead>
              <tbody className="divide-y divide-line">{usat.slabs.map((s) => <tr key={s.score}><td className="px-6 py-3.5">{s.score}</td><td className="px-6 py-3.5 font-semibold text-success">{s.scholarship}</td></tr>)}</tbody>
            </table>
          </div>
          {usat.isDemo && <p className="mt-4"><DemoTag>Demo scholarship amounts</DemoTag></p>}
        </Section>
      )}

      <Section id="steps" title="Your USAT in three steps">
        <ol className="grid gap-5 md:grid-cols-3">
          {steps.map((s, i) => (
            <li key={s.title} className="relative overflow-hidden rounded-3xl border border-line bg-white transition-shadow duration-300 hover:shadow-goal">
              <ImageReveal className="aspect-[16/10]"><Photo image={stepImages[i]} sizes="(min-width: 768px) 30vw, 100vw" className="size-full" /></ImageReveal>
              <span aria-hidden className="absolute top-4 left-4"><Sticker colour={['#1D5FD1', '#B84A08', '#157A3A'][i]} className={i % 2 ? 'rotate-2' : '-rotate-2'}>Step {i + 1}</Sticker></span>
              <div className="p-6">
                <h3 className="!text-xl">{s.title}</h3>
                <p className="mt-2">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
        <a href="#register" className="btn btn-primary btn-go mt-10 !rounded-xl">Register for {usat.name}<ChevronRight className="size-[18px]" aria-hidden /></a>
      </Section>

      <Section id="about" title="What is USAT?" tint>
        <div className="grid items-center gap-x-14 gap-y-8 lg:grid-cols-[1.1fr_1fr]">
          <div className="max-w-[60ch] space-y-4 text-lg leading-relaxed">{usat.about.split(/\n\s*\n/).map((p) => <p key={p}>{p}</p>)}</div>
          <ImageReveal className="rounded-3xl"><Photo image={images.usat.about} sizes="(min-width: 1024px) 45vw, 100vw" className="aspect-[4/3] w-full" /></ImageReveal>
        </div>
      </Section>

      {usat.faqs.length > 0 && <Section id="faqs" title="Questions about USAT"><div className="max-w-3xl"><Accordion items={usat.faqs.map((f) => ({ id: f.question, ...f }))} /></div></Section>}

      <section className="wrap pb-[clamp(4rem,8vw,7rem)]">
        <div className="flex flex-wrap items-center justify-between gap-6 rounded-[28px] bg-royal px-7 py-9 text-white sm:px-12">
          <div><h2 className="text-[1.875rem] !text-white">Need help with USAT?</h2><p className="mt-2 text-slate-100">Ask about registration, the test or your scholarship.</p></div>
          <button type="button" className="btn !rounded-xl bg-white text-navy hover:bg-tint" onClick={() => enquire({ course: usat.name })}>Ask a question</button>
        </div>
      </section>
    </>
  );
}

export function UsatPage() {
  useSeo('/usat');
  const query = useQuery({ queryKey: ['usat'], queryFn: contentService.usat });
  return (
    <Loaded query={query} loading={<div className="wrap py-16"><Skeleton className="h-[32rem]" /></div>}>
      {(usat) => usat ? <UsatContent usat={usat} /> : <div className="wrap py-16"><Notice title="USAT details are coming soon" /></div>}
    </Loaded>
  );
}
