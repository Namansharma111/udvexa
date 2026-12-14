import { BookOpenCheck, CalendarRange, ChartNoAxesColumnIncreasing, ClipboardCheck, Compass, Files, GraduationCap, Lightbulb, MessagesSquare, PencilRuler, UserRoundCheck } from 'lucide-react';
import type { SiteContent } from '@udvexa/shared';
import { useEnquiry } from '@/context/EnquiryContext';
import { images } from '@/config/images';
import { DrawAcross } from '../motion';
import { Photo } from '../ui/Photo';

type Points = SiteContent['highlights'];

const highlightIcons = [GraduationCap, CalendarRange, PencilRuler, Lightbulb, MessagesSquare, Compass];
export function Highlights({ items }: { items: Points }) {
  return (
    <ul className="grid gap-x-8 gap-y-7 border-y border-line py-9 sm:grid-cols-2 lg:grid-cols-5">
      {items.map((h, i) => {
        const Icon = highlightIcons[i % highlightIcons.length];
        return (
          <li key={h.title}>
            <Icon className="mb-3 size-6 text-royal" strokeWidth={1.75} aria-hidden />
            <p className="text-lg font-semibold text-navy">{h.title}</p>
            <p className="mt-0.5 text-muted">{h.text}</p>
          </li>
        );
      })}
    </ul>
  );
}

const whyIcons = [GraduationCap, Lightbulb, CalendarRange, ClipboardCheck, MessagesSquare, ChartNoAxesColumnIncreasing, UserRoundCheck, Files, BookOpenCheck];
export function WhyGrid({ items }: { items: Points }) {
  return (
    <ul className="grid gap-x-10 sm:grid-cols-2">
      {items.map((w, i) => {
        const Icon = whyIcons[i % whyIcons.length];
        return (
          <li key={w.title} className="flex gap-4 border-t border-line py-6">
            <Icon className="mt-0.5 size-6 shrink-0 text-royal" strokeWidth={1.75} aria-hidden />
            <div><h3 className="!text-xl">{w.title}</h3><p className="mt-1.5 text-muted">{w.text}</p></div>
          </li>
        );
      })}
    </ul>
  );
}

/** The learning journey as one rising curve. It becomes a plain vertical line on small screens. */
export function LearningPath({ steps }: { steps: Points }) {
  const n = steps.length;
  const height = 190;
  const yAt = (t: number) => height - 8 - t ** 1.5 * (height - 16);
  const curve = Array.from({ length: 61 }, (_, i) => `${i ? 'L' : 'M'}${(i / 60) * 100} ${yAt(i / 60)}`).join('');
  return (
    <>
      <div className="hidden lg:block">
        <div style={{ marginRight: `${100 / n}%` }}><div className="relative" style={{ height }}><DrawAcross className="absolute inset-0">
          <svg viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" fill="none" aria-hidden>
            <path d={curve} stroke="#244FC5" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
            {steps.map((s, i) => <path key={s.title} d={`M${(i / (n - 1)) * 100} ${yAt(i / (n - 1))}V${height + 12}`} stroke="#E5E7EB" strokeWidth="1" vectorEffect="non-scaling-stroke" />)}
          </svg>
          {steps.map((s, i) => {
            const last = i === n - 1;
            return <span key={s.title} aria-hidden className={`absolute size-[18px] -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] ${last ? 'border-amber bg-amber' : 'border-royal bg-white'}`} style={{ left: `${(i / (n - 1)) * 100}%`, top: yAt(i / (n - 1)) }} />;
          })}
        </DrawAcross></div></div>
        <ol className="mt-5 flex">
          {steps.map((s) => <li key={s.title} className="flex-1 pr-6"><h3 className="text-2xl">{s.title}</h3><p className="mt-1.5 text-muted">{s.text}</p></li>)}
        </ol>
      </div>
      <ol className="lg:hidden">
        {steps.map((s, i) => (
          <li key={s.title} className={`relative pl-9 ${i < n - 1 ? 'pb-8' : ''}`}>
            {i < n - 1 && <span aria-hidden className="absolute top-3 -bottom-3 left-2 w-0.5 bg-royal" />}
            <span aria-hidden className={`absolute top-1.5 left-0 size-[18px] rounded-full border-[3px] ${i === n - 1 ? 'border-amber bg-amber' : 'border-royal bg-white'}`} />
            <h3 className="text-2xl">{s.title}</h3><p className="mt-1 text-muted">{s.text}</p>
          </li>
        ))}
      </ol>
    </>
  );
}

export function FinalCta({ cta }: { cta: SiteContent['cta'] }) {
  const enquire = useEnquiry();
  return (
    <div className="grid overflow-hidden rounded-md bg-navy md:grid-cols-[1.4fr_1fr]">
      <div className="px-7 py-14 sm:px-14 lg:py-20">
        <h2 className="h-section !text-white">{cta.heading}</h2>
        <p className="mt-4 max-w-[44ch] text-lg text-slate-200">{cta.text}</p>
        <button type="button" className="btn mt-8 bg-white text-navy hover:bg-tint" onClick={() => enquire()}>Enquire Now</button>
      </div>
      <div className="relative min-h-56"><Photo image={images.cta} className="absolute inset-0 size-full" /></div>
    </div>
  );
}
