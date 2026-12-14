import { Suspense } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { MessageCircle } from 'lucide-react';
import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { PageSpinner } from '@/components/ui/States';
import { EnquiryProvider } from '@/context/EnquiryContext';
import { useSite } from '@/hooks/queries';
import { whatsappLink } from '@/utils/format';

export function PublicLayout() {
  const { pathname } = useLocation();
  const whatsapp = useSite().data?.contact.whatsapp;
  return (
    <EnquiryProvider>
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-white focus:px-4 focus:py-2">Skip to content</a>
      <Navbar />
      <main id="main" tabIndex={-1} className="min-h-[60vh] outline-none"><Suspense fallback={<PageSpinner />}><div key={pathname} className="page-in"><Outlet /></div></Suspense></main>
      <Footer />
      {whatsapp && (
        <a href={whatsappLink(whatsapp, 'Hello Udvexa, I would like to know more about your courses.')} target="_blank" rel="noopener noreferrer" aria-label="Chat with Udvexa on WhatsApp" className="whatsapp fixed right-5 bottom-5 z-30 grid size-14 place-items-center rounded-full bg-[#128C4B] text-white shadow-sheet transition-colors hover:bg-[#0d6f3b]">
          <MessageCircle className="size-6" />
        </a>
      )}
    </EnquiryProvider>
  );
}
