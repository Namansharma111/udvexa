import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuth } from '@/context/AuthContext';
import { Atom, BookOpen, Brain, ClipboardList, ChevronDown, ChevronLeft, ChevronRight, CircleCheck, Clock, Dna, ExternalLink, FlaskConical, Leaf, Lock, LogIn, Microscope, PawPrint, PlayCircle, Radio, Sigma, Video, type LucideIcon } from 'lucide-react';
import type { CourseWithCategory, Lesson } from '@udvexa/shared';
import { messageOf, statusOf } from '@/api/client';
import { DemoTag } from '@/components/ui/DemoTag';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/States';
import { useEnquiry } from '@/context/EnquiryContext';
import { contentService } from '@/services/content';

type Course = CourseWithCategory;
export interface Access { enrolled: boolean; loggedIn: boolean }

export const subjectIcons: Record<string, LucideIcon> = { Physics: Atom, Chemistry: FlaskConical, Mathematics: Sigma, Botany: Leaf, Zoology: PawPrint, Biology: Dna, Science: Microscope, 'Mental Ability': Brain };

/* ---------- Times, always shown in India time ---------- */
const IST = 'Asia/Kolkata';
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('en-IN', { timeZone: IST, ...o }).format(new Date(d));
export const minutes = (m: number) => (m >= 60 ? `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}` : `${m} min`);
export const liveWhen = (d: string) => `${fmt(d, { weekday: 'short', day: 'numeric', month: 'short' })}, ${fmt(d, { hour: 'numeric', minute: '2-digit' }).toLowerCase()}`;
const OPENS = 15 * 60_000;
const liveState = (l: Lesson, now: number) => {
  const start = new Date(l.startsAt!).getTime();
  if (now > start + (l.durationMinutes + 30) * 60_000) return 'ended';
  if (now >= start - OPENS) return 'open';
  return 'later';
};

/* ---------- The player ---------- */
export function ClassPlayer({ slug, courseTitle, lesson, onClose }: { slug: string; courseTitle: string; lesson: Lesson | null; onClose: () => void }) {
  const enquire = useEnquiry();
  const { pathname } = useLocation();
  const query = useQuery({
    queryKey: ['play', slug, lesson?.id], queryFn: () => contentService.play(slug, lesson!.id),
    enabled: Boolean(lesson), retry: false, staleTime: 0, gcTime: 0,
  });
  const status = statusOf(query.error);
  const code = (query.error as { response?: { data?: { error?: { code?: string } } } } | null)?.response?.data?.error?.code;
  const data = query.data;
  const { user } = useAuth();
  const client = useQueryClient();
  const [done, setDone] = useState(false);
  const [marking, setMarking] = useState(false);
  useEffect(() => setDone(Boolean(lesson?.myProgress?.completed)), [lesson?.id]);
  // Students mark a lecture or recording done; a video file marks itself at the end. Joining a live class counts as attending it.
  const isLiveNow = lesson?.kind === 'live' && lesson.startsAt && liveState(lesson, Date.now()) !== 'ended';
  const canMark = user?.role === 'student' && lesson && !isLiveNow && data;
  const markDone = async () => {
    if (!lesson || done || marking) return;
    setMarking(true);
    try { await contentService.complete(slug, lesson.id); setDone(true); client.invalidateQueries({ queryKey: ['lessons', slug] }); client.invalidateQueries({ queryKey: ['me', 'dashboard'] }); } catch { /* the button stays, so the student can try again */ }
    setMarking(false);
  };
  return (
    <Modal wide open={Boolean(lesson)} title={lesson?.title ?? ''} onClose={onClose}>
      {lesson && (
        <div>
          <p className="-mt-2 mb-5 text-muted">{[lesson.subject, lesson.chapter !== lesson.title && lesson.chapter, lesson.kind === 'live' && lesson.startsAt ? liveWhen(lesson.startsAt) : minutes(lesson.durationMinutes)].filter(Boolean).join(' · ')}</p>
          {query.isPending ? <Skeleton className="aspect-video w-full rounded-2xl" />
            : query.isError ? (
              <div className="grid aspect-video w-full place-items-center rounded-2xl bg-slate-100 p-6 text-center">
                <div>
                  <Lock className="mx-auto size-9 text-slate-400" aria-hidden />
                  <p className="mt-3 text-lg font-semibold text-navy">{messageOf(query.error)}</p>
                  <div className="mt-5 flex flex-wrap justify-center gap-3">
                    {status === 401 && <Link to="/login" state={{ from: pathname }} className="btn btn-primary !rounded-xl" onClick={onClose}><LogIn className="size-[18px]" aria-hidden />Log in</Link>}
                    {(status === 401 || code === 'NOT_ENROLLED') && (
                      <button type="button" className="btn btn-outline !rounded-xl" onClick={() => { onClose(); enquire({ type: 'enrol', course: courseTitle }); }}>Enrol in this course</button>
                    )}
                  </div>
                </div>
              </div>
            ) : data?.type === 'iframe' ? (
              <div className="aspect-video w-full overflow-hidden rounded-2xl bg-black">
                <iframe src={data.src} title={data.title} className="size-full" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
              </div>
            ) : data?.type === 'video' ? (
              <video src={data.src} controls controlsList="nodownload" playsInline onEnded={() => canMark && markDone()} className="aspect-video w-full rounded-2xl bg-black" />
            ) : data && (
              <div className="rounded-2xl bg-mist p-7 text-center">
                <Video className="mx-auto size-10 text-royal" strokeWidth={1.5} aria-hidden />
                <p className="mt-3 text-lg font-semibold text-navy">{lesson.kind === 'live' ? 'Your class is ready' : 'This lecture opens on another site'}</p>
                <p className="mt-1 text-muted">It opens in a new tab.</p>
                <a href={data.src} target="_blank" rel="noopener noreferrer" className="btn btn-primary mt-5 !rounded-xl">{lesson.kind === 'live' ? 'Join class' : 'Open lecture'}<ExternalLink className="size-4" aria-hidden /></a>
              </div>
            )}
          {canMark && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-mist px-4 py-3">
              <p className="text-[0.9375rem] text-muted">{done ? 'This lecture counts towards your course progress.' : 'Finished watching? Mark it done to track your progress.'}</p>
              {done ? <span className="flex items-center gap-1.5 font-semibold text-[#166534]"><CircleCheck className="size-5" aria-hidden />Completed</span>
                : <button type="button" className="btn btn-sm btn-primary !rounded-lg" disabled={marking} onClick={markDone}><CircleCheck className="size-4" aria-hidden />{marking ? 'Saving' : 'Mark as completed'}</button>}
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

/* ---------- One lecture row ---------- */
/** The label on a test: its score once submitted, else its size. */
const testNote = (l: Lesson) => (l.myAttempt?.submitted ? `Score ${l.myAttempt.score}/${l.myAttempt.total}` : `${l.questionCount} questions · ${minutes(l.durationMinutes)}`);
const Badge = ({ children, tone }: { children: ReactNode; tone: 'green' | 'amber' }) => <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-bold ${tone === 'green' ? 'bg-[#dcfce7] text-[#166534]' : 'bg-[#fef3c7] text-[#92400e]'}`}>{children}</span>;

function LessonRow({ lesson, access, onPlay }: { lesson: Lesson; access: Access; onPlay: (l: Lesson) => void }) {
  const cls = 'flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left';
  if (lesson.kind === 'test') {
    return (
      <li><button type="button" onClick={() => onPlay(lesson)} className={`${cls} hover:bg-white`} aria-label={`Test: ${lesson.title}`}>
        <ClipboardList className="size-5 shrink-0 text-(--accent)" strokeWidth={1.75} aria-hidden />
        <span className="min-w-0 flex-1">{lesson.title}</span>
        <Badge tone="amber">TEST</Badge>
        <span className="shrink-0 text-[0.9375rem] text-muted">{testNote(lesson)}</span>
      </button></li>
    );
  }
  const open = lesson.hasVideo && (lesson.isFree || access.enrolled);
  const finished = lesson.myProgress?.completed;
  const Icon = finished ? CircleCheck : !lesson.hasVideo ? Clock : open ? PlayCircle : Lock;
  const body = (
    <>
      <Icon className={`size-5 shrink-0 ${finished ? 'text-success' : open ? 'text-(--accent)' : 'text-slate-400'}`} strokeWidth={1.75} aria-label={finished ? 'Completed' : undefined} aria-hidden={!finished} />
      <span className="min-w-0 flex-1">{lesson.title}</span>
      {lesson.isFree && lesson.hasVideo && <Badge tone="green">FREE DEMO</Badge>}
      <span className="shrink-0 text-[0.9375rem] text-muted">{lesson.hasVideo ? minutes(lesson.durationMinutes) : 'Coming soon'}</span>
    </>
  );
  return lesson.hasVideo
    ? <li><button type="button" onClick={() => onPlay(lesson)} className={`${cls} hover:bg-white`} aria-label={`${open ? 'Play' : 'Locked'}: ${lesson.title}`}>{body}</button></li>
    : <li className={`${cls} text-muted`}>{body}</li>;
}

/* ---------- Syllabus: subjects open into chapters, chapters into their lectures ---------- */
function Collapse({ open, id, children }: { open: boolean; id: string; children: ReactNode }) {
  return (
    <div id={id} inert={!open} className={`grid transition-[grid-template-rows] duration-300 ${open ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'}`}>
      <div className="overflow-hidden">{children}</div>
    </div>
  );
}

export function SyllabusAccordion({ course, lessons, access, onPlay }: { course: Course; lessons: Lesson[]; access: Access; onPlay: (l: Lesson) => void }) {
  // Recorded lectures and tests both sit under their chapter.
  const recorded = lessons.filter((l) => l.kind === 'recorded' || l.kind === 'test');
  const testCount = recorded.filter((l) => l.kind === 'test').length;
  const count = (list: Lesson[]) => { const t = list.filter((l) => l.kind === 'test').length, r = list.length - t; return [r && `${r} ${r === 1 ? 'lecture' : 'lectures'}`, t && `${t} ${t === 1 ? 'test' : 'tests'}`].filter(Boolean).join(' · '); };
  // Lectures are matched to the syllabus by subject and chapter name. Anything else is listed under its subject.
  const subjects = useMemo(() => {
    const list = course.syllabus.map((s) => ({ ...s, extra: [] as Lesson[] }));
    for (const l of recorded) {
      const s = list.find((x) => x.subject === l.subject);
      if (!s) list.push({ subject: l.subject || (l.kind === 'test' ? 'Tests' : 'More lectures'), focus: '', topics: [], extra: [l] });
      else if (!s.topics.includes(l.chapter)) s.extra.push(l);
    }
    return list;
  }, [course.syllabus, recorded]);
  const [openSubjects, setOpenSubjects] = useState<string[]>(subjects[0] ? [subjects[0].subject] : []);
  const [openChapters, setOpenChapters] = useState<string[]>([]);
  const toggle = (list: string[], set: (v: string[]) => void, key: string) => set(list.includes(key) ? list.filter((k) => k !== key) : [...list, key]);
  const allOpen = openSubjects.length === subjects.length;
  const chapters = subjects.reduce((n, s) => n + s.topics.length, 0);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">{[`${subjects.length} subjects`, `${chapters} chapters`, recorded.length - testCount && `${recorded.length - testCount} recorded lectures`, testCount && `${testCount} ${testCount === 1 ? 'test' : 'tests'}`].filter(Boolean).join(' · ')}</p>
        <button type="button" className="link text-[0.9375rem]" onClick={() => setOpenSubjects(allOpen ? [] : subjects.map((s) => s.subject))}>{allOpen ? 'Collapse all' : 'Expand all'}</button>
      </div>
      <ul className="space-y-3">
        {subjects.map((s, si) => {
          const Icon = subjectIcons[s.subject] ?? BookOpen;
          const open = openSubjects.includes(s.subject);
          const inSubject = recorded.filter((l) => l.subject === s.subject || (!s.topics.length && s.extra.includes(l)));
          const panel = `subject-panel-${si}`;
          return (
            <li key={s.subject} className={`overflow-hidden rounded-2xl border transition-colors ${open ? 'border-(--accent)/40 bg-(--wash)' : 'border-line bg-white'}`}>
              <h3 className="!text-lg">
                <button type="button" aria-expanded={open} aria-controls={panel} onClick={() => toggle(openSubjects, setOpenSubjects, s.subject)} className="flex w-full items-center gap-4 p-4 text-left sm:p-5">
                  <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${open ? 'bg-(--accent) text-white' : 'bg-slate-100 text-navy'}`}><Icon className="size-[22px]" strokeWidth={1.75} aria-hidden /></span>
                  <span className="min-w-0 flex-1"><span className="block text-lg font-bold text-navy">{s.subject}</span><span className="block text-[0.9375rem] font-normal text-muted">{[s.topics.length && `${s.topics.length} chapters`, count(inSubject)].filter(Boolean).join(' · ')}</span></span>
                  <ChevronDown className={`size-5 shrink-0 text-navy transition-transform duration-300 ${open ? 'rotate-180' : ''}`} aria-hidden />
                </button>
              </h3>
              <Collapse open={open} id={panel}>
                <div className="px-2.5 pb-2.5 sm:px-5 sm:pb-5">
                  {s.focus && <p className="mb-4 max-w-[62ch] px-1.5 text-navy sm:px-0">{s.focus}</p>}
                  <ol className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-white">
                    {s.topics.map((topic, ti) => {
                      const items = recorded.filter((l) => l.subject === s.subject && l.chapter === topic);
                      const key = `${s.subject}/${topic}`;
                      const chapterOpen = openChapters.includes(key);
                      const head = (
                        <>
                          <span className="grid size-7 shrink-0 place-items-center rounded-full bg-slate-100 text-sm font-semibold text-navy">{ti + 1}</span>
                          <span className="min-w-0 flex-1">{topic}</span>
                          {items.length > 0 && <span className="shrink-0 text-[0.9375rem] text-muted">{count(items)}</span>}
                        </>
                      );
                      return (
                        <li key={topic}>
                          {items.length ? (
                            <>
                              <button type="button" aria-expanded={chapterOpen} aria-controls={`ch-${si}-${ti}`} onClick={() => toggle(openChapters, setOpenChapters, key)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-mist">
                                {head}<ChevronDown className={`size-4 shrink-0 text-muted transition-transform ${chapterOpen ? 'rotate-180' : ''}`} aria-hidden />
                              </button>
                              <Collapse open={chapterOpen} id={`ch-${si}-${ti}`}><ul className="bg-mist px-2 py-1.5 sm:pl-12">{items.map((l) => <LessonRow key={l.id} lesson={l} access={access} onPlay={onPlay} />)}</ul></Collapse>
                            </>
                          ) : <div className="flex items-center gap-3 px-4 py-3">{head}</div>}
                        </li>
                      );
                    })}
                    {s.extra.length > 0 && (
                      <li className="bg-mist">
                        {s.topics.length > 0 && <p className="px-4 pt-3 text-[0.9375rem] font-semibold text-navy">More lectures and tests</p>}
                        <ul className="px-2 py-1.5">{s.extra.map((l) => <LessonRow key={l.id} lesson={l} access={access} onPlay={onPlay} />)}</ul>
                      </li>
                    )}
                  </ol>
                </div>
              </Collapse>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/* ---------- Class schedule: live at the time shown, then its recording ---------- */
function AccessNote({ access }: { access: Access }) {
  const { pathname } = useLocation();
  if (access.enrolled) return <p className="flex items-center gap-2.5 text-[0.9375rem] font-medium text-[#166534]"><CircleCheck className="size-[18px] shrink-0" aria-hidden />You are enrolled. Join live classes, watch recordings and take tests here.</p>;
  return (
    <p className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.9375rem] text-muted">
      <Lock className="size-4 shrink-0" aria-hidden />
      {access.loggedIn ? 'Classes are for enrolled students. Free demo classes and tests are open to you.' : <>Free demo classes are open to everyone. <Link to="/login" state={{ from: pathname }} className="link font-semibold">Log in</Link> to take tests or join your classes.</>}
    </p>
  );
}

function DayRow({ lesson: l, n, access, now, onPlay }: { lesson: Lesson; n: number; access: Access; now: number; onPlay: (l: Lesson) => void }) {
  if (l.kind === 'test') return <TestRow lesson={l} now={now} onPlay={onPlay} />;
  const state = liveState(l, now);
  const action = state === 'open'
    ? ((access.enrolled || l.isFree) && l.hasVideo
      ? <button type="button" className="btn btn-sm shrink-0 !rounded-lg bg-[#dc2626] text-white hover:bg-[#b91c1c]" onClick={() => onPlay(l)}><Radio className="size-4" aria-hidden />Join live</button>
      : <span className="shrink-0 rounded-full bg-[#fee2e2] px-2.5 py-1 text-xs font-bold text-[#b91c1c]">Live now</span>)
    : state === 'later'
      ? <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-navy">Upcoming</span>
      : l.hasRecording
        ? <button type="button" className="btn btn-sm shrink-0 !rounded-lg btn-primary" onClick={() => onPlay(l)}>{access.enrolled || l.isFree ? <PlayCircle className="size-4" aria-hidden /> : <Lock className="size-4" aria-hidden />}Watch recording</button>
        : <span className="shrink-0 text-[0.9375rem] text-muted">Recording soon</span>;
  return (
    <li className={`flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border p-3.5 sm:flex-nowrap sm:p-4 ${state === 'open' ? 'border-[#fca5a5] bg-[#fff5f5]' : 'border-line bg-white'}`}>
      <span className={`grid size-11 shrink-0 place-items-center rounded-xl ${state === 'ended' && l.hasRecording ? 'bg-[#e0e7ff] text-royal' : state === 'open' ? 'bg-[#fee2e2] text-[#b91c1c]' : 'bg-(--wash) text-(--accent)'}`}>{state === 'ended' ? <PlayCircle className="size-5" aria-hidden /> : <Radio className="size-5" aria-hidden />}</span>
      <span className="min-w-0 flex-1 basis-48">
        <span className="block font-semibold text-navy">{l.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9375rem] text-muted">
          <span className="rounded-md bg-[#fef3c7] px-1.5 text-sm font-semibold text-[#92400e]">Class {n}</span>
          {l.isFree && <Badge tone="green">FREE DEMO</Badge>}
          {l.myProgress?.attended && <span className="flex items-center gap-1 text-sm font-semibold text-[#166534]"><CircleCheck className="size-4" aria-hidden />Attended</span>}
          <span>{fmt(l.startsAt!, { hour: 'numeric', minute: '2-digit' }).toLowerCase()}</span>
          <span>{minutes(l.durationMinutes)}</span>
          {l.teacher && <span>{l.teacher}</span>}
        </span>
      </span>
      {action}
    </li>
  );
}

function TestRow({ lesson: l, now, onPlay }: { lesson: Lesson; now: number; onPlay: (l: Lesson) => void }) {
  const opens = new Date(l.startsAt!).getTime();
  const action = l.myAttempt?.submitted
    ? <button type="button" className="btn btn-sm btn-outline shrink-0 !rounded-lg" onClick={() => onPlay(l)}>View result</button>
    : now < opens
      ? <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-navy">Opens {fmt(l.startsAt!, { hour: 'numeric', minute: '2-digit' }).toLowerCase()}</span>
      : <button type="button" className="btn btn-sm shrink-0 !rounded-lg bg-[#16a34a] text-white hover:bg-[#15803d]" onClick={() => onPlay(l)}><ClipboardList className="size-4" aria-hidden />{l.myAttempt ? 'Continue test' : 'Start test'}</button>;
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-2xl border border-[#bbf7d0] bg-[#f6fef9] p-3.5 sm:flex-nowrap sm:p-4">
      <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#dcfce7] text-[#166534]"><ClipboardList className="size-5" aria-hidden /></span>
      <span className="min-w-0 flex-1 basis-48">
        <span className="block font-semibold text-navy">{l.title}</span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.9375rem] text-muted">
          <span className="rounded-md bg-[#dcfce7] px-1.5 text-sm font-semibold text-[#166534]">Test</span>
          <span>{fmt(l.startsAt!, { hour: 'numeric', minute: '2-digit' }).toLowerCase()}</span>
          <span>{testNote(l)}</span>
          <span>+{l.marksCorrect}{l.marksWrong ? ` / −${l.marksWrong}` : ''}</span>
        </span>
      </span>
      {action}
    </li>
  );
}

const dayKey = (d: string) => new Intl.DateTimeFormat('en-CA', { timeZone: IST }).format(new Date(d));

/** Every date with a live class becomes Day 1, Day 2, Day 3…; a class becomes its recording once it is over. */
export function ClassSchedule({ lessons, access, onPlay }: { lessons: Lesson[]; access: Access; onPlay: (l: Lesson) => void }) {
  const now = Date.now();
  const live = lessons.filter((l) => l.kind !== 'recorded' && l.startsAt).sort((a, b) => a.startsAt!.localeCompare(b.startsAt!));
  const days = useMemo(() => {
    const map = new Map<string, Lesson[]>();
    for (const l of live) map.set(dayKey(l.startsAt!), [...(map.get(dayKey(l.startsAt!)) ?? []), l]);
    let n = 0;
    return [...map.entries()].map(([key, list]) => ({ key, list, numbers: list.map((l) => (l.kind === 'live' ? ++n : 0)) }));
  }, [lessons]);
  const today = dayKey(new Date(now).toISOString());
  const start = Math.max(0, days.findIndex((d) => d.list.some((l) => liveState(l, now) !== 'ended')));
  const [picked, setPicked] = useState<number | null>(null);
  const at = Math.min(picked ?? (days.findIndex((d) => d.list.some((l) => liveState(l, now) !== 'ended')) < 0 ? days.length - 1 : start), days.length - 1);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = strip.current?.children[at] as HTMLElement | undefined;
    if (el && strip.current) strip.current.scrollTo({ left: el.offsetLeft - strip.current.clientWidth / 2 + el.clientWidth / 2, behavior: picked === null ? 'instant' : 'smooth' });
  }, [at]);

  const count2 = (list: Lesson[]) => { const t = list.filter((l) => l.kind === 'test').length, c = list.length - t; return [c && `${c} ${c === 1 ? 'class' : 'classes'}`, t && `${t} ${t === 1 ? 'test' : 'tests'}`].filter(Boolean).join(' + '); };
  if (!days.length) return <div className="space-y-6"><AccessNote access={access} /><p className="rounded-2xl bg-mist p-5 text-muted">The day-wise plan appears here once live classes and tests are scheduled.</p></div>;
  const day = days[at];
  const move = (by: number) => setPicked(Math.min(days.length - 1, Math.max(0, at + by)));
  return (
    <div className="space-y-5">
      <AccessNote access={access} />
      <div className="flex items-center gap-2">
        <button type="button" aria-label="Previous day" disabled={at === 0} onClick={() => move(-1)} className="hidden size-9 shrink-0 place-items-center rounded-full border border-line text-navy hover:bg-mist disabled:opacity-30 sm:grid"><ChevronLeft className="size-5" aria-hidden /></button>
        <div ref={strip} role="tablist" aria-label="Days" className="flex flex-1 gap-2 overflow-x-auto py-1 [scrollbar-width:thin]">
          {days.map((d, i) => {
            const on = i === at;
            const done = d.list.every((l) => liveState(l, now) === 'ended');
            return (
              <button key={d.key} type="button" role="tab" aria-selected={on} onClick={() => setPicked(i)}
                className={`relative grid w-[4.5rem] shrink-0 rounded-xl border py-2 text-center leading-tight transition-colors ${on ? 'border-navy bg-navy text-white' : done ? 'border-line bg-mist text-muted hover:border-navy/40' : 'border-line bg-white text-navy hover:border-navy/40'}`}>
                <span className="text-xs font-medium">Day</span>
                <span className="text-xl font-bold">{i + 1}</span>
                <span className={`text-xs ${on ? 'text-slate-200' : 'text-muted'}`}>{fmt(d.list[0].startsAt!, { day: 'numeric', month: 'short' })}</span>
                {d.key === today && <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-[#dc2626]" aria-label="Today" />}
              </button>
            );
          })}
        </div>
        <button type="button" aria-label="Next day" disabled={at === days.length - 1} onClick={() => move(1)} className="hidden size-9 shrink-0 place-items-center rounded-full border border-line text-navy hover:bg-mist disabled:opacity-30 sm:grid"><ChevronRight className="size-5" aria-hidden /></button>
      </div>
      <div role="tabpanel" aria-label={`Day ${at + 1}`}>
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="!text-lg">Day {at + 1} <span className="font-normal text-muted">· {fmt(day.list[0].startsAt!, { weekday: 'long', day: 'numeric', month: 'long' })}{day.key === today ? ' (today)' : ''}</span></h3>
          <span className="rounded-full bg-mist px-3 py-0.5 text-sm font-medium text-navy">{count2(day.list)}</span>
        </div>
        <ul className="space-y-3">{day.list.map((l, i) => <DayRow key={l.id} lesson={l} n={day.numbers[i]} access={access} now={now} onPlay={onPlay} />)}</ul>
      </div>
      {live.some((l) => l.isDemo) && <DemoTag>Demo timetable</DemoTag>}
    </div>
  );
}
