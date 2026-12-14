import { useRef, useState } from 'react';
import {
  Check, ChevronRight, ClipboardCheck, GraduationCap, HelpCircle, LayoutDashboard, PlayCircle, Radio, SlidersHorizontal, Sparkles, X, type LucideIcon,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import type { Category } from '@udvexa/shared';
import { CourseCard } from '@/components/CourseCard';
import { FinalCta } from '@/components/home/Sections';
import { Plate } from '@/components/art/Plate';
import { Breadcrumbs } from '@/components/ui/Section';
import { CardSkeletons, Loaded, Notice, PageSpinner, ErrorNotice } from '@/components/ui/States';
import { GoalSwitch } from '@/components/home/GoalSection';
import { ImageReveal, Reveal } from '@/components/motion';
import { Photo } from '@/components/ui/Photo';
import { byGoal, goalFor } from '@/config/goals';
import { categoryImage, images } from '@/config/images';
import { useEnquiry } from '@/context/EnquiryContext';
import { useCategories, useCourses, useSite } from '@/hooks/queries';
import { useSeo } from '@/seo/useSeo';
import { NotFoundPage } from './InfoPages';

const grid = 'grid gap-6 md:grid-cols-2 lg:grid-cols-3';
const Paragraphs = ({ text }: { text: string }) => <div className="max-w-[66ch] space-y-4 text-lg leading-relaxed">{text.split(/\n\s*\n/).map((p) => <p key={p}>{p}</p>)}</div>;
const Ticks = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">
    {items.map((i) => <li key={i} className="flex gap-3"><Check className="mt-1 size-[18px] shrink-0 text-royal" strokeWidth={2.5} aria-hidden />{i}</li>)}
  </ul>
);

/* ---------- All courses ---------- */

/** Class levels in school order, so the picker reads 6, 7 ... 12, After 12. */
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const classRank = (level: string) => (/after/i.test(level) ? 99 : Number(level.match(/\d+/)?.[0] ?? 50));
const shortClass = (level: string) => (/after/i.test(level) ? 'After 12' : level.replace(/^Class\s+/i, ''));

/** Three stacked photos, one per goal, each with its sticker. */
function GoalCollage({ cats }: { cats: Category[] }) {
  const three = byGoal(cats).slice(0, 3);
  const frames = ['left-0 top-10 w-[46%] -rotate-3', 'left-[27%] top-0 z-10 w-[48%] rotate-1', 'right-0 top-16 w-[44%] rotate-3'];
  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-[34rem]" aria-hidden>
      <span className="absolute inset-x-10 top-1/3 bottom-0 rounded-full bg-[#dbe6ff] blur-3xl" />
      {three.map((c, i) => {
        const g = goalFor(c);
        return (
          <Link key={c.id} to={`/courses/${c.slug}`} tabIndex={-1} className={`absolute ${frames[i]} rounded-2xl bg-white p-2 shadow-[0_18px_40px_-18px_rgba(15,27,61,0.45)] transition-transform duration-300 hover:-translate-y-1`}>
            <Photo image={categoryImage(c)} sizes="20rem" className="aspect-[4/5] w-full rounded-xl" fallback={<Plate artwork={c.artwork} />} eager />
            <span className="absolute -bottom-3 left-1/2 -translate-x-1/2 rounded-full px-3 py-1 text-sm font-bold whitespace-nowrap text-white shadow-md" style={{ background: g.accent }}>{g.sticker}</span>
          </Link>
        );
      })}
    </div>
  );
}

const INCLUDED: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: Radio, title: 'Live classes', text: 'Day-wise timetable with the date and time of every class.' },
  { icon: PlayCircle, title: 'Recording of every class', text: 'Missed a live class? Watch it later, as often as you like.' },
  { icon: ClipboardCheck, title: 'Scheduled tests', text: 'Timed tests with your score, rank, percentile and answers explained.' },
  { icon: LayoutDashboard, title: 'Your own dashboard', text: 'Track lectures, attendance, test scores and badges in one place.' },
  { icon: Sparkles, title: 'Free demo classes', text: 'Sit a demo class before you join, with no login needed.' },
];

function Included() {
  return (
    <section className="relative overflow-hidden rounded-3xl bg-navy text-white">
      <div className="pointer-events-none absolute -top-24 -right-24 size-96 rounded-full bg-royal/40 blur-3xl" aria-hidden />
      <div className="relative grid gap-10 p-7 sm:p-12 lg:grid-cols-[1fr_1.5fr] lg:items-center">
        <div>
          <h2 className="h-section !text-white">Every course includes</h2>
          <p className="mt-4 max-w-[40ch] text-lg text-slate-300">Whichever course you pick, these come with it, online or in the classroom.</p>
          <Photo image={images.liveClass} sizes="(min-width: 1024px) 30vw, 100vw" className="mt-8 hidden aspect-[16/10] w-full rounded-2xl lg:block" />
        </div>
        <ul className="grid gap-4 sm:grid-cols-2">
          {INCLUDED.map(({ icon: Icon, title, text }, i) => (
            <li key={title} className={`rounded-2xl bg-white/[0.06] p-5 ring-1 ring-white/10 ${i === INCLUDED.length - 1 ? 'sm:col-span-2' : ''}`}>
              <span className="grid size-11 place-items-center rounded-xl bg-amber text-navy"><Icon className="size-5" aria-hidden /></span>
              <h3 className="mt-4 text-lg !text-white">{title}</h3>
              <p className="mt-1 text-slate-300">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function CategoryBanner({ cat, count }: { cat: Category; count: number }) {
  const g = goalFor(cat);
  return (
    <div className="mb-8 grid overflow-hidden rounded-3xl border border-line bg-white md:grid-cols-[1fr_17rem] lg:grid-cols-[1fr_22rem]">
      <div className="relative p-6 sm:p-8">
        <span className="absolute inset-y-0 left-0 w-1.5" style={{ background: g.accent }} aria-hidden />
        <p className="text-sm font-semibold" style={{ color: g.accent }}>{g.line.join(' ')} · {plural(count, 'course')}</p>
        <h2 className="h-section mt-1">{cat.name}</h2>
        <p className="mt-2 max-w-[56ch] text-lg text-muted">{cat.tagline}</p>
        {cat.highlights.length > 0 && (
          <ul className="mt-5 flex flex-wrap gap-2">
            {cat.highlights.slice(0, 4).map((h) => <li key={h} className="inline-flex items-center gap-1.5 rounded-full bg-mist px-3 py-1.5 text-[0.9375rem]"><Check className="size-4 shrink-0" style={{ color: g.accent }} strokeWidth={2.5} aria-hidden />{h}</li>)}
          </ul>
        )}
        <Link className="link mt-5 inline-flex items-center gap-1" to={`/courses/${cat.slug}`}>About {cat.name}<ChevronRight className="size-4" aria-hidden /></Link>
      </div>
      <Photo image={categoryImage(cat)} sizes="(min-width: 1024px) 22rem, (min-width: 768px) 17rem, 100vw" className="hidden size-full min-h-56 md:block" fallback={<Plate artwork={cat.artwork} />} />
    </div>
  );
}

export function CoursesPage() {
  useSeo('/courses');
  const categories = useCategories();
  const courses = useCourses();
  const enquire = useEnquiry();
  const site = useSite();
  const [goal, setGoal] = useState('');
  const [level, setLevel] = useState('');
  const [mode, setMode] = useState('');
  const results = useRef<HTMLDivElement>(null);

  const all = courses.data ?? [];
  const levels = [...new Set(all.map((c) => c.classLevel))].sort((a, b) => classRank(a) - classRank(b));
  const modes = [...new Set(all.flatMap((c) => c.modes))];
  const shown = all.filter((c) => (!goal || c.category?.slug === goal) && (!level || c.classLevel === level) && (!mode || c.modes.includes(mode as never)));
  const filtered = Boolean(goal || level || mode);
  const pickClass = (l: string) => { setLevel(l === level ? '' : l); setGoal(''); requestAnimationFrame(() => results.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })); };
  const chip = (active: boolean) => `rounded-full border px-3.5 py-1.5 text-[0.9375rem] font-medium whitespace-nowrap transition-colors ${active ? 'border-navy bg-navy text-white' : 'border-slate-300 bg-white text-navy hover:border-navy'}`;

  return (
    <>
      <header className="goal-sky overflow-hidden">
        <div className="wrap grid items-center gap-x-12 gap-y-12 pt-10 pb-16 lg:grid-cols-[1.1fr_1fr] lg:pt-14">
          <div>
            <Breadcrumbs items={[{ label: 'Courses' }]} />
            <h1 className="h-page max-w-[16ch]">Find the right course for your class and goal</h1>
            <p className="mt-5 max-w-[52ch] text-xl leading-relaxed text-muted">JEE, NEET and Foundation programmes, online or in the classroom. Each course page shows what is taught, the day-wise class plan and the fees.</p>
            {levels.length > 0 && (
              <div className="mt-8 rounded-2xl border border-line bg-white/80 p-5 shadow-card backdrop-blur">
                <p className="flex items-center gap-2 font-semibold text-navy"><GraduationCap className="size-5 text-royal" aria-hidden />Which class are you in?</p>
                <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Your class">
                  {levels.map((l) => <button key={l} type="button" aria-pressed={level === l} onClick={() => pickClass(l)} className={chip(level === l)}>{shortClass(l)}</button>)}
                </div>
              </div>
            )}
            {all.length > 0 && categories.data && (
              <ul className="mt-8 flex flex-wrap gap-x-8 gap-y-3">
                {[[all.length, all.length === 1 ? 'course' : 'courses'], [categories.data.length, 'goals'], [modes.length > 1 ? 'Online' : modes[0], modes.length > 1 ? 'or classroom' : 'classes'], ['Free', 'demo class']].map(([v, l]) => (
                  <li key={String(l) + v}><span className="text-2xl font-bold text-navy">{v}</span> <span className="text-muted">{l}</span></li>
                ))}
              </ul>
            )}
          </div>
          {categories.data && <GoalCollage cats={categories.data} />}
        </div>
      </header>

      <div ref={results} className="scroll-mt-24" />
      <div className="sticky top-[76px] z-20 border-b border-line bg-white/90 backdrop-blur">
        <div className="wrap flex items-center gap-2 overflow-x-auto py-3" role="toolbar" aria-label="Filter courses">
          <SlidersHorizontal className="size-5 shrink-0 text-muted" aria-hidden />
          <button type="button" aria-pressed={!goal} className={chip(!goal)} onClick={() => setGoal('')}>All goals</button>
          {categories.data && byGoal(categories.data).map((c) => <button key={c.id} type="button" aria-pressed={goal === c.slug} className={chip(goal === c.slug)} onClick={() => setGoal(goal === c.slug ? '' : c.slug)}>{goalFor(c).sticker}</button>)}
          <span className="mx-1 h-6 w-px shrink-0 bg-line" aria-hidden />
          <select aria-label="Class" value={level} onChange={(e) => setLevel(e.target.value)} className="input !min-h-9 !w-auto shrink-0 !rounded-full !py-1 text-[0.9375rem]">
            <option value="">Any class</option>
            {levels.map((l) => <option key={l} value={l}>{l}</option>)}
          </select>
          {modes.length > 1 && (
            <select aria-label="Learning mode" value={mode} onChange={(e) => setMode(e.target.value)} className="input !min-h-9 !w-auto shrink-0 !rounded-full !py-1 text-[0.9375rem]">
              <option value="">Online or classroom</option>
              {modes.map((m) => <option key={m} value={m}>{m} only</option>)}
            </select>
          )}
          {filtered && <button type="button" className="ml-auto inline-flex shrink-0 items-center gap-1 text-[0.9375rem] font-medium text-royal hover:underline" onClick={() => { setGoal(''); setLevel(''); setMode(''); }}><X className="size-4" aria-hidden />Clear</button>}
        </div>
      </div>

      <div className="wrap space-y-16 pt-12 pb-20">
        {courses.isError ? <ErrorNotice error={courses.error} retry={courses.refetch} /> : !courses.data || !categories.data ? <CardSkeletons /> : filtered ? (
          <section aria-live="polite">
            <h2 className="mb-6 text-xl">{shown.length ? `${plural(shown.length, 'course')} for you` : 'No course matches'}</h2>
            {shown.length ? <div className={grid}>{shown.map((c) => <CourseCard key={c.id} course={c} />)}</div>
              : <Notice title="Nothing matches these filters">Try another class or goal, or ask us and we will suggest the right course.</Notice>}
          </section>
        ) : byGoal(categories.data).map((cat) => {
          const items = all.filter((c) => c.category?.slug === cat.slug);
          return items.length ? (
            <section key={cat.id} id={cat.slug} className="scroll-mt-40" aria-label={cat.name}>
              <CategoryBanner cat={cat} count={items.length} />
              <div className={grid}>{items.map((c, i) => <Reveal key={c.id} delay={(i % 3) * 0.06} className="h-full"><CourseCard course={c} /></Reveal>)}</div>
            </section>
          ) : null;
        })}

        <Included />

        <section className="grid items-center gap-8 rounded-3xl border border-line bg-white p-6 sm:p-10 md:grid-cols-[auto_1fr_auto]">
          <span className="grid size-16 place-items-center rounded-2xl bg-tint text-royal"><HelpCircle className="size-8" aria-hidden /></span>
          <div>
            <h2 className="text-[1.5rem]">Not sure which course to choose?</h2>
            <p className="mt-1 max-w-[60ch] text-lg text-muted">Tell us your class and goal. A counsellor will call you back and suggest the right course, with a free demo class to try first.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn btn-primary" onClick={() => enquire({ type: 'enquiry' })}>Ask a counsellor</button>
            <button type="button" className="btn btn-outline" onClick={() => enquire({ type: 'demo' })}>Book a Free Demo</button>
          </div>
        </section>
      </div>
      {site.data && <section className="wrap pb-24"><FinalCta cta={site.data.cta} /></section>}
    </>
  );
}

export function CategoryPage() {
  const { category: slug } = useParams();
  const categories = useCategories();
  const courses = useCourses();
  const site = useSite();
  const enquire = useEnquiry();
  const category = categories.data?.find((c) => c.slug === slug);
  useSeo({ title: category && `${category.name} | Udvexa`, description: category?.tagline, image: category?.image });

  if (categories.isPending) return <PageSpinner />;
  if (categories.isError) return <div className="wrap section"><ErrorNotice error={categories.error} retry={categories.refetch} /></div>;
  if (!category) return <NotFoundPage />;
  const goal = goalFor(category);
  const inCategory = (courses.data ?? []).filter((c) => c.category?.slug === slug);
  const subjects = [...new Set(inCategory.flatMap((c) => c.subjects))].slice(0, 6);
  return (
    <>
      <header className="goal-sky overflow-hidden">
        <div className="wrap grid items-center gap-x-12 gap-y-10 pt-10 pb-14 lg:grid-cols-[1.2fr_1fr] lg:pt-12">
          <div>
            <Breadcrumbs items={[{ label: 'Courses', to: '/courses' }, { label: category.name }]} />
            <p className="text-sm font-semibold" style={{ color: goal.accent }}>{goal.line.join(' ')}</p>
            <h1 className="h-page mt-1">{category.name}</h1>
            <p className="mt-4 max-w-[52ch] text-xl leading-relaxed">{category.tagline}</p>
            {inCategory.length > 0 && (
              <ul className="mt-6 flex flex-wrap gap-2">
                <li className="rounded-full bg-white px-3.5 py-1.5 font-medium text-navy shadow-card">{inCategory.length} {inCategory.length === 1 ? 'course' : 'courses'}</li>
                {subjects.map((s) => <li key={s} className="rounded-full bg-white/70 px-3.5 py-1.5 text-[0.9375rem] text-ink ring-1 ring-line">{s}</li>)}
              </ul>
            )}
            <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-4">
              <button type="button" className="btn btn-primary" onClick={() => enquire({ type: 'demo' })}>Book a Free Demo</button>
              <GoalSwitch categories={categories.data} current={category.slug} />
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-md">
            <span className="absolute -inset-4 -z-0 rotate-3 rounded-[2rem]" style={{ background: goal.colour, opacity: 0.18 }} aria-hidden />
            <Photo image={categoryImage(category)} eager className="relative aspect-[4/3] w-full rounded-3xl shadow-[0_24px_50px_-24px_rgba(15,27,61,0.5)]" fallback={<Plate artwork={category.artwork} />} />
            <span className="absolute -bottom-4 left-6 rounded-full px-4 py-1.5 font-bold text-white shadow-md" style={{ background: goal.accent }}>{goal.sticker}</span>
          </div>
        </div>
      </header>
      <section aria-label={`${category.name} courses`} className="wrap pb-[clamp(4rem,8vw,7rem)]">
        <Loaded query={courses}>
          {(all) => {
            const items = all.filter((c) => c.category?.slug === slug);
            return items.length ? <div className={grid}>{items.map((c, i) => <Reveal key={c.id} delay={i * 0.08} className="h-full"><CourseCard course={c} /></Reveal>)}</div> : <Notice title="Courses are on the way">Send us an enquiry and we will tell you when they open.</Notice>;
          }}
        </Loaded>
      </section>
      <section className="border-t border-line">
        <div className="wrap section grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="h-section mb-6">About {category.name}</h2>
            <Paragraphs text={category.description} />
            {category.highlights.length > 0 && <div className="mt-8"><Ticks items={category.highlights} /></div>}
            <button type="button" className="btn btn-outline mt-9" onClick={() => enquire({ type: 'demo' })}>Book a Free Demo</button>
          </div>
          <ImageReveal className="rounded-2xl"><Photo image={images.why} className="aspect-[4/3] w-full" fallback={<Plate artwork={category.artwork} />} /></ImageReveal>
        </div>
      </section>
      <section className="wrap pb-16"><Included /></section>
      {site.data && <section className="wrap pb-24"><FinalCta cta={site.data.cta} /></section>}
    </>
  );
}

