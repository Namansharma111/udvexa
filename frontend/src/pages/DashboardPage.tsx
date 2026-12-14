import { useEffect, useState } from 'react';
import { Link, NavLink, Navigate, Route, Routes } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Award, BarChart3, CalendarDays, LayoutDashboard, Mail, Phone, Settings, TrendingUp, Trophy, type LucideIcon } from 'lucide-react';
import type { DashBadge, StudentDashboard } from '@udvexa/shared';
import { get } from '@/api/client';
import { Confetti, Medal, TIER_LABEL } from '@/components/dashboard/Art';
import { Loaded, Skeleton } from '@/components/ui/States';
import { useSeo } from '@/seo/useSeo';
import { badgeIcon, initials, Ring } from './dashboard/parts';
import { Achievements, Leaderboard, Overview, Progress, Schedule, Tests } from './dashboard/sections';

const NAV: { to: string; label: string; icon: LucideIcon; end?: boolean }[] = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/dashboard/schedule', label: 'Schedule', icon: CalendarDays },
  { to: '/dashboard/tests', label: 'Tests and analysis', icon: BarChart3 },
  { to: '/dashboard/progress', label: 'Progress', icon: TrendingUp },
  { to: '/dashboard/achievements', label: 'Achievements', icon: Award },
  { to: '/dashboard/leaderboard', label: 'Leaderboard', icon: Trophy },
];

function Profile({ d }: { d: StudentDashboard }) {
  const p = d.profile;
  const xpPct = d.level.to ? ((d.level.xp - d.level.from) / (d.level.to - d.level.from)) * 100 : 100;
  return (
    <div className="rounded-2xl border border-[#e4e8f0] bg-white p-5">
      <div className="flex items-center gap-3.5">
        <Ring value={xpPct} size={60} stroke={4} color="#e2b24c" track="#f1f4f9" label={`${d.level.name} level progress`}>
          <span className="grid size-[46px] place-items-center rounded-full bg-navy text-base font-bold text-white">{initials(p.name)}</span>
        </Ring>
        <div className="min-w-0">
          <p className="truncate font-semibold text-navy">{p.name}</p>
          <p className="text-sm text-muted">{[p.currentClass, d.level.name].filter(Boolean).join(' · ')}</p>
        </div>
      </div>
      <dl className="mt-4 space-y-1.5 border-t border-[#eef1f6] pt-4 text-sm">
        <div className="flex justify-between gap-2"><dt className="text-muted">Roll no.</dt><dd className="font-semibold text-navy tabular-nums">{p.rollNumber || '–'}</dd></div>
        <div className="flex items-center gap-2 text-muted"><Mail className="size-3.5 shrink-0" aria-hidden /><dd className="truncate" title={p.email}>{p.email}</dd></div>
        <div className="flex items-center gap-2 text-muted"><Phone className="size-3.5 shrink-0" aria-hidden /><dd>{p.mobile}</dd></div>
      </dl>
    </div>
  );
}

/** Shows a badge the student earned since their last visit on this device. */
function Celebration({ d }: { d: StudentDashboard }) {
  const key = `udx-badges-seen:${d.profile.rollNumber}`;
  // Worked out once, before the list of seen badges is updated. The first visit on a device celebrates nothing.
  const [fresh, setFresh] = useState<DashBadge[]>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return [];
      const seen = new Set<string>(JSON.parse(raw));
      return d.badges.filter((b) => b.earned && !seen.has(b.id));
    } catch { return []; }
  });
  useEffect(() => {
    try { localStorage.setItem(key, JSON.stringify(d.badges.filter((b) => b.earned).map((b) => b.id))); } catch { /* storage may be off */ }
  }, [d.badges, key]);
  if (!fresh.length) return null;
  const b = fresh[fresh.length - 1];
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#0f1b3d]/55 p-4" role="dialog" aria-modal="true" aria-labelledby="celebrate-title" onKeyDown={(e) => e.key === 'Escape' && setFresh([])}>
      <div className="rise relative w-full max-w-sm overflow-hidden rounded-3xl bg-white px-6 pt-8 pb-6 text-center shadow-2xl">
        <Confetti />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-40 bg-gradient-to-b from-[#fff6dc] to-transparent" aria-hidden />
        <div className="relative mx-auto w-fit"><Medal tier={b.tier} icon={badgeIcon(b.id)} size={128} /></div>
        <p className="relative mt-3 text-sm font-semibold text-[#a26f14]">{TIER_LABEL[b.tier]} badge earned</p>
        <h2 id="celebrate-title" className="relative mt-1 !text-2xl">{b.title}</h2>
        <p className="relative mt-1 text-muted">{b.description}</p>
        {fresh.length > 1 && <p className="relative mt-2 text-sm text-muted">And {fresh.length - 1} more since your last visit.</p>}
        <div className="relative mt-6 grid gap-2">
          <button type="button" autoFocus className="btn btn-primary" onClick={() => setFresh([])}>Keep going</button>
          <Link to="/dashboard/achievements" className="btn btn-outline" onClick={() => setFresh([])}>See all badges</Link>
        </div>
      </div>
    </div>
  );
}

export function DashboardPage() {
  useSeo({ title: 'My dashboard | Udvexa', noindex: true });
  const query = useQuery({ queryKey: ['me', 'dashboard'], queryFn: () => get<StudentDashboard>('/my/dashboard'), refetchOnWindowFocus: true });
  return (
    <div className="min-h-[70vh] bg-[#f4f6fa]">
      <Loaded query={query} loading={<div className="wrap grid gap-6 py-8 lg:grid-cols-[15rem_1fr]"><Skeleton className="hidden h-96 rounded-2xl lg:block" /><div className="space-y-6"><Skeleton className="h-16 rounded-2xl" /><Skeleton className="h-64 rounded-2xl" /><Skeleton className="h-32 rounded-2xl" /></div></div>}>
        {(d) => (
          <div className="wrap grid grid-cols-[minmax(0,1fr)] gap-6 py-6 lg:grid-cols-[15.5rem_minmax(0,1fr)] lg:gap-8 lg:py-8">
            <aside className="min-w-0 lg:sticky lg:top-24 lg:self-start">
              <Profile d={d} />
              <nav aria-label="Dashboard" className="-mx-4 mt-4 overflow-x-auto px-4 lg:mx-0 lg:mt-4 lg:overflow-visible lg:px-0">
                <ul className="flex gap-1.5 lg:flex-col lg:gap-0.5">
                  {NAV.map(({ to, label, icon: Icon, end }) => (
                    <li key={to} className="shrink-0">
                      <NavLink to={to} end={end} className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-[0.9375rem] font-medium whitespace-nowrap ${isActive ? 'bg-navy text-white' : 'bg-white text-navy ring-1 ring-[#e4e8f0] hover:bg-white lg:bg-transparent lg:ring-0 lg:hover:bg-white'}`}>
                        <Icon className="size-[18px]" aria-hidden />{label}
                      </NavLink>
                    </li>
                  ))}
                  <li className="shrink-0 lg:mt-3 lg:border-t lg:border-[#e4e8f0] lg:pt-3">
                    <Link to="/account" className="flex items-center gap-3 rounded-xl bg-white px-3.5 py-2.5 text-[0.9375rem] font-medium whitespace-nowrap text-muted ring-1 ring-[#e4e8f0] hover:text-navy lg:bg-transparent lg:ring-0"><Settings className="size-[18px]" aria-hidden />Profile and password</Link>
                  </li>
                </ul>
              </nav>
            </aside>
            <main className="min-w-0">
              <Routes>
                <Route index element={<Overview d={d} />} />
                <Route path="schedule" element={<Schedule d={d} />} />
                <Route path="tests" element={<Tests d={d} />} />
                <Route path="progress" element={<Progress d={d} />} />
                <Route path="achievements" element={<Achievements d={d} />} />
                <Route path="leaderboard" element={<Leaderboard d={d} />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </main>
            <Celebration d={d} />
          </div>
        )}
      </Loaded>
    </div>
  );
}
