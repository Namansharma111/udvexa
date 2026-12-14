import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowRight, CalendarDays, CheckCircle2, ChevronDown, CircleDashed, ClipboardList, Clock, Flame, GraduationCap, Info, Minus, PlayCircle, Plus,
  Radio, Sparkles, Target, TrendingDown, TrendingUp, Trophy, XCircle,
} from 'lucide-react';
import type { DashLeader, DashTest, StudentDashboard } from '@udvexa/shared';
import { http, messageOf } from '@/api/client';
import { ChartCard, DataTable, Legend, PercentBars, SERIES, StackedColumns, TrendChart } from '@/components/dashboard/Charts';
import { LEVEL_ORDER, LevelEmblem, Medal, TIER_LABEL, TrophyArt } from '@/components/dashboard/Art';
import { coursePath } from '@/utils/format';
import { Bar, badgeIcon, Card, dayKey, Empty, greeting, Heatmap, longDate, plural, Ring, ScheduleRow, shortDate } from './parts';

type D = { d: StudentDashboard };
const INK = '#0f1b3d';
const LEVEL_XP = [0, 200, 600, 1500, 3000];

/* =====================================================================
 * Overview
 * ===================================================================== */
function RankPanel({ d }: D) {
  const { rank, level } = d;
  const toNext = level.to ? Math.round(((level.xp - level.from) / (level.to - level.from)) * 100) : 100;
  return (
    <section className="relative min-w-0 overflow-hidden rounded-2xl p-6 text-white sm:p-7" style={{ background: `radial-gradient(120% 140% at 0% 0%, #1d3a8a 0%, ${INK} 55%)` }}>
      <div className="pointer-events-none absolute -top-24 -right-16 size-72 rounded-full bg-[#e2b24c]/10 blur-3xl" aria-hidden />
      <div className="relative flex items-center gap-5">
        <TrophyArt size={80} tier={rank.overall && rank.overall.rank <= 3 ? (['gold', 'silver', 'bronze'] as const)[rank.overall.rank - 1] : 'gold'} className="shrink-0 drop-shadow-[0_8px_16px_rgba(0,0,0,0.35)]" />
        <div className="min-w-0">
          <p className="text-sm text-slate-300">Overall rank</p>
          {rank.overall ? <p className="text-[3.25rem] leading-none font-bold tracking-tight whitespace-nowrap">#{rank.overall.rank}<span className="ml-2 text-lg font-medium tracking-normal text-slate-300">of {rank.overall.of}</span></p>
            : <p className="mt-1 text-xl font-semibold">Unranked</p>}
          <p className="mt-1.5 text-sm text-slate-300">{rank.overall ? `Top ${rank.topPercent}% of students · ${rank.points} test points` : 'Submit a test to join the rankings.'}</p>
        </div>
      </div>
      <Link to="/dashboard/achievements" className="relative mt-5 flex items-center gap-3 rounded-xl py-1 pr-1 hover:bg-white/[0.04]">
        <LevelEmblem level={level.name} size={64} />
        <div className="min-w-0 flex-1">
          <p className="flex justify-between gap-2 text-sm"><span className="font-semibold">{level.name} level</span><span className="text-slate-300">{level.xp} XP</span></p>
          <Bar value={toNext} color="#e2b24c" track="rgb(255 255 255 / 0.14)" className="mt-1.5 h-1.5" />
          <p className="mt-1 text-xs text-slate-300">{level.next ? `${level.to! - level.xp} XP to ${level.next}` : 'Highest level reached'}</p>
        </div>
      </Link>
      <dl className="relative mt-6 grid grid-cols-3 divide-x divide-white/10 rounded-xl bg-white/[0.06] py-3 text-center ring-1 ring-white/10">
        <div><dt className="text-xs text-slate-300">Class rank</dt><dd className="text-lg font-semibold">{d.rank.class ? `#${d.rank.class.rank} of ${d.rank.class.of}` : '–'}</dd></div>
        <div><dt className="text-xs text-slate-300">Avg percentile</dt><dd className="text-lg font-semibold">{d.tests.percentile ?? '–'}</dd></div>
        <div><dt className="text-xs text-slate-300">Trophies</dt><dd className="text-lg font-semibold">{d.trophies.gold + d.trophies.silver + d.trophies.bronze}</dd></div>
      </dl>
    </section>
  );
}

function Kpis({ d }: D) {
  const items = [
    { label: 'Test average', value: d.tests.average === null ? '–' : `${d.tests.average}%`, sub: d.tests.taken ? `${plural(d.tests.taken, 'test')} · best ${d.tests.best}%` : 'No tests yet', bar: d.tests.average ?? 0 },
    { label: 'Lectures done', value: `${d.lectures.completed}/${d.lectures.total}`, sub: `${d.lectures.remaining} remaining`, bar: d.lectures.total ? (d.lectures.completed / d.lectures.total) * 100 : 0 },
    { label: 'Attendance', value: d.attendance.percent === null ? '–' : `${d.attendance.percent}%`, sub: d.attendance.held ? `${d.attendance.attended} of ${d.attendance.held} live classes` : 'No classes held yet', bar: d.attendance.percent ?? 0, color: '#16a34a' },
    { label: 'Course progress', value: d.courses.percent === null ? '–' : `${d.courses.percent}%`, sub: plural(d.courses.total, 'course'), bar: d.courses.percent ?? 0 },
  ];
  return (
    <section className="grid grid-cols-2 overflow-hidden rounded-2xl border border-[#e4e8f0] bg-white lg:grid-cols-4">
      {items.map((k, i) => (
        <div key={k.label} className={`p-5 ${i % 2 ? 'border-l' : ''} ${i > 1 ? 'border-t lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''} border-[#e4e8f0]`}>
          <p className="text-sm text-muted">{k.label}</p>
          <p className="mt-1 text-[1.75rem] leading-tight font-bold text-navy">{k.value}</p>
          <Bar value={k.bar} color={k.color} className="mt-2.5 h-1.5" />
          <p className="mt-2 text-sm text-muted">{k.sub}</p>
        </div>
      ))}
    </section>
  );
}

function Compare({ t }: { t: DashTest }) {
  const rows = [{ label: 'You', v: t.score, you: true }, { label: 'Average', v: t.average }, { label: 'Topper', v: t.topper }];
  return (
    <ul className="space-y-2.5">
      {rows.map((r) => (
        <li key={r.label} className="grid grid-cols-[4.5rem_1fr_3.5rem] items-center gap-3 text-[0.9375rem]">
          <span className={r.you ? 'font-semibold text-navy' : 'text-muted'}>{r.label}</span>
          <Bar value={(Math.max(0, r.v) / t.total) * 100} color={r.you ? SERIES.blue : '#94a3b8'} track="#f1f4f9" className="h-2.5" />
          <span className="text-right font-semibold text-navy tabular-nums">{r.v}<span className="font-normal text-muted">/{t.total}</span></span>
        </li>
      ))}
    </ul>
  );
}

export function Overview({ d }: D) {
  const today = dayKey(new Date());
  const todays = d.schedule.filter((s) => dayKey(s.startsAt) === today);
  const next = d.schedule.find((s) => (s.state === 'upcoming' || s.state === 'live') && dayKey(s.startsAt) !== today);
  const latest = d.tests.recent[0];
  const earned = d.badges.filter((b) => b.earned);
  const close = d.badges.filter((b) => !b.earned).sort((a, b) => b.value / b.target - a.value / a.target)[0];
  const first = d.profile.name.split(' ')[0];
  const classes = todays.filter((s) => s.kind === 'live').length, tests = todays.filter((s) => s.kind === 'test').length;
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-muted">{longDate(new Date())}</p>
          <h1 className="mt-1 !text-[2rem] sm:!text-[2.25rem]">{greeting()}, {first}</h1>
          <p className="mt-1 text-muted">{classes + tests ? `You have ${[classes && plural(classes, 'live class', 'live classes'), tests && plural(tests, 'test')].filter(Boolean).join(' and ')} today.` : 'Nothing scheduled today. A good day to revise.'}{d.activity.streak > 1 && ` You are on a ${d.activity.streak}-day streak.`}</p>
        </div>
        <Link to="/dashboard/progress" className="flex items-center gap-3 rounded-2xl border border-[#e4e8f0] bg-white py-2.5 pr-4 pl-2.5 hover:border-royal/40">
          <Ring value={(d.goal.done / d.goal.target) * 100} size={44} stroke={5} label="Weekly goal"><span className="text-xs font-bold text-navy">{d.goal.done}</span></Ring>
          <span><span className="block text-sm font-semibold text-navy">Weekly goal</span><span className="text-sm text-muted">{d.goal.done >= d.goal.target ? 'Done. Well played.' : `${d.goal.done} of ${d.goal.target} this week`}</span></span>
        </Link>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <RankPanel d={d} />
        <Card title="Today" action={<Link to="/dashboard/schedule" className="link text-sm">Full schedule</Link>}>
          {todays.length ? <ul className="-my-3 divide-y divide-[#eef1f6]">{todays.map((s) => <ScheduleRow key={s.id} item={s} compact />)}</ul>
            : <Empty icon={CalendarDays} title="No classes or tests today">{next ? `Next: ${next.title}, ${shortDate(next.startsAt)}.` : 'New classes appear here once they are scheduled.'}</Empty>}
        </Card>
      </div>

      <Kpis d={d} />

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Pick up where you left off">
          <div className="space-y-3">
            {d.lectures.continue && (
              <Link to={`${coursePath(d.lectures.continue.course)}#syllabus`} className="flex items-center gap-4 rounded-xl bg-[#f4f6fa] p-3.5 hover:bg-tint">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-royal text-white"><PlayCircle className="size-6" aria-hidden /></span>
                <span className="min-w-0 flex-1"><span className="block text-xs text-muted">Continue lecture</span><span className="block truncate font-semibold text-navy">{d.lectures.continue.title}</span><span className="block truncate text-sm text-muted">{d.lectures.continue.course.title}</span></span>
                <ArrowRight className="size-5 text-muted" aria-hidden />
              </Link>
            )}
            {d.tests.pending.slice(0, 3).map((t) => (
              <Link key={t.id} to={`${coursePath(t.course)}#classes`} className="flex items-center gap-4 rounded-xl border border-[#e4e8f0] p-3.5 hover:border-[#16a34a]/50">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#dcfce7] text-[#166534]"><ClipboardList className="size-5" aria-hidden /></span>
                <span className="min-w-0 flex-1"><span className="block text-xs text-muted">Test waiting for you</span><span className="block truncate font-semibold text-navy">{t.title}</span><span className="text-sm text-muted">{t.questions} questions · {t.durationMinutes} min</span></span>
                <span className="btn btn-sm shrink-0 !rounded-lg bg-[#16a34a] text-white">Start</span>
              </Link>
            ))}
            {!d.lectures.continue && !d.tests.pending.length && <Empty icon={Sparkles} title="You are all caught up">No unfinished lectures or untaken tests. Open a course to start something new.</Empty>}
          </div>
        </Card>
        <Card title="Latest test" action={latest && <Link to="/dashboard/tests" className="link text-sm">Full analysis</Link>}>
          {latest ? (
            <>
              <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
                <div><p className="font-semibold text-navy">{latest.title}</p><p className="text-sm text-muted">{[latest.subject, shortDate(latest.date)].filter(Boolean).join(' · ')}</p></div>
                <div className="flex gap-2"><Pill>Rank {latest.rank} of {latest.of}</Pill><Pill>{latest.percentile} percentile</Pill></div>
              </div>
              <Compare t={latest} />
            </>
          ) : <Empty icon={ClipboardList} title="No tests yet">Tests appear in the day-wise plan of your course. Your analysis shows here.</Empty>}
        </Card>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.35fr_1fr]">
        <Card title="Study activity" note={`${plural(d.activity.streak, 'day')} in a row now · best ${plural(d.activity.best, 'day')}`} action={<Flame className={`size-6 ${d.activity.activeToday ? 'text-[#f97316]' : 'text-slate-300'}`} aria-label={d.activity.activeToday ? 'Studied today' : 'Not studied today yet'} />}>
          <Heatmap days={d.activity.days} />
        </Card>
        <Card title="Achievements" note={`${earned.length} of ${d.badges.length} badges earned`} action={<Link to="/dashboard/achievements" className="link text-sm">See all</Link>}>
          {earned.length ? (
            <ul className="mb-4 flex gap-3">
              {earned.slice(-3).reverse().map((b) => <li key={b.id} className="w-1/3 text-center"><Medal tier={b.tier} icon={badgeIcon(b.id)} size={64} /><p className="mt-1 text-sm leading-tight font-semibold text-navy">{b.title}</p></li>)}
            </ul>
          ) : <p className="mb-4 text-muted">Your first badge is one lecture or one test away.</p>}
          {close && (
            <div className="flex items-center gap-3 rounded-xl bg-[#f4f6fa] p-3">
              <Medal tier={close.tier} icon={badgeIcon(close.id)} locked size={40} />
              <div className="min-w-0 flex-1"><p className="text-sm"><span className="text-muted">Next up: </span><strong className="text-navy">{close.title}</strong></p><p className="truncate text-xs text-muted">{close.description}</p>{close.target > 1 && <Bar value={(close.value / close.target) * 100} color="#e2b24c" className="mt-1.5 h-1.5" />}</div>
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
const Pill = ({ children }: { children: React.ReactNode }) => <span className="rounded-full bg-[#f1f4f9] px-2.5 py-1 text-sm font-semibold whitespace-nowrap text-navy">{children}</span>;

/* =====================================================================
 * Schedule
 * ===================================================================== */
export function Schedule({ d }: D) {
  const [kind, setKind] = useState<'all' | 'live' | 'test'>('all');
  const [past, setPast] = useState(false);
  const today = dayKey(new Date());
  const tomorrow = dayKey(new Date(Date.now() + 86_400_000));
  const items = d.schedule.filter((s) => (kind === 'all' || s.kind === kind) && (past || dayKey(s.startsAt) >= today));
  const groups = [...new Map(items.map((s) => [dayKey(s.startsAt), [] as typeof items])).entries()];
  for (const s of items) groups.find(([k]) => k === dayKey(s.startsAt))![1].push(s);
  const hidden = d.schedule.filter((s) => dayKey(s.startsAt) < today && (kind === 'all' || s.kind === kind)).length;
  return (
    <div className="space-y-6">
      <Heading title="Schedule" note="Live classes and tests from your courses, for the next two weeks. Times are India time." />
      <div className="flex flex-wrap items-center gap-2">
        {([['all', 'Everything'], ['live', 'Live classes'], ['test', 'Tests']] as const).map(([k, label]) => (
          <button key={k} type="button" aria-pressed={kind === k} onClick={() => setKind(k)} className={`rounded-full border px-3.5 py-1.5 text-sm font-medium ${kind === k ? 'border-navy bg-navy text-white' : 'border-[#d5dbe6] bg-white text-navy hover:border-navy/50'}`}>{label}</button>
        ))}
        {hidden > 0 && <button type="button" className="link ml-auto text-sm" onClick={() => setPast(!past)}>{past ? 'Hide the last 7 days' : `Show the last 7 days (${hidden})`}</button>}
      </div>
      {groups.length === 0 ? <Card><Empty icon={CalendarDays} title="Nothing scheduled">Your teachers add live classes and tests here. Check back soon.</Empty></Card> : (
        <Card pad={false}>
          {groups.map(([key, list], i) => (
            <div key={key} className={i ? 'border-t border-[#e4e8f0]' : ''}>
              <h2 className="flex items-baseline justify-between bg-[#f8fafc] px-5 py-2.5 !text-base !font-semibold sm:px-6">
                <span>{key === today ? 'Today' : key === tomorrow ? 'Tomorrow' : longDate(`${key}T12:00:00+05:30`)}{key === today || key === tomorrow ? <span className="ml-2 font-normal text-muted">{longDate(`${key}T12:00:00+05:30`)}</span> : null}</span>
                <span className="text-sm font-normal text-muted">{plural(list.length, 'item')}</span>
              </h2>
              <ul className="divide-y divide-[#eef1f6] px-5 sm:px-6">{list.map((s) => <ScheduleRow key={s.id} item={s} />)}</ul>
            </div>
          ))}
        </Card>
      )}
    </div>
  );
}

function Heading({ title, note, children }: { title: string; note?: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div><h1 className="!text-[2rem]">{title}</h1>{note && <p className="mt-1 max-w-[62ch] text-muted">{note}</p>}</div>
      {children}
    </div>
  );
}

/* =====================================================================
 * Tests and analysis
 * ===================================================================== */
function TestRow({ t }: { t: DashTest }) {
  const [open, setOpen] = useState(false);
  const accuracy = t.correct + t.wrong ? Math.round((t.correct / (t.correct + t.wrong)) * 100) : 0;
  const medal = t.of >= 3 && t.rank <= 3 ? (['gold', 'silver', 'bronze'] as const)[t.rank - 1] : null;
  return (
    <li>
      <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 text-left hover:bg-[#f8fafc] sm:flex-nowrap sm:px-6">
        <span className="min-w-0 flex-1 basis-52"><span className="block font-semibold text-navy">{t.title}</span><span className="text-sm text-muted">{[t.subject, t.chapter, shortDate(t.date)].filter(Boolean).join(' · ')}</span></span>
        <span className="flex items-center gap-1.5 text-sm font-semibold text-navy">{medal && <TrophyArt size={20} tier={medal} />}Rank {t.rank}/{t.of}</span>
        <span className="w-20 text-right"><strong className="text-lg text-navy tabular-nums">{t.score}</strong><span className="text-muted">/{t.total}</span></span>
        <span className={`w-16 text-right text-sm font-semibold tabular-nums ${t.percent >= 75 ? 'text-[#166534]' : t.percent >= 50 ? 'text-navy' : 'text-[#b45309]'}`}>{t.percent}%</span>
        <ChevronDown className={`size-5 shrink-0 text-muted transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
      </button>
      {open && (
        <div className="grid gap-6 border-t border-[#eef1f6] bg-[#fbfcfe] px-5 py-5 sm:px-6 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="mb-3 text-sm font-semibold text-navy">How you compare</p>
            <Compare t={t} />
            <p className="mt-4 mb-2 text-sm font-semibold text-navy">Your answers</p>
            <div className="flex h-3 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={`${t.correct} right, ${t.wrong} wrong, ${t.skipped} not answered`}>
              {[[t.correct, '#16a34a'], [t.wrong, '#dc2626'], [t.skipped, '#cbd5e1']].filter(([n]) => Number(n) > 0).map(([n, c]) => <span key={String(c)} style={{ flexGrow: Number(n), background: String(c) }} />)}
            </div>
            <Legend series={[{ name: `Right (${t.correct})`, color: '#16a34a' }, { name: `Wrong (${t.wrong})`, color: '#dc2626' }, { name: `Not answered (${t.skipped})`, color: '#cbd5e1' }]} />
          </div>
          <div className="grid grid-cols-2 gap-4 self-start">
            <Ring value={accuracy} size={88} label="Accuracy"><span><span className="block text-lg font-bold text-navy">{accuracy}%</span><span className="text-[11px] text-muted">accuracy</span></span></Ring>
            <Ring value={t.percentile} size={88} color="#e2b24c" track="#fbf1d9" label="Percentile"><span><span className="block text-lg font-bold text-navy">{t.percentile}</span><span className="text-[11px] text-muted">percentile</span></span></Ring>
            <div className="col-span-2">
              <p className="flex justify-between text-sm"><span className="font-semibold text-navy">Time used</span><span className="text-muted">{t.minutes} of {t.limit} min</span></p>
              <Bar value={(t.minutes / t.limit) * 100} color="#64748b" className="mt-1.5 h-2" />
            </div>
            {t.course && <Link to={`${coursePath(t.course)}#classes`} className="btn btn-sm btn-outline col-span-2 !rounded-lg">Review answers and explanations</Link>}
          </div>
        </div>
      )}
    </li>
  );
}

export function Tests({ d }: D) {
  const t = d.tests;
  const points = [...t.recent].reverse().map((r) => ({ value: r.percent, title: r.title, date: shortDate(r.date), detail: `${r.score}/${r.total}, rank ${r.rank} of ${r.of}` }));
  const strong = t.chapters.filter((c) => c.accuracy >= 75).reverse();
  const weak = t.chapters.filter((c) => c.accuracy < 60);
  const change = t.improvement?.change ?? 0;
  return (
    <div className="space-y-6">
      <Heading title="Tests and analysis" note="Every test you have taken, compared with everyone who took it." />
      <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#e4e8f0] bg-[#e4e8f0] sm:grid-cols-5">
        {([['Tests taken', t.taken], ['Average', t.average === null ? '–' : `${t.average}%`], ['Best', t.best === null ? '–' : `${t.best}%`], ['Avg percentile', t.percentile ?? '–'],
          ['Trend', t.improvement ? <span className={`inline-flex items-center gap-1 ${change >= 0 ? 'text-[#166534]' : 'text-[#b91c1c]'}`}>{change >= 0 ? <TrendingUp className="size-5" aria-hidden /> : <TrendingDown className="size-5" aria-hidden />}{change >= 0 ? '+' : ''}{change}</span> : '–']] as const).map(([k, v], i) => (
          <div key={k} className={`bg-white p-4 ${i === 4 ? 'col-span-2 sm:col-span-1' : ''}`}><p className="text-sm text-muted">{k}</p><p className="mt-1 text-2xl font-bold text-navy">{v}</p></div>
        ))}
      </section>

      {t.pending.length > 0 && (
        <Card title="Waiting for you" note="Open tests from your courses that you have not taken yet.">
          <ul className="grid gap-3 sm:grid-cols-2">
            {t.pending.map((p) => (
              <li key={p.id}><Link to={`${coursePath(p.course)}#classes`} className="flex items-center gap-3 rounded-xl border border-[#e4e8f0] p-3.5 hover:border-[#16a34a]/50">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#dcfce7] text-[#166534]"><ClipboardList className="size-5" aria-hidden /></span>
                <span className="min-w-0 flex-1"><span className="block truncate font-semibold text-navy">{p.title}</span><span className="text-sm text-muted">{p.questions} questions · {p.durationMinutes} min · opened {shortDate(p.startsAt)}</span></span>
                <ArrowRight className="size-4 text-muted" aria-hidden />
              </Link></li>
            ))}
          </ul>
        </Card>
      )}

      {t.taken === 0 ? <Card><Empty icon={ClipboardList} title="No tests taken yet">When you submit a test, its score, rank, percentile and answers appear here.</Empty></Card> : (
        <>
          <ChartCard title="Score trend" note="Your percentage in each test, against your average."
            table={<DataTable head={['Test', 'Date', 'Score', 'Percent', 'Rank']} rows={t.recent.map((r) => [r.title, shortDate(r.date), `${r.score}/${r.total}`, `${r.percent}%`, `${r.rank} of ${r.of}`])} />}>
            <TrendChart points={points} average={t.average} label={`Test scores over time. Average ${t.average}%.`} />
          </ChartCard>
          <Card title="All tests" note="Open a test to see how you compare." pad={false}>
            <ul className="divide-y divide-[#eef1f6] border-t border-[#eef1f6]">{t.recent.map((r) => <TestRow key={r.id} t={r} />)}</ul>
          </Card>
          <div className="grid gap-6 lg:grid-cols-2">
            <ChartCard title="Accuracy by subject" note="Right answers out of those you attempted."
              table={<DataTable head={['Subject', 'Right', 'Attempted', 'Accuracy']} rows={t.subjects.map((s) => [s.subject, s.correct, s.attempted, `${s.accuracy}%`])} />}>
              <PercentBars rows={t.subjects.map((s) => ({ label: s.subject, value: s.accuracy, detail: `${s.correct} of ${s.attempted} right` }))} />
            </ChartCard>
            <Card title="Chapters" note="From tests set on a single chapter.">
              {t.chapters.length === 0 ? <p className="text-muted">Chapter tests will show your strong chapters and the ones to revise.</p> : (
                <div className="grid gap-5 sm:grid-cols-2">
                  <ChapterList title="Strong" icon={CheckCircle2} tone="text-[#166534]" items={strong} empty="Score 75% or more in a chapter test to see it here." />
                  <ChapterList title="Revise next" icon={Target} tone="text-[#b45309]" items={weak} empty="No weak chapters right now." />
                </div>
              )}
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
function ChapterList({ title, icon: Icon, tone, items, empty }: { title: string; icon: typeof Target; tone: string; items: StudentDashboard['tests']['chapters']; empty: string }) {
  return (
    <div>
      <p className={`mb-2 flex items-center gap-1.5 text-sm font-semibold ${tone}`}><Icon className="size-4" aria-hidden />{title}</p>
      {items.length ? <ul className="space-y-2">{items.slice(0, 5).map((c) => <li key={c.subject + c.chapter} className="flex justify-between gap-3 text-[0.9375rem]"><span className="min-w-0"><span className="block truncate text-navy">{c.chapter}</span><span className="text-xs text-muted">{c.subject}</span></span><span className="font-semibold tabular-nums">{c.accuracy}%</span></li>)}</ul>
        : <p className="text-sm text-muted">{empty}</p>}
    </div>
  );
}

/* =====================================================================
 * Progress
 * ===================================================================== */
function Goal({ d }: D) {
  const client = useQueryClient();
  const [target, setTarget] = useState(d.goal.target);
  const save = useMutation({ mutationFn: (goal: number) => http.put('/my/goal', { goal }), onSuccess: () => client.invalidateQueries({ queryKey: ['me', 'dashboard'] }) });
  const done = d.goal.done >= d.goal.target;
  return (
    <Card title="Weekly goal" note="Lectures finished, live classes attended and tests taken, Monday to Sunday.">
      <div className="flex flex-wrap items-center gap-6">
        <Ring value={(d.goal.done / d.goal.target) * 100} size={112} stroke={10} color={done ? '#16a34a' : '#244fc5'} label="This week's goal">
          <span><span className="block text-2xl font-bold text-navy">{d.goal.done}<span className="text-base font-medium text-muted">/{d.goal.target}</span></span><span className="text-xs text-muted">this week</span></span>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="font-semibold text-navy">{done ? 'Goal met this week. Keep the rhythm going.' : `${d.goal.target - d.goal.done} more to reach your goal.`}</p>
          <div className="mt-3 flex items-center gap-2">
            <span className="text-sm text-muted">Goal</span>
            <button type="button" aria-label="Lower the goal" className="grid size-8 place-items-center rounded-lg border border-[#d5dbe6]" onClick={() => setTarget(Math.max(1, target - 1))}><Minus className="size-4" aria-hidden /></button>
            <span className="w-8 text-center text-lg font-bold text-navy tabular-nums" aria-live="polite">{target}</span>
            <button type="button" aria-label="Raise the goal" className="grid size-8 place-items-center rounded-lg border border-[#d5dbe6]" onClick={() => setTarget(Math.min(50, target + 1))}><Plus className="size-4" aria-hidden /></button>
            {target !== d.goal.target && <button type="button" className="btn btn-sm btn-primary !rounded-lg" disabled={save.isPending} onClick={() => save.mutate(target)}>{save.isPending ? 'Saving' : 'Save'}</button>}
          </div>
          {save.isError && <p className="mt-1 text-sm text-danger">{messageOf(save.error)}</p>}
        </div>
      </div>
    </Card>
  );
}

export function Progress({ d }: D) {
  const l = d.lectures, a = d.attendance;
  const series = [{ name: 'Lectures and classes', color: SERIES.blue }, { name: 'Tests', color: SERIES.amber }];
  const weeks = d.activity.weeks.map((w) => ({ label: shortDate(w.start), title: `Week of ${shortDate(w.start)}`, values: [w.lectures + w.classes, w.tests] }));
  const parts = [{ name: 'Completed', n: l.completed, color: SERIES.blue }, { name: 'Started', n: l.played - l.completed, color: '#9db1ec' }, { name: 'Not started', n: l.total - l.played, color: '#e8eefc' }];
  return (
    <div className="space-y-6">
      <Heading title="Progress" note="Your courses, lectures, attendance and weekly rhythm." />
      <div className="grid gap-6 lg:grid-cols-2">
        <Goal d={d} />
        <Card title="Lectures" note="Recorded lectures and class recordings in your courses.">
          <dl className="grid grid-cols-4 gap-3">{([['Total', l.total], ['Played', l.played], ['Completed', l.completed], ['Remaining', l.remaining]] as const).map(([k, v]) => <div key={k}><dt className="text-sm text-muted">{k}</dt><dd className="text-2xl font-bold text-navy">{v}</dd></div>)}</dl>
          {l.total > 0 && <><div className="mt-4 flex h-2.5 gap-0.5 overflow-hidden rounded-full" role="img" aria-label={parts.map((p) => `${p.n} ${p.name.toLowerCase()}`).join(', ')}>{parts.filter((p) => p.n > 0).map((p) => <span key={p.name} style={{ flexGrow: p.n, background: p.color }} />)}</div><div className="mt-2"><Legend series={parts.map((p) => ({ name: `${p.name} (${p.n})`, color: p.color }))} /></div></>}
          <p className="mt-4 flex gap-2 text-sm text-muted"><Info className="mt-0.5 size-4 shrink-0" aria-hidden />A lecture counts as completed when you mark it done in the player, or watch a video file to the end.</p>
        </Card>
      </div>

      <Card title="Courses" note="Lectures finished, live classes attended and tests taken, out of everything so far.">
        {d.courses.total === 0 ? <Empty icon={GraduationCap} title="No courses yet">When you join a course, our team adds it to your account.</Empty> : (
          <ul className="divide-y divide-[#eef1f6]">
            {d.courses.list.map((c) => (
              <li key={c.course.id} className="grid gap-3 py-4 first:pt-0 last:pb-0 sm:grid-cols-[1fr_14rem_auto] sm:items-center">
                <div className="min-w-0"><p className="text-sm text-muted">{c.course.category?.name}</p><p className="font-semibold text-navy">{c.course.title}</p><p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted"><Radio className="size-3.5 text-[#dc2626]" aria-hidden />{c.nextLive ? `Next live class ${shortDate(c.nextLive)}` : 'No live class scheduled'}</p></div>
                <div><p className="mb-1 flex justify-between text-sm"><span className="text-muted">{c.done} of {c.total} done</span><strong className="text-navy">{c.percent}%</strong></p><Bar value={c.percent} /></div>
                <Link to={`${coursePath(c.course)}#classes`} className="btn btn-sm btn-outline !rounded-lg">Open</Link>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <div className="grid gap-6 lg:grid-cols-[1fr_1.3fr]">
        <Card title="Attendance" note="Live classes held since you joined.">
          <div className="flex items-center gap-5">
            <Ring value={a.percent ?? 0} size={96} stroke={9} color="#16a34a" track="#dcfce7" label="Attendance"><span className="text-xl font-bold text-navy">{a.percent === null ? '–' : `${a.percent}%`}</span></Ring>
            <p className="text-muted">{a.held ? <>You attended <strong className="text-navy">{a.attended}</strong> of <strong className="text-navy">{a.held}</strong> live classes. Missed one? Its recording counts as a lecture.</> : 'No live classes have been held yet.'}</p>
          </div>
          {a.classes.length > 0 && (
            <ul className="mt-5 max-h-72 divide-y divide-[#eef1f6] overflow-y-auto">
              {a.classes.map((c) => (
                <li key={c.id} className="flex items-center gap-3 py-2.5">
                  {c.attended ? <CheckCircle2 className="size-5 shrink-0 text-[#16a34a]" aria-label="Attended" /> : <XCircle className="size-5 shrink-0 text-[#d97706]" aria-label="Missed" />}
                  <span className="min-w-0 flex-1"><span className="block truncate text-[0.9375rem] font-medium text-navy">{c.title}</span><span className="text-xs text-muted">{shortDate(c.startsAt)} · {c.course.title}</span></span>
                  {!c.attended && c.hasRecording && <Link to={`${coursePath(c.course)}#classes`} className="link shrink-0 text-sm">Recording</Link>}
                </li>
              ))}
            </ul>
          )}
        </Card>
        <ChartCard title="Weekly activity" note="What you finished each week, for the last 8 weeks."
          table={<DataTable head={['Week of', 'Lectures', 'Live classes', 'Tests']} rows={d.activity.weeks.map((w) => [shortDate(w.start), w.lectures, w.classes, w.tests])} />}>
          {weeks.some((w) => w.values[0] + w.values[1] > 0) ? <><StackedColumns data={weeks} series={series} label="Lectures, classes and tests finished per week" /><div className="mt-2"><Legend series={series} /></div></>
            : <Empty icon={CircleDashed} title="Nothing finished yet">Finish a lecture, join a live class or take a test, and your week fills in.</Empty>}
        </ChartCard>
      </div>
    </div>
  );
}

/* =====================================================================
 * Achievements
 * ===================================================================== */
export function Achievements({ d }: D) {
  const { level } = d;
  const at = LEVEL_ORDER.indexOf(level.name);
  const toNext = level.to ? Math.round(((level.xp - level.from) / (level.to - level.from)) * 100) : 100;
  const groups = ['Learning', 'Tests', 'Consistency'] as const;
  const earned = d.badges.filter((b) => b.earned).length;
  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-2xl p-6 text-white sm:p-8" style={{ background: `radial-gradient(90% 120% at 100% 0%, #2a4aa8 0%, ${INK} 60%)` }}>
        <div className="pointer-events-none absolute -bottom-20 -left-10 size-72 rounded-full bg-[#e2b24c]/10 blur-3xl" aria-hidden />
        <div className="relative flex flex-wrap items-center gap-6 sm:gap-8">
          <LevelEmblem level={level.name} size={156} />
          <div className="min-w-0 flex-1 basis-64">
            <p className="text-sm text-slate-300">Your level</p>
            <h1 className="!text-[2.25rem] !text-white">{level.name}</h1>
            <p className="mt-1 text-slate-300">{level.xp} XP earned{level.next ? ` · ${level.to! - level.xp} XP to ${level.next}` : ' · the highest level'}</p>
            <Bar value={toNext} color="#e2b24c" track="rgb(255 255 255 / 0.14)" className="mt-3 h-2 max-w-md" />
            <ol className="mt-5 flex max-w-lg items-center" aria-label="Levels">
              {LEVEL_ORDER.map((name, i) => (
                <li key={name} className="flex flex-1 items-center last:flex-none">
                  <span className="grid justify-items-center gap-1" title={`${name}: ${LEVEL_XP[i]} XP`}>
                    <span className={`grid size-7 place-items-center rounded-full text-xs font-bold ${i <= at ? 'bg-[#e2b24c] text-[#3b2a06]' : 'bg-white/10 text-slate-300'} ${i === at ? 'ring-2 ring-white/70 ring-offset-2 ring-offset-[#132459]' : ''}`}>{i + 1}</span>
                    <span className={`text-[11px] ${i === at ? 'font-semibold text-white' : 'text-slate-400'}`}>{name}</span>
                  </span>
                  {i < LEVEL_ORDER.length - 1 && <span className={`mx-1 mb-4 h-0.5 flex-1 ${i < at ? 'bg-[#e2b24c]' : 'bg-white/15'}`} aria-hidden />}
                </li>
              ))}
            </ol>
          </div>
        </div>
        <p className="relative mt-5 text-xs text-slate-400">XP: 10 for each lecture finished, 15 for each live class attended, 20 for each test plus its score.</p>
      </section>

      <Card title="Trophy cabinet" note="For finishing first, second or third in a test taken by 3 or more students.">
        <ul className="grid grid-cols-3 gap-3 text-center">
          {([['gold', 'First place', d.trophies.gold], ['silver', 'Second place', d.trophies.silver], ['bronze', 'Third place', d.trophies.bronze]] as const).map(([tier, label, n]) => (
            <li key={tier} className="rounded-xl bg-gradient-to-b from-[#f8fafc] to-white px-2 py-5 ring-1 ring-[#eef1f6]">
              <TrophyArt size={72} tier={tier} className={`mx-auto ${n ? '' : 'opacity-30 grayscale'}`} />
              <p className="mt-2 text-2xl font-bold text-navy">{n}</p><p className="text-sm text-muted">{label}</p>
            </li>
          ))}
        </ul>
      </Card>

      <div className="flex items-baseline justify-between"><h2 className="!text-xl">Badges</h2><p className="text-muted">{earned} of {d.badges.length} earned</p></div>
      {groups.map((g) => (
        <Card key={g} title={g}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
            {d.badges.filter((b) => b.group === g).map((b) => (
              <li key={b.id} className={`flex flex-col items-center rounded-xl px-3 py-4 text-center ${b.earned ? 'bg-gradient-to-b from-[#fffaf0] to-white ring-1 ring-[#f3e2b8]' : 'bg-[#f8fafc] ring-1 ring-[#eef1f6]'}`}>
                <Medal tier={b.tier} icon={badgeIcon(b.id)} locked={!b.earned} size={72} />
                <p className={`mt-2 font-semibold leading-tight ${b.earned ? 'text-navy' : 'text-muted'}`}>{b.title}</p>
                <p className="mt-0.5 text-xs font-medium tracking-wide text-muted">{TIER_LABEL[b.tier]}</p>
                <p className="mt-1.5 text-xs text-muted">{b.description}</p>
                {!b.earned && b.target > 1 && <div className="mt-2 w-full"><Bar value={(b.value / b.target) * 100} color="#e2b24c" className="h-1.5" /><p className="mt-1 text-xs text-muted tabular-nums">{b.value}/{b.target}</p></div>}
                {b.earned && <p className="mt-2 flex items-center gap-1 text-xs font-semibold text-[#166534]"><CheckCircle2 className="size-3.5" aria-hidden />Earned</p>}
              </li>
            ))}
          </ul>
        </Card>
      ))}
    </div>
  );
}

/* =====================================================================
 * Leaderboard
 * ===================================================================== */
function Podium({ rows }: { rows: DashLeader[] }) {
  const top = rows.filter((r) => r.rank <= 3).slice(0, 3);
  if (!top.length) return null;
  const order = [top[1], top[0], top[2]];
  const lift = ['pt-8', 'pt-0', 'pt-12'];
  const tiers = ['silver', 'gold', 'bronze'] as const;
  return (
    <div className="grid grid-cols-3 items-end gap-3 sm:gap-6">
      {order.map((r, i) => (
        <div key={i} className={`text-center ${lift[i]}`}>
          {r && (
            <>
              <TrophyArt size={i === 1 ? 92 : 70} tier={tiers[i]} className="mx-auto drop-shadow-[0_6px_10px_rgba(15,27,61,0.18)]" />
              <p className={`mt-2 truncate font-semibold ${r.isYou ? 'text-royal' : 'text-navy'}`}>{r.isYou ? `${r.name} (you)` : r.name}</p>
              <p className="text-sm text-muted">{r.points} points</p>
              <div className={`mt-2 grid place-items-center rounded-t-xl text-2xl font-bold text-white ${['h-16 bg-[#94a3b8]', 'h-24 bg-[#c9952e]', 'h-12 bg-[#b0703a]'][i]}`}>{r.rank}</div>
            </>
          )}
        </div>
      ))}
    </div>
  );
}

export function Leaderboard({ d }: D) {
  const boards = { overall: d.leaderboard, class: d.classLeaderboard, week: d.weekLeaderboard };
  const [board, setBoard] = useState<keyof typeof boards>('overall');
  const rows = boards[board];
  const me = rows.find((r) => r.isYou);
  return (
    <div className="space-y-6">
      <Heading title="Leaderboard" note="Ranked by total test score. Other students appear by first name and initial only.">
        <div className="flex rounded-xl bg-white p-1 ring-1 ring-[#e4e8f0]" role="group" aria-label="Leaderboard">
          {([['overall', 'Overall'], ['class', d.profile.currentClass || 'My class'], ['week', 'This week']] as const).map(([k, label]) => (
            <button key={k} type="button" aria-pressed={board === k} onClick={() => setBoard(k)} className={`rounded-lg px-3.5 py-1.5 text-sm font-medium ${board === k ? 'bg-navy text-white' : 'text-muted hover:text-navy'}`}>{label}</button>
          ))}
        </div>
      </Heading>
      {rows.length === 0 ? <Card><Empty icon={Trophy} title="No rankings yet">{board === 'week' ? 'No tests were submitted in the last 7 days.' : 'The board fills in as students submit tests.'}</Empty></Card> : (
        <>
          <Card><Podium rows={rows} />{me && <p className="mt-5 rounded-xl bg-[#eef2fb] px-4 py-3 text-center text-navy">You are <strong>#{me.rank}</strong> with <strong>{me.points}</strong> points from {plural(me.tests, 'test')}.</p>}</Card>
          <Card pad={false}>
            <table className="w-full text-left">
              <thead className="text-sm text-muted"><tr><th scope="col" className="w-16 px-5 py-3 font-medium sm:px-6">Rank</th><th scope="col" className="py-3 font-medium">Student</th><th scope="col" className="hidden py-3 font-medium sm:table-cell">Tests</th><th scope="col" className="px-5 py-3 text-right font-medium sm:px-6">Points</th></tr></thead>
              <tbody>
                {rows.map((r, i) => (
                  <tr key={i} className={`border-t border-[#eef1f6] ${r.isYou ? 'bg-[#eef2fb]' : ''}`}>
                    <td className="px-5 py-3 font-bold text-navy tabular-nums sm:px-6">{r.rank <= 3 ? <span className="inline-flex items-center gap-1"><TrophyArt size={18} tier={(['gold', 'silver', 'bronze'] as const)[r.rank - 1]} />{r.rank}</span> : r.rank}</td>
                    <td className="py-3"><span className="font-medium text-navy">{r.name}{r.isYou && <span className="ml-2 rounded-full bg-royal px-2 py-0.5 text-xs font-semibold text-white">You</span>}</span><span className="block text-sm text-muted">{r.className}</span></td>
                    <td className="hidden py-3 text-muted tabular-nums sm:table-cell">{r.tests}</td>
                    <td className="px-5 py-3 text-right font-semibold text-navy tabular-nums sm:px-6">{r.points}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
          <p className="flex items-center gap-2 text-sm text-muted"><Clock className="size-4" aria-hidden />Points are the sum of your test scores. Ties share a rank.</p>
        </>
      )}
    </div>
  );
}
