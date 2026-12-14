import { useState, type ReactNode } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { AlertTriangle, BookOpen, CalendarDays, ClipboardList, Inbox, Radio, Users } from 'lucide-react';
import { ENQUIRY_STATUSES, type AdminOverview } from '@udvexa/shared';
import { get } from '@/api/client';
import { ChartCard, DataTable as ChartTable, SERIES, StackedColumns } from '@/components/dashboard/Charts';
import { TrophyArt } from '@/components/dashboard/Art';
import { Loaded, Skeleton } from '@/components/ui/States';
import { useAuth } from '@/context/AuthContext';
import { Bar, Card, Empty, greeting, longDate, plural, Ring, shortDate, timeOf } from '@/pages/dashboard/parts';
import { statusLabel, statusTone } from './EnquiriesPage';
import { Badge } from './ui';

const INK = '#0f1b3d';
const dash = (v: number | null, suffix = '%') => (v === null ? '–' : `${v}${suffix}`);

function Kpi({ label, value, sub, to }: { label: string; value: ReactNode; sub: ReactNode; to: string }) {
  return (
    <Link to={to} className="block bg-white p-5 hover:bg-[#f8fafc]">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-[1.75rem] leading-tight font-bold text-navy tabular-nums">{value}</p>
      <p className="mt-1 text-sm text-muted">{sub}</p>
    </Link>
  );
}

function Hero({ d, name }: { d: AdminOverview; name: string }) {
  const k = d.kpis;
  const live = d.today.filter((t) => t.kind === 'live').length, tests = d.today.filter((t) => t.kind === 'test').length;
  return (
    <section className="relative overflow-hidden rounded-2xl p-6 text-white sm:p-8" style={{ background: `radial-gradient(110% 140% at 0% 0%, #1d3a8a 0%, ${INK} 60%)` }}>
      
      <div className="relative flex flex-wrap items-end justify-between gap-6">
        <div>
          <p className="text-slate-300">{longDate(new Date())}</p>
          <h1 className="mt-1 !text-[2rem] !text-white sm:!text-[2.25rem]">{greeting()}, {name}</h1>
          <p className="mt-1 max-w-xl text-slate-300">
            {live + tests ? `Today: ${[live && plural(live, 'live class', 'live classes'), tests && plural(tests, 'test')].filter(Boolean).join(' and ')}.` : 'Nothing scheduled today.'}
            {k.newEnquiries > 0 && ` ${plural(k.newEnquiries, 'new enquiry', 'new enquiries')} waiting for a call.`}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/admin/enquiries" className="btn btn-sm !rounded-lg bg-[#e2b24c] text-[#2b1d03] hover:bg-[#ecc062]"><Inbox className="size-4" aria-hidden />Enquiries</Link>
          <Link to="/admin/lessons" className="btn btn-sm !rounded-lg bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15"><CalendarDays className="size-4" aria-hidden />Schedule a class or test</Link>
        </div>
      </div>
      <dl className="relative mt-7 grid grid-cols-2 gap-px overflow-hidden rounded-xl bg-white/10 ring-1 ring-white/10 md:grid-cols-4">
        {([['Students', k.students, `${k.enrolled} enrolled in a course`], ['Active this week', k.active7d, k.enrolled ? `${Math.round((k.active7d / Math.max(1, k.enrolled)) * 100)}% of enrolled` : 'No enrolments yet'],
          ['Attendance, 30 days', dash(k.attendance30d), 'Live classes'], ['Average test score', dash(k.avgScore30d), `${plural(k.tests30d, 'test')} submitted in 30 days`]] as const).map(([label, v, sub]) => (
          <div key={label} className="bg-[#132459]/80 px-4 py-4"><dt className="text-xs text-slate-300">{label}</dt><dd className="mt-0.5 text-2xl font-bold tabular-nums">{v}</dd><dd className="text-xs text-slate-400">{sub}</dd></div>
        ))}
      </dl>
    </section>
  );
}

function Today({ d }: { d: AdminOverview }) {
  return (
    <Card title="Today" note="Attendance and submissions so far." action={<Link to="/admin/lessons" className="link text-sm">All classes</Link>}>
      {d.today.length === 0 ? <Empty icon={CalendarDays} title="Nothing scheduled today">Add a live class or test from Classes and tests.</Empty> : (
        <ul className="-my-3 divide-y divide-[#eef1f6]">
          {d.today.map((t) => (
            <li key={t.id} className="flex items-center gap-3.5 py-3">
              <div className="w-16 shrink-0 text-right"><p className="font-semibold text-navy tabular-nums">{timeOf(t.startsAt)}</p><p className="text-xs text-muted">{t.durationMinutes} min</p></div>
              <span className={`h-10 w-1 shrink-0 rounded-full ${t.kind === 'test' ? 'bg-[#16a34a]' : t.state === 'live' ? 'bg-[#dc2626]' : 'bg-royal'}`} aria-hidden />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-navy">{t.title}</p>
                <p className="truncate text-sm text-muted">{t.kind === 'test' ? 'Test' : 'Live class'} · {t.course}{t.teacher && ` · ${t.teacher}`}</p>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-semibold text-navy tabular-nums">{t.count}<span className="font-normal text-muted">/{t.enrolled}</span></p>
                <p className={`text-xs ${t.state === 'live' ? 'font-semibold text-[#b91c1c]' : 'text-muted'}`}>{t.kind === 'test' ? 'submitted' : t.state === 'live' ? 'Live now' : t.state === 'ended' ? 'attended' : 'upcoming'}</p>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function Activity({ d }: { d: AdminOverview }) {
  const label = (date: string) => shortDate(`${date}T12:00:00+05:30`);
  const active = d.daily.map((x) => ({ label: label(x.date), title: label(x.date), values: [x.activeStudents] }));
  const enquiries = d.daily.map((x) => ({ label: label(x.date), title: label(x.date), values: [x.enquiries] }));
  const any = (rows: { values: number[] }[]) => rows.some((r) => r.values[0] > 0);
  return (
    <div className="grid gap-6 xl:grid-cols-2">
      <ChartCard title="Students active each day" note="Watched a lecture, joined a class or took a test. Last 30 days."
        table={<ChartTable head={['Day', 'Active students', 'New sign-ups']} rows={[...d.daily].reverse().map((x) => [label(x.date), x.activeStudents, x.signups])} />}>
        {any(active) ? <StackedColumns data={active} series={[{ name: 'Active students', color: SERIES.blue }]} label="Students active each day for the last 30 days" />
          : <Empty icon={Users} title="No student activity yet">Days fill in as students watch lectures, join classes and take tests.</Empty>}
      </ChartCard>
      <ChartCard title="New enquiries each day" note="From the website forms. Last 30 days."
        table={<ChartTable head={['Day', 'Enquiries']} rows={[...d.daily].reverse().map((x) => [label(x.date), x.enquiries])} />}>
        {any(enquiries) ? <StackedColumns data={enquiries} series={[{ name: 'Enquiries', color: SERIES.amber }]} label="New enquiries each day for the last 30 days" />
          : <Empty icon={Inbox} title="No enquiries in 30 days">Enquiries from the website appear here.</Empty>}
      </ChartCard>
    </div>
  );
}

function RecentTests({ d }: { d: AdminOverview }) {
  return (
    <Card title="Recent tests" note="Who took each test, the class average and the topper." pad={false}>
      {d.recentTests.length === 0 ? <div className="px-5 pb-5 sm:px-6"><Empty icon={ClipboardList} title="No tests yet">Tests you schedule appear here once they open.</Empty></div> : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[40rem] text-left">
            <thead className="border-y border-[#eef1f6] text-sm text-muted"><tr><th scope="col" className="px-5 py-2.5 font-medium sm:px-6">Test</th><th scope="col" className="py-2.5 font-medium">Taken by</th><th scope="col" className="py-2.5 font-medium">Average</th><th scope="col" className="py-2.5 font-medium">Topper</th><th scope="col" className="px-5 py-2.5 sm:px-6"><span className="sr-only">Results</span></th></tr></thead>
            <tbody className="divide-y divide-[#eef1f6]">
              {d.recentTests.map((t) => (
                <tr key={t.id}>
                  <td className="px-5 py-3 sm:px-6"><p className="font-semibold text-navy">{t.title}</p><p className="text-sm text-muted">{t.course} · {shortDate(t.startsAt)}</p></td>
                  <td className="py-3"><p className="tabular-nums"><strong className="text-navy">{t.takers}</strong><span className="text-muted">/{t.enrolled}</span></p><Bar value={t.enrolled ? (t.takers / t.enrolled) * 100 : 0} className="mt-1 h-1.5 w-20" /></td>
                  <td className="py-3 font-semibold text-navy tabular-nums">{dash(t.average)}</td>
                  <td className="py-3">{t.topper ? <><p className="font-medium text-navy">{t.topper.name}</p><p className="text-sm text-muted tabular-nums">{t.topper.score}/{t.topper.total}</p></> : <span className="text-muted">–</span>}</td>
                  <td className="px-5 py-3 text-right sm:px-6"><Link to={`/admin/lessons/${t.id}/results`} className="btn btn-sm btn-outline !rounded-lg">Results</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  );
}

function TopStudents({ d }: { d: AdminOverview }) {
  const tiers = ['gold', 'silver', 'bronze'] as const;
  return (
    <Card title="Top students" note="By total test score.">
      {d.topStudents.length === 0 ? <Empty icon={Users} title="No rankings yet">The list fills in as students submit tests.</Empty> : (
        <ol className="-my-2 divide-y divide-[#eef1f6]">
          {d.topStudents.map((s, i) => (
            <li key={s.id} className="flex items-center gap-3 py-2.5">
              <span className="grid w-7 shrink-0 place-items-center font-bold text-navy tabular-nums">{i < 3 ? <TrophyArt size={22} tier={tiers[i]} /> : i + 1}</span>
              <span className="min-w-0 flex-1"><span className="block truncate font-medium text-navy">{s.name}</span><span className="text-xs text-muted">{[s.rollNumber, s.className].filter(Boolean).join(' · ')}</span></span>
              <span className="text-right"><span className="block font-semibold text-navy tabular-nums">{s.points}</span><span className="text-xs text-muted">{plural(s.tests, 'test')} · {s.average}%</span></span>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

const REASON = { inactive: 'No activity for 7+ days', 'low-score': 'Average below 40%', absent: 'Missed half the classes' };
function Attention({ d }: { d: AdminOverview }) {
  return (
    <Card title="Students who may need a call" note="Enrolled students who are inactive, scoring low or missing classes.">
      {d.attention.length === 0 ? <Empty icon={Users} title="Everyone is on track">No enrolled student is inactive, scoring below 40% or missing most classes.</Empty> : (
        <ul className="-my-2 divide-y divide-[#eef1f6]">
          {d.attention.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-3">
              <AlertTriangle className="size-5 shrink-0 text-[#d97706]" aria-hidden />
              <span className="min-w-0 flex-1"><span className="block truncate font-medium text-navy">{s.name} <span className="text-sm font-normal text-muted">{s.rollNumber}</span></span><span className="text-sm text-[#92400e]">{REASON[s.reason]}</span></span>
              <span className="hidden shrink-0 text-right text-sm text-muted sm:block">{s.lastActive ? `Last active ${shortDate(s.lastActive)}` : 'Never active'}<br />{[s.average !== null && `avg ${s.average}%`, s.attendance !== null && `attendance ${s.attendance}%`].filter(Boolean).join(' · ')}</span>
            </li>
          ))}
        </ul>
      )}
      <Link to="/admin/users" className="link mt-4 inline-block text-sm">Open the student list</Link>
    </Card>
  );
}

function Courses({ d }: { d: AdminOverview }) {
  const [all, setAll] = useState(false);
  const busy = d.courses.filter((c) => c.enrolled > 0);
  const rows = all || busy.length === 0 ? d.courses : busy;
  const hidden = d.courses.length - rows.length;
  return (
    <Card title="Courses" note="Last 30 days, by course." pad={false}>
      {d.courses.length === 0 ? <div className="px-5 pb-5 sm:px-6"><Empty icon={BookOpen} title="No published courses">Publish a course to see it here.</Empty></div> : (
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[36rem] text-left">
            <thead className="border-y border-[#eef1f6] text-sm text-muted"><tr><th scope="col" className="px-5 py-2.5 font-medium sm:px-6">Course</th><th scope="col" className="py-2.5 text-right font-medium">Students</th><th scope="col" className="py-2.5 text-right font-medium">Classes held</th><th scope="col" className="py-2.5 pl-6 font-medium">Attendance</th><th scope="col" className="px-5 py-2.5 text-right font-medium sm:px-6">Avg score</th></tr></thead>
            <tbody className="divide-y divide-[#eef1f6]">
              {rows.map((c) => (
                <tr key={c.id}>
                  <td className="px-5 py-3 sm:px-6"><p className="font-medium text-navy">{c.title}</p><p className="text-xs text-muted">{c.upcoming ? `${plural(c.upcoming, 'class', 'classes')} or tests in the next 7 days` : 'Nothing in the next 7 days'}</p></td>
                  <td className="py-3 text-right font-semibold text-navy tabular-nums">{c.enrolled}</td>
                  <td className="py-3 text-right tabular-nums">{c.held30d}</td>
                  <td className="py-3 pl-6">{c.attendance === null ? <span className="text-muted">–</span> : <span className="flex items-center gap-2"><Bar value={c.attendance} color="#16a34a" track="#dcfce7" className="h-1.5 w-16" /><span className="tabular-nums">{c.attendance}%</span></span>}</td>
                  <td className="px-5 py-3 text-right font-semibold text-navy tabular-nums sm:px-6">{dash(c.avgScore)}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(hidden > 0 || all) && busy.length > 0 && busy.length < d.courses.length && <button type="button" className="link mx-5 my-4 text-sm sm:mx-6" onClick={() => setAll(!all)}>{all ? 'Show only courses with students' : `Show ${plural(hidden, 'more course')} with no students yet`}</button>}
        </div>
      )}
    </Card>
  );
}

function Enquiries({ d }: { d: AdminOverview }) {
  const k = d.kpis;
  const total = d.enquiries.byStatus.reduce((n, s) => n + s.count, 0);
  const max = Math.max(1, ...d.enquiries.byCourse.map((c) => c.count));
  return (
    <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
      <Card title="Recent enquiries" action={<Link to="/admin/enquiries" className="link text-sm">See all</Link>}>
        {d.enquiries.recent.length === 0 ? <Empty icon={Inbox} title="No enquiries yet">Enquiries from the website will appear here.</Empty> : (
          <ul className="-my-2 divide-y divide-[#eef1f6]">
            {d.enquiries.recent.map((e) => (
              <li key={e.id} className="flex items-center justify-between gap-4 py-3">
                <span className="min-w-0"><span className="block truncate font-medium text-navy">{e.studentName}</span><span className="block truncate text-sm text-muted">{e.interestedCourse} · {shortDate(e.createdAt)}</span></span>
                <Badge tone={statusTone[e.status]}>{statusLabel(e.status)}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
      <Card title="Enquiry pipeline" note={`${k.enquiries30d} in the last 30 days, ${k.enrolledFromEnquiries30d} enrolled.`}>
        <div className="flex items-center gap-5">
          <Ring value={k.enquiries30d ? (k.enrolledFromEnquiries30d / k.enquiries30d) * 100 : 0} size={84} stroke={8} color="#16a34a" track="#dcfce7" label="Enquiries enrolled in 30 days">
            <span className="text-lg font-bold text-navy">{k.enquiries30d ? `${Math.round((k.enrolledFromEnquiries30d / k.enquiries30d) * 100)}%` : '–'}</span>
          </Ring>
          <dl className="grid flex-1 grid-cols-2 gap-x-5 gap-y-2">
            {ENQUIRY_STATUSES.map((st) => <div key={st} className="flex items-center justify-between gap-2"><dt><Badge tone={statusTone[st]}>{statusLabel(st)}</Badge></dt><dd className="font-semibold tabular-nums">{d.enquiries.byStatus.find((b) => b.label === st)?.count ?? 0}</dd></div>)}
          </dl>
        </div>
        {total > 0 && (
          <>
            <p className="mt-5 mb-2 text-sm font-semibold text-navy">Most requested courses</p>
            <ul className="space-y-2.5">{d.enquiries.byCourse.map((c) => <li key={c.label}><p className="flex justify-between gap-3 text-sm"><span className="truncate">{c.label}</span><span className="font-semibold tabular-nums">{c.count}</span></p><Bar value={(c.count / max) * 100} className="mt-1 h-1.5" /></li>)}</ul>
          </>
        )}
      </Card>
    </div>
  );
}

export function DashboardPage() {
  const { user } = useAuth();
  const query = useQuery({ queryKey: ['admin', 'overview'], queryFn: () => get<AdminOverview>('/admin/overview'), refetchOnWindowFocus: true });
  return (
    <Loaded query={query} loading={<div className="space-y-6"><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-28 rounded-2xl" /><Skeleton className="h-72 rounded-2xl" /></div>}>
      {(d) => {
        const k = d.kpis;
        return (
          <div className="space-y-6">
            <Hero d={d} name={user!.name.split(' ')[0]} />
            <section className="grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-[#e4e8f0] bg-[#e4e8f0] md:grid-cols-3 xl:grid-cols-6">
              <Kpi label="New enquiries" value={k.newEnquiries} sub="Not yet contacted" to="/admin/enquiries" />
              <Kpi label="New students" value={k.newStudents30d} sub="Signed up in 30 days" to="/admin/users" />
              <Kpi label="Lectures finished" value={k.lectures7d} sub="In the last 7 days" to="/admin/lessons" />
              <Kpi label="Courses" value={k.courses} sub="Published" to="/admin/courses" />
              <Kpi label="Faculty profiles" value={k.faculty} sub="Published" to="/admin/faculty" />
              <Kpi label="Blog posts" value={k.posts} sub="Published" to="/admin/blogs" />
            </section>
            <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]"><RecentTests d={d} /><Today d={d} /></div>
            <Activity d={d} />
            <div className="grid gap-6 xl:grid-cols-[1fr_1.2fr]"><TopStudents d={d} /><Attention d={d} /></div>
            <Courses d={d} />
            <Enquiries d={d} />
            <p className="flex items-start gap-2 text-sm text-muted"><Radio className="mt-0.5 size-4 shrink-0" aria-hidden />Figures cover active student accounts. Attendance counts students who joined a live class through the website.</p>
          </div>
        );
      }}
    </Loaded>
  );
}
