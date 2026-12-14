import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Award, ChevronDown, Menu, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useEnquiry } from '@/context/EnquiryContext';
import { useCategories, useCourses } from '@/hooks/queries';
import { coursePath } from '@/utils/format';
import { Logo } from './Logo';

const links = [
  { to: '/about', label: 'About Us' },
  { to: '/results', label: 'Results' },
  { to: '/contact', label: 'Contact' },
];
const linkClass = ({ isActive }: { isActive: boolean }) =>
  `relative py-2 font-medium transition-colors hover:text-royal ${isActive ? 'text-royal' : 'text-ink'}`;

const New = ({ className = '' }: { className?: string }) => <span className={`rounded-full bg-[#ea8a0c] px-1.5 text-[0.6875rem] leading-[1.15rem] font-bold tracking-wide text-white ${className}`}>NEW</span>;

/** A menu that opens on hover or click and closes on Escape, an outside click or navigation. */
function Dropdown({ label, active, pathname, badge, align = 'center', children }: { label: string; active: boolean; pathname: string; badge?: boolean; align?: 'left' | 'center'; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    const onClick = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, [open]);
  return (
    <div ref={ref} className="relative" onMouseLeave={() => setOpen(false)}>
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} onMouseEnter={() => setOpen(true)} className={`relative flex items-center gap-1 py-2 font-medium hover:text-royal ${active ? 'text-royal' : ''}`}>
        {label} <ChevronDown className={`size-4 transition-transform ${open ? 'rotate-180' : ''}`} aria-hidden />
        {badge && <New className="absolute -top-2.5 -right-5" />}
      </button>
      {active && <span aria-hidden className="absolute inset-x-0 -bottom-[18px] h-[3px] rounded-full bg-royal" />}
      {open && <div className={`absolute top-full pt-3 ${align === 'left' ? '-left-4' : 'left-1/2 -translate-x-1/2'}`}>{children}</div>}
    </div>
  );
}

const menuCard = 'rounded-2xl border border-line bg-white py-2 shadow-sheet';

function ScholarshipMenu({ pathname }: { pathname: string }) {
  return (
    <Dropdown label="Scholarships" pathname={pathname} active={pathname === '/usat'} badge>
      <div className={`${menuCard} w-80 px-2`}>
        <Link to="/usat" className="flex gap-3 rounded-xl p-3 hover:bg-mist">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-tint text-royal"><Award className="size-[22px]" strokeWidth={1.75} aria-hidden /></span>
          <span><span className="flex items-center gap-2 font-semibold text-navy">USAT <New /></span><span className="text-[0.9375rem] text-muted">Udvexa Scholarship Admission Test, Classes 6 to 12</span></span>
        </Link>
      </div>
    </Dropdown>
  );
}

function CourseLinks() {
  const categories = useCategories();
  const courses = useCourses();
  return (
    <>
      {categories.data?.map((cat) => (
        <div key={cat.id}>
          <Link to={`/courses/${cat.slug}`} className="text-lg font-semibold text-navy hover:text-royal">{cat.name}</Link>
          <ul className="mt-2">
            {courses.data?.filter((c) => c.category?.slug === cat.slug).map((c) => (
              <li key={c.id}><Link to={coursePath(c)} className="block py-1.5 hover:text-royal">{c.title}</Link></li>
            ))}
          </ul>
        </div>
      ))}
    </>
  );
}

export function Navbar() {
  const { user } = useAuth();
  const enquire = useEnquiry();
  const { pathname } = useLocation();
  const [dropdown, setDropdown] = useState(false);
  const [menu, setMenu] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => { setDropdown(false); setMenu(false); }, [pathname]);
  useEffect(() => {
    if (!dropdown && !menu) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { setDropdown(false); setMenu(false); } };
    const onClick = (e: MouseEvent) => { if (!dropdownRef.current?.contains(e.target as Node)) setDropdown(false); };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onClick);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('mousedown', onClick); };
  }, [dropdown, menu]);
  useEffect(() => {
    document.body.style.overflow = menu ? 'hidden' : '';
    return () => { document.body.style.overflow = ''; };
  }, [menu]);

  const account = user ? { to: user.role === 'student' ? '/dashboard' : '/admin', label: 'Dashboard' } : { to: '/login', label: 'Login' };

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-white">
      <nav aria-label="Main" className="wrap flex h-[76px] items-center justify-between gap-6">
        <Link to="/" aria-label="Udvexa home"><Logo className="h-10 sm:h-11" /></Link>

        <div className="hidden items-center gap-4 whitespace-nowrap lg:flex xl:gap-7">
          <NavLink to="/" end className={linkClass}>Home</NavLink>
          <div ref={dropdownRef} onMouseLeave={() => setDropdown(false)}>
            <button type="button" aria-expanded={dropdown} onClick={() => setDropdown((d) => !d)} onMouseEnter={() => setDropdown(true)} className={`flex items-center gap-1 py-2 font-medium hover:text-royal ${pathname.startsWith('/courses') ? 'text-royal' : ''}`}>
              Courses <ChevronDown className={`size-4 transition-transform ${dropdown ? 'rotate-180' : ''}`} aria-hidden />
            </button>
            {dropdown && (
              <div className="absolute inset-x-0 top-full -mt-4 pt-4">
                <div className="border-y border-line bg-white shadow-sheet">
                  <div className="wrap grid grid-cols-4 gap-10 py-9">
                    <CourseLinks />
                    <div className="border-l border-line pl-10">
                      <p>Not sure which course fits? Compare them all in one place.</p>
                      <Link to="/courses" className="link mt-3 inline-block">See all courses</Link>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <ScholarshipMenu pathname={pathname} />
          {/* Between 1024 and 1280 px the last links move into the menu, so nothing wraps. */}
          {links.map((l, i) => <NavLink key={l.to} to={l.to} className={(s) => `${linkClass(s)} ${i > 0 ? 'max-xl:hidden' : ''}`}>{l.label}</NavLink>)}
        </div>

        <div className="flex items-center gap-2">
          <Link to={account.to} className="btn hidden !px-4 text-navy hover:text-royal sm:inline-flex lg:max-xl:hidden">{account.label}</Link>
          <button type="button" className="btn btn-primary max-sm:!hidden" onClick={() => enquire()}>Enquire Now</button>
          <button type="button" aria-label={menu ? 'Close menu' : 'Open menu'} aria-expanded={menu} onClick={() => setMenu((m) => !m)} className="-mr-2 grid size-11 place-items-center rounded-md text-navy xl:hidden">
            {menu ? <X /> : <Menu />}
          </button>
        </div>
      </nav>

      {menu && (
        <div className="fixed inset-x-0 top-[77px] bottom-0 overflow-y-auto bg-white xl:hidden">
          <div className="wrap flex flex-col gap-8 py-8">
            <ul className="divide-y divide-line border-y border-line text-lg font-medium">
              {[{ to: '/', label: 'Home' }, { to: '/courses', label: 'All courses' }, { to: '/usat', label: 'Scholarships: USAT' }, ...links, { to: '/why-udvexa', label: 'Why Udvexa' }].map((l) => (
                <li key={l.to}><NavLink to={l.to} end className={({ isActive }) => `flex items-center gap-2 py-3.5 ${isActive ? 'text-royal' : 'text-navy'}`}>{l.label}{l.to === '/usat' && <New />}</NavLink></li>
              ))}
            </ul>
            <div className="grid gap-8 sm:grid-cols-3"><CourseLinks /></div>
            <div className="grid gap-3 sm:hidden">
              <button type="button" className="btn btn-primary" onClick={() => { setMenu(false); enquire(); }}>Enquire Now</button>
              <Link to={account.to} className="btn btn-outline">{account.label}</Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
