import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';

export function SectionHeading({ title, text, action }: { title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div>
        <h2 className="h-section">{title}</h2>
        {text && <p className="mt-3 max-w-[56ch] text-lg text-muted">{text}</p>}
      </div>
      {action}
    </div>
  );
}

export interface Crumb { label: string; to?: string }
export function Breadcrumbs({ items }: { items: Crumb[] }) {
  return (
    <nav aria-label="Breadcrumb" className="mb-6 text-[0.9375rem] text-muted">
      <ol className="flex flex-wrap gap-x-2">
        {[{ label: 'Home', to: '/' }, ...items].map((c, i, all) => (
          <li key={c.label} className="flex gap-2">
            {c.to ? <Link to={c.to} className="hover:text-royal">{c.label}</Link> : <span aria-current="page" className="text-ink">{c.label}</span>}
            {i < all.length - 1 && <span aria-hidden>/</span>}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function PageHeader({ title, text, crumbs, children }: { title: string; text?: string; crumbs: Crumb[]; children?: ReactNode }) {
  return (
    <header className="wrap pt-10 pb-10 lg:pt-14">
      <Breadcrumbs items={crumbs} />
      <h1 className="h-page max-w-[20ch]">{title}</h1>
      {text && <p className="mt-5 max-w-[60ch] text-xl leading-relaxed text-muted">{text}</p>}
      {children}
    </header>
  );
}
