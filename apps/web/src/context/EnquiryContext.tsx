import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { EnrolForm } from '@/components/EnrolForm';
import { EnquiryForm } from '@/components/EnquiryForm';
import { Modal } from '@/components/ui/Modal';

interface Request { type: 'enquiry' | 'demo' | 'enrol'; course?: string }
const Context = createContext<(request?: Partial<Request>) => void>(() => {});
/** Opens the enquiry form from anywhere on the site. */
export const useEnquiry = () => use(Context);

export function EnquiryProvider({ children }: { children: ReactNode }) {
  const [request, setRequest] = useState<Request | null>(null);
  const open = useCallback((r: Partial<Request> = {}) => setRequest({ type: 'enquiry', ...r }), []);
  const demo = request?.type === 'demo';
  const enrol = request?.type === 'enrol';
  return (
    <Context value={open}>
      {children}
      <Modal
        open={Boolean(request)}
        onClose={() => setRequest(null)}
        wide={enrol}
        title={enrol ? `Enrol in ${request?.course ?? 'a course'}` : demo ? 'Book a free demo' : 'Enquire now'}
        description={enrol ? undefined : demo ? 'Tell us your class and course. We will call to arrange a time.' : 'Share a few details and our team will call you back.'}
      >
        {request?.type === 'enrol' ? <EnrolForm course={request.course} onDone={() => setRequest(null)} /> : request && <EnquiryForm type={request.type} course={request.course} onDone={() => setRequest(null)} />}
      </Modal>
    </Context>
  );
}
