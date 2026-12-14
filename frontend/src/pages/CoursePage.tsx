import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { CalendarDays, Check, ChevronDown, ChevronRight, CircleCheck, CircleHelp, ClipboardCheck, Clock, FileText, Hourglass, LogIn, MonitorPlay, NotebookPen, PlayCircle, Radio, Sparkles, Target, TrendingUp, Users, type LucideIcon } from 'lucide-react';
import { Link, Navigate, useLocation, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import type { CourseWithCategory, Lesson } from '@udvexa/shared';
import { statusOf } from '@/api/client';
import { Plate } from '@/components/art/Plate';
import { BrochureButton, ShareButton } from '@/components/CourseActions';
import { CourseCard, CourseStickers } from '@/components/CourseCard';
import { ClassPlayer, ClassSchedule, liveWhen, SyllabusAccordion } from '@/components/course/Classes';
import { TestRunner } from '@/components/course/TestRunner';
import { EnquiryForm } from '@/components/EnquiryForm';
import { ImageReveal, Reveal } from '@/components/motion';
import { Accordion } from '@/components/ui/Accordion';
import { DemoTag } from '@/components/ui/DemoTag';
import { Photo } from '@/components/ui/Photo';
import { SectionHeading } from '@/components/ui/Section';
import { ErrorNotice, PageSpinner } from '@/components/ui/States';
import { goalFor } from '@/config/goals';
import { courseImage, facultyImage } from '@/config/images';
import { useAuth } from '@/context/AuthContext';
import { useEnquiry } from '@/context/EnquiryContext';
import { useCourse, useCourses, useFaculty } from '@/hooks/queries';
import { useSeo } from '@/seo/useSeo';
import { contentService } from '@/services/content';
import { courseDates, coursePath, discountOf, rupees } from '@/utils/format';
import { NotFoundPage } from './InfoPages';

type Course = CourseWithCategory;

function Section({ id, title, intro, tag, children }: { id: string; title: string; intro?: string; tag?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-10 border-t border-line py-14 first:border-0 first:pt-12">
      <div className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-2">
        <h2 id={`${id}-title`} className="text-[clamp(1.75rem,3vw,2.25rem)]">{title}</h2>
        {tag}
        {intro && <p className="basis-full text-lg text-muted">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

const Points = ({ items, icon: Icon }: { items: { title: string; text: string }[]; icon: LucideIcon }) => (
  <ul className="divide-y divide-line border-y border-line">
    {items.map((p) => (
      <li key={p.title} className="grid gap-x-8 gap-y-1 py-5 sm:grid-cols-[15rem_1fr]">
        <h3 className="flex items-center gap-3 !text-lg"><Icon className="size-5 shrink-0 text-royal" strokeWidth={1.75} aria-hidden />{p.title}</h3>
        <p>{p.text}</p>
      </li>
    ))}
  </ul>
);

function Price({ course, large }: { course: Course; large?: boolean }) {
  const { price, originalPrice, isDemo } = course.pricing;
  if (!price) return <p className="text-xl font-semibold text-navy">Ask us for the fee</p>;
  return (
    <div>
      <p className="flex flex-wrap items-baseline gap-x-3">
        <span className={`leading-none font-bold text-navy ${large ? 'text-[2.75rem]' : 'text-[2rem]'}`}>{rupees(price)}</span>
        {originalPrice > price && <><span className="sr-only">instead of</span><s className="text-lg text-muted">{rupees(originalPrice)}</s></>}
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        {originalPrice > price && <span className="font-medium text-success">{discountOf(course.pricing)}% off, you save {rupees(originalPrice - price)}</span>}
        {isDemo && <DemoTag>Demo fee</DemoTag>}
      </p>
    </div>
  );
}

function Fees({ course, onEnquire }: { course: Course; onEnquire: () => void }) {
  const { plans, note, price } = course.pricing;
  return (
    <div className="grid overflow-hidden rounded-3xl border border-line shadow-card md:grid-cols-[1fr_1.35fr]">
      <div className="bg-mist p-7">
        <h3 className="!text-lg">Course fee</h3>
        <div className="mt-4"><Price course={course} large /></div>
        {course.pricing.registrationFee > 0 && <p className="mt-5 border-t border-line pt-4">Registration fee <strong className="font-bold text-navy">{rupees(course.pricing.registrationFee)}</strong></p>}
        <button type="button" className="btn btn-primary mt-6 w-full !rounded-xl" onClick={onEnquire}>Enrol Now</button>
      </div>
      <div className="p-7">
        <h3 className="!text-lg">{price && plans.length ? 'Ways to pay' : 'Payment plans'}</h3>
        {price && plans.length ? (
          <ul className="mt-2 divide-y divide-line">
            {plans.map((p) => (
              <li key={p.name} className="flex items-start justify-between gap-6 py-4">
                <span><span className="block font-semibold text-navy">{p.name}</span><span className="text-[0.9375rem] text-muted">{p.detail}</span></span>
                <span className="shrink-0 text-right"><span className="block text-xl font-bold text-navy">{rupees(p.amount)}</span><span className="text-[0.9375rem] text-muted">{p.unit}</span></span>
              </li>
            ))}
          </ul>
        ) : <p className="mt-3 text-muted">Our team will explain the fee and the payment options when you enquire.</p>}
      </div>
      {note && <p className="border-t border-line px-7 py-4 text-[0.9375rem] text-muted md:col-span-2">{note}</p>}
    </div>
  );
}

/** Cards that open to show their list, the first one open. */
function DropCards({ items }: { items: { icon: LucideIcon; title: string; list: string[]; tick: LucideIcon }[] }) {
  const [open, setOpen] = useState<string | null>(items[0]?.title ?? null);
  return (
    <ul className="space-y-3">
      {items.map(({ icon: Icon, title, list, tick: Tick }, i) => {
        const on = open === title;
        return (
          <li key={title} className={`overflow-hidden rounded-2xl border transition-colors ${on ? 'border-(--accent)/40 bg-(--wash)' : 'border-line bg-white'}`}>
            <h3 className="!text-lg">
              <button type="button" aria-expanded={on} aria-controls={`drop-${i}`} onClick={() => setOpen(on ? null : title)} className="flex w-full items-center gap-4 p-4 text-left sm:px-5">
                <span className={`grid size-10 shrink-0 place-items-center rounded-xl ${on ? 'bg-(--accent) text-white' : 'bg-slate-100 text-navy'}`}><Icon className="size-5" strokeWidth={1.75} aria-hidden /></span>
                <span className="flex-1"><span className="block font-bold text-navy">{title}</span><span className="block text-[0.9375rem] font-normal text-muted">{list.length} points</span></span>
                <ChevronDown className={`size-5 shrink-0 text-navy transition-transform duration-300 ${on ? 'rotate-180' : ''}`} aria-hidden />
              </button>
            </h3>
            <div id={`drop-${i}`} inert={!on} className={`grid transition-[grid-template-rows] duration-300 ${on ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
              <div className="overflow-hidden">
                <ul className="grid gap-x-8 gap-y-2.5 px-4 pb-5 sm:grid-cols-2 sm:px-5 sm:pl-[4.75rem]">{list.map((t) => <li key={t} className="flex gap-2.5"><Tick className="mt-0.5 size-[18px] shrink-0 text-(--accent)" aria-hidden />{t}</li>)}</ul>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}

const Tiles = ({ items, icon: Icon }: { items: { title: string; text: string }[]; icon: LucideIcon }) => (
  <ul className="grid gap-4 sm:grid-cols-2">
    {items.map((p) => (
      <li key={p.title} className="rounded-2xl border border-line bg-white p-6 transition-shadow duration-300 hover:shadow-card sm:last:odd:col-span-2">
        <span className="grid size-11 place-items-center rounded-xl bg-(--wash) text-(--accent)"><Icon className="size-[22px]" strokeWidth={1.75} aria-hidden /></span>
        <h3 className="mt-4 !text-xl">{p.title}</h3>
        <p className="mt-1.5">{p.text}</p>
      </li>
    ))}
  </ul>
);

const Tests = ({ items }: { items: { title: string; text: string }[] }) => (
  <div className="goal-grid rounded-3xl bg-navy p-6 text-white sm:p-9">
    <ul className="grid gap-x-10 gap-y-7 sm:grid-cols-2">
      {items.map((p) => <li key={p.title} className="flex gap-4"><ClipboardCheck className="mt-0.5 size-6 shrink-0 text-amber" strokeWidth={1.75} aria-hidden /><div><h3 className="!text-xl !text-white">{p.title}</h3><p className="mt-1 text-slate-200">{p.text}</p></div></li>)}
    </ul>
  </div>
);

/** Links to each part of the page, underlining the one being read. */
function SectionNav({ links }: { links: { id: string; label: string }[] }) {
  const [active, setActive] = useState(links[0].id);
  const key = links.map((l) => l.id).join();
  useEffect(() => {
    const ids = key.split(',');
    const update = () => setActive(ids.findLast((id) => (document.getElementById(id)?.getBoundingClientRect().top ?? Infinity) < 200) ?? ids[0]);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [key]);
  useEffect(() => {
    const el = document.querySelector<HTMLElement>(`[data-nav="${active}"]`);
    const bar = el?.parentElement;
    if (el && bar) bar.scrollTo({ left: el.offsetLeft - 40 });
  }, [active]);
  return (
    <nav aria-label="On this page" className="sticky top-[77px] z-30 border-b border-line bg-white">
      <div className="wrap relative flex gap-7 overflow-x-auto [scrollbar-width:none]">
        {links.map((l) => (
          <a key={l.id} href={`#${l.id}`} data-nav={l.id} aria-current={active === l.id ? 'true' : undefined}
            className={`shrink-0 border-b-[3px] py-3.5 font-medium transition-colors ${active === l.id ? 'border-royal text-royal' : 'border-transparent hover:text-royal'}`}>{l.label}</a>
        ))}
      </div>
    </nav>
  );
}

function CourseDetail({ course }: { course: Course }) {
  const courses = useCourses();
  const faculty = useFaculty();
  const enquire = useEnquiry();
  const { user } = useAuth();
  const { hash, pathname } = useLocation();
  const lessonsQuery = useQuery({ queryKey: ['lessons', course.slug, user?.id ?? ''], queryFn: () => contentService.lessons(course.slug) });
  const lessons = lessonsQuery.data?.lessons ?? [];
  const access = { enrolled: lessonsQuery.data?.enrolled ?? false, loggedIn: Boolean(user) };
  const [playing, setPlaying] = useState<Lesson | null>(null);
  const nextLive = lessons.filter((l) => l.kind === 'live' && l.startsAt && new Date(l.startsAt).getTime() > Date.now()).sort((a, b) => a.startsAt!.localeCompare(b.startsAt!))[0];
  const lectureCount = lessons.filter((l) => l.kind === 'recorded').length;
  // The page renders after its data arrives, so a link straight to a section has to be followed here.
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    // Only on arrival: the browser follows links clicked after that.
  }, []);

  const enrol = () => enquire({ type: 'enrol', course: course.title });
  const demo = () => enquire({ type: 'demo', course: course.title });
  const teachers = faculty.data?.filter((f) => course.subjects.includes(f.subject)) ?? [];
  const related = courses.data?.filter((c) => c.category?.slug === course.category?.slug && c.id !== course.id).slice(0, 3) ?? [];
  const available = course.classes.filter((c) => c.isAvailable);
  const material = [...(course.studyMaterial ? [{ title: 'Notes and problem sets', text: course.studyMaterial }] : []), ...course.practice.filter((p) => p.kind === 'material')];
  const tests = [...course.practice.filter((p) => p.kind === 'test'), ...(course.testSeries ? [{ title: 'Mock test series', text: course.testSeries }] : [])];
  const dates = courseDates(course);
  const facts: [LucideIcon, string, string][] = ([[CalendarDays, 'Dates', dates], [Clock, 'Classes', course.scheduleSummary], [Hourglass, 'Duration', course.duration], [MonitorPlay, 'Learning mode', course.modes.join(' or ')], [Radio, 'Next live class', nextLive ? liveWhen(nextLive.startsAt!) : '']] as [LucideIcon, string, string][]).filter(([, , v]) => v);
  const goal = goalFor(course.category);

  const sections = [
    { id: 'overview', label: 'Overview', show: true, body: (
      <Section id="overview" title="About this course">
        <div className="max-w-[66ch] space-y-4 text-lg leading-relaxed">{course.description.split(/\n\s*\n/).map((p) => <p key={p}>{p}</p>)}</div>
        {course.targetStudents && <div className="mt-8 flex gap-4 rounded-2xl bg-(--wash) p-5"><Users className="mt-0.5 size-6 shrink-0 text-(--accent)" aria-hidden /><div><h3 className="!text-lg">Who should join</h3><p className="mt-1">{course.targetStudents}</p></div></div>}
        <div className="mt-4">
          <DropCards items={[
            { icon: Sparkles, title: 'What is included', list: course.features, tick: Check },
            { icon: Target, title: 'Course objectives', list: course.objectives, tick: Target },
            { icon: TrendingUp, title: 'What you will be able to do', list: course.outcomes, tick: CircleCheck },
          ].filter((d) => d.list.length > 0)} />
        </div>
      </Section>
    ) },
    { id: 'syllabus', label: 'Syllabus', show: course.syllabus.length + lectureCount > 0, body: <Section id="syllabus" title="Syllabus and lectures" intro="Open a subject to see its chapters. Chapters with recorded lectures open to list them."><SyllabusAccordion course={course} lessons={lessons} access={access} onPlay={setPlaying} /></Section> },
    { id: 'classes', label: 'Classes', show: true, body: <Section id="classes" title="Day-wise class plan" intro="Pick a day to see its classes and tests. Join live at the time shown, or watch the recording after the class."><ClassSchedule lessons={lessons} access={access} onPlay={setPlaying} /></Section> },
    { id: 'faculty', label: 'Faculty', show: teachers.length > 0, body: (
      <Section id="faculty" title="Your teachers">
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {teachers.map((f) => (
            <li key={f.id} className="flex items-center gap-3.5 rounded-2xl border border-line bg-white p-3">
              <Photo image={facultyImage(f)} sizes="56px" className="size-14 shrink-0 rounded-full" fallback={<span className="grid size-full place-items-center font-bold text-navy">{f.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>} />
              <div className="min-w-0"><p className="font-semibold text-navy">{f.name}</p><p className="text-[0.9375rem] text-muted">{[f.subject, f.qualification].filter(Boolean).join(' · ')}</p></div>
            </li>
          ))}
        </ul>
      </Section>
    ) },
    { id: 'material', label: 'Material', show: material.length > 0, body: <Section id="material" title="Study material"><Tiles items={material} icon={NotebookPen} /></Section> },
    { id: 'tests', label: 'Tests', show: tests.length > 0, body: <Section id="tests" title="Test series"><Tests items={tests} /></Section> },
    { id: 'support', label: 'Support', show: course.support.length > 0, body: <Section id="support" title="Doubts, progress and mentoring"><Points items={course.support} icon={TrendingUp} /></Section> },
    { id: 'fees', label: 'Fees', show: true, body: <Section id="fees" title="Fees and payment plans"><Reveal><Fees course={course} onEnquire={enrol} /></Reveal></Section> },
    { id: 'faqs', label: 'Questions', show: course.faqs.length > 0, body: <Section id="faqs" title={`Questions about ${course.title}`}><Accordion items={course.faqs.map((f) => ({ id: f.question, ...f }))} /></Section> },
  ].filter((s) => s.show);

  return (
    <div data-mobile-bar style={{ '--accent': goal.accent, '--wash': `color-mix(in srgb, ${goal.colour} 13%, white)` } as CSSProperties}>
      <header className="goal-grid bg-navy text-white">
        <div className="wrap pt-8 lg:pt-10">
          <nav aria-label="Breadcrumb" className="text-[0.9375rem] text-slate-300">
            <ol className="flex flex-wrap gap-x-2">
              {[{ label: 'Home', to: '/' }, { label: 'Courses', to: '/courses' }, { label: course.category?.name ?? 'Course', to: `/courses/${course.category?.slug}` }].map((c) => <li key={c.to} className="flex gap-2"><Link to={c.to} className="hover:text-white hover:underline">{c.label}</Link><span aria-hidden>/</span></li>)}
              <li aria-current="page" className="text-white">{course.title}</li>
            </ol>
          </nav>
        </div>
        <div className="wrap grid items-center gap-x-12 gap-y-8 pt-7 pb-10 lg:grid-cols-[0.85fr_1.15fr] lg:pb-14">
          <div className="overflow-hidden rounded-3xl border-4 border-white/10 bg-white/5 lg:order-first">
            <ImageReveal><Photo eager image={courseImage(course)} sizes="(min-width: 1024px) 40vw, 100vw" className="aspect-[16/10] w-full" fallback={<Plate artwork={course.artwork} className="aspect-[16/10] w-full" />} /></ImageReveal>
            <p className="flex items-center justify-center gap-2 bg-(--accent) py-2.5 text-[0.9375rem] font-bold tracking-wide text-white"><span aria-hidden className="size-2 rounded-full bg-white" />{course.modes.join(' and ')} course</p>
          </div>
          <div>
            <div className="mb-5 flex flex-wrap gap-2"><CourseStickers course={course} /></div>
            <h1 className="h-page !text-white">{course.title}</h1>
            <p className="mt-5 max-w-[46ch] text-xl leading-relaxed text-slate-200">{course.summary}</p>
            <dl className="mt-8 grid gap-x-8 gap-y-5 border-t border-white/20 pt-7 min-[420px]:grid-cols-2">
              {facts.map(([Icon, k, v]) => <div key={k} className="flex gap-3"><Icon className="mt-0.5 size-5 shrink-0 text-amber" strokeWidth={1.75} aria-hidden /><div><dt className="text-[0.9375rem] text-slate-300">{k}</dt><dd className="font-medium">{v}</dd></div></div>)}
            </dl>
            <div className="mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-2">
              <span className="text-[2.25rem] leading-none font-bold">{course.pricing.price ? rupees(course.pricing.price) : 'Ask us for the fee'}</span>
              {discountOf(course.pricing) > 0 && <><s className="text-lg text-slate-300">{rupees(course.pricing.originalPrice)}</s><span className="font-medium text-amber">{discountOf(course.pricing)}% off</span></>}
              {(course.pricing.isDemo || course.scheduleIsDemo) && <DemoTag>Demo fee and dates</DemoTag>}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <button type="button" className="btn btn-go !rounded-xl bg-white text-navy hover:bg-tint" onClick={enrol}>Enrol Now<ChevronRight className="size-[18px]" aria-hidden /></button>
              <button type="button" className="btn !rounded-xl border border-white/50 text-white hover:border-white hover:bg-white/10" onClick={demo}>Book a Free Demo</button>
              <BrochureButton course={course} className="btn !px-3 text-white hover:underline" />
            </div>
          </div>
        </div>
      </header>

      <SectionNav links={[...sections, { id: 'admission', label: 'Admission' }]} />

      <div className="wrap grid gap-x-14 lg:grid-cols-[minmax(0,1fr)_330px]">
        <div className="min-w-0">{sections.map((s) => <div key={s.id} className="[&:not(:first-child)>section]:!border-t [&:not(:first-child)>section]:!pt-14">{s.body}</div>)}</div>
        <aside className="hidden lg:block" aria-label="Fee and enquiry">
          <div className="sticky top-[158px] mt-12 mb-14 rounded-3xl border border-line bg-white p-6 shadow-goal">
            <div className="mb-3 flex items-start justify-between gap-3"><p className="pt-1 text-xl leading-tight font-bold text-navy">{course.title}</p><ShareButton course={course} /></div>
            {access.enrolled ? (
              <div className="mt-2">
                <p className="flex items-center gap-2 font-semibold text-success"><CircleCheck className="size-5" aria-hidden />You are enrolled</p>
                <div className="mt-5 grid gap-3">
                  <a href="#classes" className="btn btn-primary btn-go !rounded-xl"><PlayCircle className="size-[18px]" aria-hidden />Go to classes</a>
                  <a href="#syllabus" className="btn btn-outline !rounded-xl">Browse lectures</a>
                </div>
              </div>
            ) : (
              <>
                <Price course={course} />
                <div className="mt-6 grid gap-3">
                  <button type="button" className="btn btn-primary btn-go !rounded-xl" onClick={enrol}>Enrol Now<ChevronRight className="size-[18px]" aria-hidden /></button>
                  <button type="button" className="btn btn-outline !rounded-xl" onClick={demo}>Book a Free Demo</button>
                  <BrochureButton course={course} className="btn !rounded-xl bg-slate-100 text-navy hover:bg-slate-200" label="Download brochure" />
                </div>
                {!user && <Link to="/login" state={{ from: pathname }} className="mt-4 flex items-center justify-center gap-2 text-[0.9375rem] font-medium text-royal hover:underline"><LogIn className="size-4" aria-hidden />Enrolled already? Log in</Link>}
              </>
            )}
            <ul className="mt-6 space-y-2.5 border-t border-line pt-5 text-[0.9375rem]">
              {[lectureCount > 0 && `${lectureCount} recorded lectures`, nextLive && `Next live class ${liveWhen(nextLive.startsAt!)}`, ...available.map((c) => c.title)].filter((t): t is string => Boolean(t)).slice(0, 5).map((t) => <li key={t} className="flex gap-2.5"><Check className="mt-0.5 size-[18px] shrink-0 text-royal" strokeWidth={2.5} aria-hidden />{t}</li>)}
            </ul>
          </div>
        </aside>
      </div>

      <section id="admission" aria-labelledby="admission-title" className="scroll-mt-10 border-t border-line bg-mist">
        <div className="wrap section grid gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.35fr]">
          <div>
            <h2 id="admission-title" className="h-section">Apply for {course.title}</h2>
            <p className="mt-4 max-w-[40ch] text-lg">Send us your details. We will call to talk about the course, the fee and the next batch.</p>
            <ol className="mt-8 space-y-5">
              {[[FileText, 'Send this form', 'It takes about a minute.'], [CircleHelp, 'Talk to us', 'Ask anything. Parents are welcome on the call.'], [Target, 'Sit in a demo class', 'Decide after you have seen how we teach.']].map(([Icon, t, d]) => {
                const I = Icon as LucideIcon;
                return <li key={t as string} className="flex gap-4"><I className="mt-0.5 size-6 shrink-0 text-royal" strokeWidth={1.75} aria-hidden /><span><span className="block font-semibold text-navy">{t as string}</span><span className="text-muted">{d as string}</span></span></li>;
              })}
            </ol>
          </div>
          <div className="relative rounded-3xl border border-line bg-white p-6 shadow-sheet sm:p-9"><EnquiryForm course={course.title} /></div>
        </div>
      </section>

      {related.length > 0 && <section className="wrap section"><SectionHeading title={`More in ${course.category?.name}`} /><div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{related.map((c) => <CourseCard key={c.id} course={c} />)}</div></section>}

      <div className="fixed inset-x-0 bottom-0 z-30 flex items-center justify-between gap-4 border-t border-line bg-white px-5 py-3 lg:hidden">
        <p className="leading-tight"><span className="block text-xl font-bold text-navy">{course.pricing.price ? rupees(course.pricing.price) : 'Ask for the fee'}</span>{course.pricing.price > 0 && course.pricing.isDemo && <span className="text-sm text-[#92400e]">Demo fee</span>}</p>
        {access.enrolled ? <a href="#classes" className="btn btn-primary !rounded-xl">Go to classes</a> : <button type="button" className="btn btn-primary !rounded-xl" onClick={enrol}>Enrol Now</button>}
      </div>

      <ClassPlayer slug={course.slug} courseTitle={course.title} lesson={playing?.kind === 'test' ? null : playing} onClose={() => setPlaying(null)} />
      <TestRunner slug={course.slug} lesson={playing?.kind === 'test' ? playing : null} onClose={() => setPlaying(null)} />
    </div>
  );
}

export function CoursePage() {
  const { slug = '', category } = useParams();
  const query = useCourse(slug);
  const course = query.data;
  useSeo({
    title: course && `${course.title} | Udvexa`, description: course?.summary, image: course?.image,
    jsonLd: course && { '@type': 'Course', name: course.title, description: course.summary, provider: { '@type': 'EducationalOrganization', name: 'Udvexa', url: 'https://www.udvexa.com' } },
  });
  if (query.isPending) return <PageSpinner />;
  if (!course) return statusOf(query.error) === 404 ? <NotFoundPage /> : <div className="wrap section"><ErrorNotice error={query.error} retry={query.refetch} /></div>;
  if (course.category && course.category.slug !== category) return <Navigate to={coursePath(course)} replace />;
  return <CourseDetail key={course.id} course={course} />;
}
