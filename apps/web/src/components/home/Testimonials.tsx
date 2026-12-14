import { useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { Testimonial } from '@udvexa/shared';

export function Testimonials({ items }: { items: Testimonial[] }) {
  const [index, setIndex] = useState(0);
  if (!items.length) return null;
  const current = items[index % items.length];
  const go = (step: number) => setIndex((i) => (i + step + items.length) % items.length);
  const arrow = 'grid size-12 place-items-center rounded-full border border-line text-navy transition-colors hover:border-royal hover:text-royal';
  return (
    <section aria-label="Student testimonials" aria-roledescription="carousel" className="grid gap-x-16 gap-y-8 lg:grid-cols-[1fr_2fr]">
      <div>
        <h2 className="h-section">What students and parents say</h2>
        {items.length > 1 && (
          <div className="mt-7 flex items-center gap-3">
            <button type="button" className={arrow} aria-label="Previous testimonial" onClick={() => go(-1)}><ChevronLeft className="size-5" /></button>
            <button type="button" className={arrow} aria-label="Next testimonial" onClick={() => go(1)}><ChevronRight className="size-5" /></button>
            <span className="ml-2 text-muted">{index + 1} of {items.length}</span>
          </div>
        )}
      </div>
      <figure aria-live="polite" className="min-h-64 border-l-[3px] border-royal pl-7 sm:pl-10">
        {current.isDemo && <span className="mb-4 inline-block rounded bg-amber/15 px-2.5 py-1 text-sm font-medium text-[#92400e]">Demo content</span>}
        <blockquote className="max-w-[34ch] text-[clamp(1.375rem,2.4vw,1.875rem)] leading-snug font-medium text-navy sm:max-w-[40ch]">{current.quote}</blockquote>
        <figcaption className="mt-7 flex items-center gap-3">
          {current.image && <img src={current.image} alt="" className="size-12 rounded-full object-cover" loading="lazy" />}
          <span><span className="block font-semibold text-navy">{current.name}</span><span className="text-muted">{current.detail}</span></span>
        </figcaption>
      </figure>
    </section>
  );
}
