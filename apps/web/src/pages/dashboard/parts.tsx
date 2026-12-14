import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import {
  Award, BookOpen, CalendarCheck, CheckCircle2, ClipboardCheck, ClipboardList, Crown, Flag, Flame, GraduationCap, Medal as MedalIcon,
  PlayCircle, Radio, Rocket, Star, Target, TrendingUp, Zap, type LucideIcon,
} from 'lucide-react';
import type { DashScheduleItem } from '@udvexa/shared';
import { coursePath } from '@/utils/format';

/* ---------- Formatting, always in India time ---------- */
const IST = { timeZone: 'Asia/Kolkata' } as const;
const f = (o: Intl.DateTimeFormatOptions) => (d: string | Date) => new Intl.DateTimeFormat('en-IN', { ...IST, ...o }).format(new Date(d));
export const shortDate = f({ day: 'numeric', month: 'short' });
export const longDate = f({ weekday: 'long', day: 'numeric', month: 'long' });
export const dayName = f({ weekday: 'short' });
export const timeOf = (d: string) => f({ hour: 'numeric', minute: '2-digit' })(d).toLowerCase();
export const dayKey = (d: string | Date) => new Intl.DateTimeFormat('en-CA', IST).format(new Date(d));
export const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
export const initials = (name: string) => name.split(/\s+/).map((w) => w[0]).slice(0, 2).join('').toUpperCase();
export const greeting = () => { const h = Number(f({ hour: 'numeric', hour12: false })(new Date())); return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'; };

export const BADGE_ICONS: Record<string, LucideIcon> = {
  'first-lecture': PlayCircle, marathon: BookOpen, scholar: Rocket, course: GraduationCap, 'first-test': ClipboardCheck, regular: ClipboardList,
  sharp: Target, podium: MedalIcon, perfect: Star, topper: Crown, streak: Flame, streak30: Zap, present: CalendarCheck, rising: TrendingUp, goal: Flag,
};
export const badgeIcon = (id: string) => BADGE_ICONS[id] ?? Award;

/* ---------- Surfaces ---------- */
export function Card({ title, note, action, children, className = '', pad = true }: { title?: ReactNode; note?: ReactNode; action?: ReactNode; children: ReactNode; className?: string; pad?: boolean }) {
  return (
    <section className={`min-w-0 rounded-2xl border border-[#e4e8f0] bg-white ${pad ? 'p-5 sm:p-6' : ''} ${className}`}>
      {(title || action) && (
        <div className={`mb-4 flex flex-wrap items-start justify-between gap-3 ${pad ? '' : 'px-5 pt-5 sm:px-6 sm:pt-6'}`}>
          <div>{title && <h2 className="!text-lg !font-semibold">{title}</h2>}{note && <p className="mt-0.5 text-[0.9375rem] text-muted">{note}</p>}</div>
          {action}
        </div>
      )}
      {children}
    </section>
  );
}

export function Empty({ icon: Icon, title, children, action }: { icon: LucideIcon; title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-xl border border-dashed border-[#d5dbe6] p-6 text-center">
      <span className="mx-auto grid size-11 place-items-center rounded-full bg-[#eef2fb] text-royal"><Icon className="size-5" aria-hidden /></span>
      <p className="mt-3 font-semibold text-navy">{title}</p>
      <p className="mx-auto mt-1 max-w-sm text-[0.9375rem] text-muted">{children}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/** A circular meter. */
export function Ring({ value, size = 76, stroke = 7, color = '#244fc5', track = '#e8eefc', children, label }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode; label: string }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(100, value));
  return (
    <div className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }} role="meter" aria-valuenow={Math.round(v)} aria-valuemin={0} aria-valuemax={100} aria-label={label}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={track} strokeWidth={stroke} />
        {v > 0 && <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={`${(v / 100) * c} ${c}`} />}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  );
}

export function Bar({ value, color = '#244fc5', track = '#e8eefc', className = 'h-2' }: { value: number; color?: string; track?: string; className?: string }) {
  return <div className={`overflow-hidden rounded-full ${className}`} style={{ background: track }}><div className="h-full rounded-full" style={{ width: `${Math.max(0, Math.min(100, value))}%`, background: color }} /></div>;
}

/* ---------- Study heatmap: 12 weeks, Monday to Sunday ---------- */
const HEAT = ['#eef1f6', '#c9d6f5', '#93aae9', '#5677d9', '#244fc5'];
const heatStep = (n: number) => (n === 0 ? 0 : n === 1 ? 1 : n === 2 ? 2 : n <= 4 ? 3 : 4);
export function Heatmap({ days }: { days: { date: string; count: number }[] }) {
  const weeks = Array.from({ length: days.length / 7 }, (_, w) => days.slice(w * 7, w * 7 + 7));
  const today = dayKey(new Date());
  return (
    <div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        <div className="grid shrink-0 grid-rows-7 gap-[3px] pt-5 text-[11px] leading-[14px] text-muted" aria-hidden>{['Mon', '', 'Wed', '', 'Fri', '', 'Sun'].map((d, i) => <span key={i}>{d}</span>)}</div>
        <div className="flex gap-[3px]" role="grid" aria-label="Days you studied in the last 12 weeks">
          {weeks.map((w, i) => {
            const month = new Date(`${w[0].date}T12:00:00+05:30`);
            const showMonth = (i === 0 && month.getDate() <= 21) || (i > 0 && month.getDate() <= 7);
            return (
              <div key={w[0].date} className="flex flex-col gap-[3px]" role="row">
                <span className="h-[17px] text-[11px] whitespace-nowrap text-muted" aria-hidden>{showMonth ? shortDate(month).split(' ')[1] : ''}</span>
                {w.map((d) => {
                  const future = d.date > today;
                  const label = `${shortDate(`${d.date}T12:00:00+05:30`)}: ${future ? 'still to come' : d.count ? plural(d.count, 'activity', 'activities') : 'no activity'}`;
                  return <span key={d.date} role="gridcell" title={label} aria-label={label} className={`size-[14px] rounded-[3px] ${d.date === today ? 'ring-1 ring-navy ring-offset-1' : ''}`} style={{ background: future ? 'transparent' : HEAT[heatStep(d.count)], border: future ? '1px dashed #e4e8f0' : undefined }} />;
                })}
              </div>
            );
          })}
        </div>
      </div>
      <div className="mt-2 flex items-center justify-end gap-1.5 text-xs text-muted" aria-hidden>Less{HEAT.map((c) => <span key={c} className="size-3 rounded-[3px]" style={{ background: c }} />)}More</div>
    </div>
  );
}

/* ---------- A class or test in the timetable ---------- */
export function ScheduleRow({ item: s, compact }: { item: DashScheduleItem; compact?: boolean }) {
  const to = `${coursePath(s.course)}#classes`;
  const isTest = s.kind === 'test';
  const status = isTest
    ? s.score !== null ? { text: `Scored ${s.score}/${s.total}`, tone: 'text-[#166534]' } : s.state === 'open' ? { text: 'Open now', tone: 'text-[#166534]' } : { text: 'Upcoming', tone: 'text-muted' }
    : s.state === 'live' ? { text: 'Live now', tone: 'text-[#b91c1c]' } : s.state === 'ended' ? (s.attended ? { text: 'Attended', tone: 'text-[#166534]' } : { text: 'Missed', tone: 'text-[#b45309]' }) : { text: 'Upcoming', tone: 'text-muted' };
  const action = isTest
    ? s.score !== null ? 'View result' : s.state === 'open' ? 'Start test' : null
    : s.state === 'live' ? 'Join now' : s.state === 'ended' && s.hasRecording ? 'Watch recording' : null;
  return (
    <li className="flex items-center gap-3.5 py-3 sm:gap-4">
      <div className="w-16 shrink-0 text-right"><p className="font-semibold text-navy tabular-nums">{timeOf(s.startsAt)}</p><p className="text-xs text-muted">{s.durationMinutes} min</p></div>
      <span className={`h-10 w-1 shrink-0 rounded-full ${isTest ? 'bg-[#16a34a]' : s.state === 'live' ? 'bg-[#dc2626]' : 'bg-royal'}`} aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-navy">{s.title}</p>
        <p className="truncate text-sm text-muted">
          <span className="inline-flex items-center gap-1">{isTest ? <ClipboardList className="size-3.5" aria-hidden /> : <Radio className="size-3.5" aria-hidden />}{isTest ? 'Test' : 'Live class'}</span>
          {!compact && <> · {s.course.title}</>}{s.teacher && <> · {s.teacher}</>}{s.isFree && <> · Free demo</>}
        </p>
      </div>
      {!compact && <div className="hidden shrink-0 text-right sm:block"><p className={`flex items-center justify-end gap-1 text-sm font-semibold ${status.tone}`}>{status.text === 'Attended' && <CheckCircle2 className="size-4" aria-hidden />}{status.text}</p></div>}
      {action && <Link to={to} className={`btn btn-sm shrink-0 !rounded-lg ${s.state === 'live' ? 'bg-[#dc2626] text-white hover:bg-[#b91c1c]' : action === 'Start test' ? 'bg-[#16a34a] text-white hover:bg-[#15803d]' : 'btn-outline'}`}>{action}</Link>}
    </li>
  );
}
