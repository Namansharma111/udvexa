import { Link } from 'react-router-dom';
import { useCategories, useSite } from '@/hooks/queries';
import { Logo } from './Logo';
import { SocialLinks } from './SocialLinks';

const Column = ({ title, links }: { title: string; links: { to: string; label: string }[] }) => (
  <div>
    <h2 className="!text-lg !font-semibold text-white" style={{ fontStretch: '100%' }}>{title}</h2>
    <ul className="mt-3 space-y-1">
      {links.map((l) => <li key={l.to}><Link to={l.to} className="inline-block py-1 hover:text-white hover:underline">{l.label}</Link></li>)}
    </ul>
  </div>
);

export function Footer() {
  const site = useSite().data;
  const categories = useCategories().data ?? [];
  return (
    <footer className="bg-navy text-slate-200">
      <div className="wrap grid gap-x-10 gap-y-12 py-16 sm:grid-cols-2 lg:grid-cols-[1.6fr_1fr_1fr_1.3fr]">
        <div>
          <Logo white tagline className="h-[68px]" />
          <p className="mt-6 max-w-[34ch]">Courses for JEE, NEET and Foundation students.</p>
          {site && <div className="mt-6"><SocialLinks social={site.social} dark /></div>}
        </div>
        <Column title="Courses" links={[...categories.map((c) => ({ to: `/courses/${c.slug}`, label: c.name })), { to: '/courses', label: 'All courses' }]} />
        <Column title="Udvexa" links={[{ to: '/about', label: 'About us' }, { to: '/why-udvexa', label: 'Why Udvexa' }, { to: '/faculty', label: 'Our faculty' }, { to: '/results', label: 'Results' }, { to: '/usat', label: 'USAT scholarship test' }, { to: '/blog', label: 'Blog' }]} />
        <div>
          <h2 className="!text-lg !font-semibold text-white" style={{ fontStretch: '100%' }}>Contact</h2>
          {site && (
            <ul className="mt-3 space-y-1">
              {[site.contact.email, site.contact.altEmail].filter(Boolean).map((e) => <li key={e}><a href={`mailto:${e}`} className="inline-block py-1 hover:text-white hover:underline">{e}</a></li>)}
              {site.contact.phone && <li><a href={`tel:${site.contact.phone.replace(/\s/g, '')}`} className="inline-block py-1 hover:text-white hover:underline">{site.contact.phone}</a></li>}
              {site.contact.address && <li className="py-1 whitespace-pre-line">{site.contact.address}</li>}
              <li><a href="https://www.udvexa.com" className="inline-block py-1 hover:text-white hover:underline">www.udvexa.com</a></li>
              <li><a href="https://www.udvexa.in" className="inline-block py-1 hover:text-white hover:underline">www.udvexa.in</a></li>
            </ul>
          )}
        </div>
      </div>
      <div className="border-t border-white/15">
        <div className="wrap flex flex-wrap justify-between gap-x-8 gap-y-2 py-6 text-[0.9375rem] text-slate-300">
          <p>© {new Date().getFullYear()} Udvexa. All rights reserved.</p>
          <p className="flex gap-6"><Link to="/privacy-policy" className="hover:text-white hover:underline">Privacy policy</Link><Link to="/terms" className="hover:text-white hover:underline">Terms and conditions</Link></p>
        </div>
      </div>
    </footer>
  );
}
