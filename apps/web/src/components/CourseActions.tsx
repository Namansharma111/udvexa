import { useState } from 'react';
import { Download, Share2 } from 'lucide-react';
import type { CourseWithCategory } from '@udvexa/shared';
import { API_URL } from '@/api/client';
import { useEnquiry } from '@/context/EnquiryContext';
import { useToast } from '@/context/ToastContext';
import { coursePath } from '@/utils/format';
import { Modal } from './ui/Modal';

type Course = CourseWithCategory;

/** Downloads the course brochure, or explains that there is not one yet. */
export function BrochureButton({ course, className = 'btn btn-outline', label = 'Brochure' }: { course: Course; className?: string; label?: string }) {
  const [missing, setMissing] = useState(false);
  const enquire = useEnquiry();
  const content = <>{label}<Download className="size-4" aria-hidden /></>;
  if (course.brochure) return <a className={className} href={`${API_URL}/courses/${course.slug}/brochure`} download aria-label={`Download the ${course.title} brochure (PDF)`}>{content}</a>;
  return (
    <>
      <button type="button" className={className} aria-label={`Download the ${course.title} brochure`} onClick={() => setMissing(true)}>{content}</button>
      <Modal open={missing} onClose={() => setMissing(false)} title="Brochure coming soon">
        <p>The {course.title} brochure is not ready yet. Everything we can tell you now is on the course page, or ask us and we will send the brochure when it is done.</p>
        <div className="mt-7 flex flex-wrap gap-3">
          <button type="button" className="btn btn-primary" onClick={() => { setMissing(false); enquire({ course: course.title }); }}>Ask for the brochure</button>
          <button type="button" className="btn btn-outline" onClick={() => setMissing(false)}>Close</button>
        </div>
      </Modal>
    </>
  );
}

export function ShareButton({ course, className = '' }: { course: Course; className?: string }) {
  const toast = useToast();
  const share = async () => {
    const url = window.location.origin + coursePath(course);
    try {
      if (navigator.share) await navigator.share({ title: `${course.title} at Udvexa`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast('Link copied.');
      }
    } catch (error) {
      // Closing the share sheet is not a failure.
      if ((error as Error).name !== 'AbortError') toast('The link could not be copied.', 'error');
    }
  };
  return <button type="button" onClick={share} aria-label={`Share ${course.title}`} className={`grid size-11 shrink-0 place-items-center rounded-lg bg-slate-100 text-navy transition-colors hover:bg-tint hover:text-royal ${className}`}><Share2 className="size-[18px]" /></button>;
}
