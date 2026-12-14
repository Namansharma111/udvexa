import { useEffect, useState } from 'react';
import { BookOpen, ClipboardList, ExternalLink, FolderTree, GraduationCap, HelpCircle, Inbox, LayoutDashboard, LogOut, Menu, MessageSquareQuote, Newspaper, Award, PanelsTopLeft, PlayCircle, Trophy, Users, X } from 'lucide-react';
import { useQuery } from '@tanstack/react-query';
import type { CourseWithCategory } from '@udvexa/shared';
import { getPage } from '@/api/client';
import { Link, Navigate, NavLink, Route, Routes, useLocation } from 'react-router-dom';
import { messageOf } from '@/api/client';
import { Logo } from '@/components/Logo';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { useSeo } from '@/seo/useSeo';
import { DashboardPage } from './DashboardPage';
import { EnquiriesPage } from './EnquiriesPage';
import { FormsPage, useFormSummary } from './FormsPage';
import { ResourcePage } from './ResourcePage';
import { SiteContentPage } from './SiteContentPage';
import { TestResultsPage } from './TestResultsPage';
import { UsatAdminPage } from './UsatAdminPage';
import { resources } from './resources';

/** The classes list, filterable by course. */
function LessonsPage() {
  const courses = useQuery({ queryKey: ['admin', 'courses', 'options'], queryFn: () => getPage<CourseWithCategory>('/admin/courses', { limit: 100 }) });
  const filter = { key: 'course', label: 'Course', options: courses.data?.items.map((c) => ({ value: c.id, label: c.title })) ?? [] };
  return <ResourcePage path="lessons" resource={{ ...resources.lessons, filters: [filter, ...(resources.lessons.filters ?? [])] }} />;
}

/** How many forms nobody has opened yet, beside "Forms filled". */
function NewForms() {
  const summary = useFormSummary();
  const n = summary.data?.reduce((sum, f) => sum + f.unread, 0) ?? 0;
  return n > 0 ? <span className="ml-auto rounded-full bg-amber px-2 text-xs leading-5 font-bold text-navy" aria-label={`${n} new`}>{n > 99 ? '99+' : n}</span> : null;
}

const adminNav = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/admin/forms', label: 'Forms filled', icon: ClipboardList },
  { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox },
  { to: '/admin/users', label: 'Students and staff', icon: Users },
  { to: '/admin/courses', label: 'Courses', icon: BookOpen },
  { to: '/admin/lessons', label: 'Classes and tests', icon: PlayCircle },
  { to: '/admin/categories', label: 'Course categories', icon: FolderTree },
  { to: '/admin/faculty', label: 'Faculty profiles', icon: GraduationCap },
  { to: '/admin/achievements', label: 'Results', icon: Trophy },
  { to: '/admin/testimonials', label: 'Testimonials', icon: MessageSquareQuote },
  { to: '/admin/blogs', label: 'Blog posts', icon: Newspaper },
  { to: '/admin/faqs', label: 'FAQs', icon: HelpCircle },
  { to: '/admin/usat', label: 'Scholarship test', icon: Award },
  { to: '/admin/site', label: 'Website content', icon: PanelsTopLeft },
];

export function AdminApp() {
  useSeo({ title: 'Dashboard | Udvexa', noindex: true });
  const { user, logout } = useAuth();
  const toast = useToast();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [pathname]);

  const isAdmin = user!.role === 'admin';
  const nav = isAdmin ? adminNav : adminNav.filter((n) => n.to === '/admin/blogs');
  const item = 'flex items-center gap-3 rounded-md px-3 py-2.5 font-medium';

  return (
    <div className="min-h-dvh bg-mist text-base lg:grid lg:grid-cols-[256px_1fr]">
      <div className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-line bg-white px-5 lg:hidden">
        <Link to="/"><Logo /></Link>
        <button type="button" aria-label={open ? 'Close menu' : 'Open menu'} aria-expanded={open} onClick={() => setOpen(!open)} className="grid size-11 place-items-center">{open ? <X /> : <Menu />}</button>
      </div>
      <aside className={`${open ? 'flex' : 'hidden'} fixed inset-x-0 top-16 bottom-0 z-20 flex-col overflow-y-auto border-r border-line bg-white p-4 lg:sticky lg:top-0 lg:flex lg:h-dvh`}>
        <Link to="/" className="mb-7 hidden px-3 pt-3 lg:block"><Logo /></Link>
        <nav aria-label="Dashboard" className="space-y-0.5">
          {nav.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end className={({ isActive }) => `${item} ${isActive ? 'bg-tint text-royal' : 'hover:bg-mist'}`}>
              <Icon className="size-[18px]" aria-hidden />{label}
              {to === '/admin/forms' && <NewForms />}
            </NavLink>
          ))}
        </nav>
        <div className="mt-auto space-y-0.5 border-t border-line pt-4">
          <a href="/" target="_blank" rel="noopener" className={`${item} hover:bg-mist`}><ExternalLink className="size-[18px]" aria-hidden />View website</a>
          <Link to="/account" className={`${item} hover:bg-mist`}><Users className="size-[18px]" aria-hidden />My account</Link>
          <button type="button" className={`${item} w-full hover:bg-mist`} onClick={() => logout().catch((e) => toast(messageOf(e), 'error'))}><LogOut className="size-[18px]" aria-hidden />Log out</button>
        </div>
      </aside>
      <main className="min-w-0 p-5 sm:p-8 lg:p-10">
        <Routes>
          {isAdmin && <Route index element={<DashboardPage />} />}
          {isAdmin && <Route path="forms" element={<FormsPage />} />}
          {isAdmin && <Route path="enquiries" element={<EnquiriesPage />} />}
          {isAdmin && <Route path="site" element={<SiteContentPage />} />}
          {isAdmin && <Route path="usat" element={<UsatAdminPage />} />}
          {isAdmin && <Route path="lessons/:id/results" element={<TestResultsPage />} />}
          {Object.entries(resources).filter(([key]) => isAdmin || key === 'blogs').map(([key, resource]) => (
            <Route key={key} path={key} element={key === 'lessons' ? <LessonsPage /> : <ResourcePage key={key} path={key} resource={resource} />} />
          ))}
          <Route path="*" element={<Navigate to={isAdmin ? '/admin' : '/admin/blogs'} replace />} />
        </Routes>
      </main>
    </div>
  );
}
