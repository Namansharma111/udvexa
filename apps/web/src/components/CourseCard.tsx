import { CalendarDays, ChevronRight, Clock, MonitorSmartphone, Users, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CourseWithCategory } from '@udvexa/shared';
import { goalFor } from '@/config/goals';
import { useEnquiry } from '@/context/EnquiryContext';
import { coursePath, courseDates, discountOf, rupees } from '@/utils/format';
import { BrochureButton, ShareButton } from './CourseActions';
import { DemoTag } from './ui/DemoTag';
import { Sticker } from './ui/Sticker';

const Chip = ({ icon: Icon, children }: { icon: LucideIcon; children: string }) => (
  <li className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-[0.9375rem] text-ink"><Icon className="size-4 shrink-0 text-muted" aria-hidden />{children}</li>
);

/** Stickers for the target year and, if it has one, the badge. */
export function CourseStickers({ course }: { course: CourseWithCategory }) {
  const badge = course.badge || (course.isPopular ? 'Popular' : '');
  return (
    <>
      {course.targetLabel && <Sticker colour={goalFor(course.category).accent} className="-rotate-2">{course.targetLabel}</Sticker>}
      {badge && <Sticker colour="#334155" className="rotate-1">{badge}</Sticker>}
    </>
  );
}

export function CourseCard({ course }: { course: CourseWithCategory }) {
  const enquire = useEnquiry();
  const { price, originalPrice, registrationFee, isDemo } = course.pricing;
  const off = discountOf(course.pricing);
  const dates = courseDates(course);
  const demo = [isDemo && 'fee', course.scheduleIsDemo && 'dates'].filter(Boolean).join(' and ');
  return (
    <article className="group flex h-full flex-col rounded-3xl border border-line bg-white p-5 shadow-card transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-1.5 hover:shadow-goal sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap gap-2 pt-1"><CourseStickers course={course} /></div>
        <ShareButton course={course} />
      </div>
      <h3 className="mt-4 text-[1.5rem]"><Link to={coursePath(course)} className="hover:text-royal">{course.title}</Link></h3>
      <ul className="mt-4 flex flex-wrap gap-2 border-t border-dashed border-slate-300 pt-4" aria-label="Course details">
        {dates && <Chip icon={CalendarDays}>{dates}</Chip>}
        <Chip icon={Users}>{course.classLevel}</Chip>
        {course.scheduleSummary && <Chip icon={Clock}>{course.scheduleSummary}</Chip>}
        <Chip icon={MonitorSmartphone}>{course.modes.join(' or ')}</Chip>
      </ul>
      <div className="mt-auto pt-4">
        <div className="flex items-end justify-between gap-3 border-t border-dashed border-slate-300 pt-4">
          <div>
            <p className="text-[0.9375rem] text-muted">{price ? 'Course fee' : 'Fee'}{off > 0 && <span className="ml-2 font-medium text-success">{off}% off</span>}</p>
            <p className="flex flex-wrap items-baseline gap-x-2"><span className="text-[1.625rem] leading-tight font-bold text-navy">{price ? rupees(price) : 'Ask us'}</span>{off > 0 && <s className="text-muted">{rupees(originalPrice)}</s>}</p>
            {registrationFee > 0 && <p className="text-[0.9375rem] text-muted">Registration {rupees(registrationFee)}</p>}
          </div>
          <BrochureButton course={course} className="btn !min-h-11 !rounded-lg bg-slate-100 !px-4 text-navy hover:bg-slate-200" />
        </div>
        {demo && <p className="mt-3"><DemoTag>Demo {demo}</DemoTag></p>}
        <button type="button" className="btn btn-primary btn-go mt-4 w-full !rounded-xl" onClick={() => enquire({ type: 'enrol', course: course.title })} aria-label={`Enrol now in ${course.title}`}>Enrol Now<ChevronRight className="size-[18px]" aria-hidden /></button>
        <Link to={coursePath(course)} aria-label={`View ${course.title} details`} className="btn-go mt-2 flex min-h-11 items-center justify-center gap-1.5 font-medium text-navy hover:text-royal">View course details<ChevronRight className="size-[18px]" aria-hidden /></Link>
      </div>
    </article>
  );
}
