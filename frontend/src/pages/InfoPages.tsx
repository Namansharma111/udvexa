import Markdown from 'react-markdown';
import { Mail, MapPin, MessageCircle, Phone, Clock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { EnquiryForm } from '@/components/EnquiryForm';
import { SocialLinks } from '@/components/SocialLinks';
import { FacultyCard } from '@/components/FacultyCard';
import { ImageReveal } from '@/components/motion';
import { Photo } from '@/components/ui/Photo';
import { images } from '@/config/images';
import { ResultsWall } from '@/components/home/Banner';
import { FinalCta, LearningPath, WhyGrid } from '@/components/home/Sections';
import { PageHeader, SectionHeading } from '@/components/ui/Section';
import { Loaded, Notice, PageSpinner } from '@/components/ui/States';
import { useEnquiry } from '@/context/EnquiryContext';
import { useAchievements, useFaculty, useSite } from '@/hooks/queries';
import { useSeo } from '@/seo/useSeo';
import { whatsappLink } from '@/utils/format';

export function AboutPage() {
  useSeo('/about');
  const site = useSite();
  return (
    <>
      <PageHeader title="Helping students understand, not just prepare" crumbs={[{ label: 'About us' }]} />
      <Loaded query={site} loading={<PageSpinner />}>
        {(s) => (
          <>
            <div className="wrap grid gap-x-16 gap-y-12 pb-24 lg:grid-cols-[1.4fr_1fr]">
              <div className="prose text-lg"><Markdown>{s.pages.about}</Markdown></div>
              <div className="grid content-start gap-5">
                <ImageReveal className="rounded-md"><Photo image={images.aboutMain} className="aspect-[4/3] w-full" /></ImageReveal>
                <ImageReveal className="rounded-md"><Photo image={images.aboutSecond} className="aspect-[16/10] w-full" /></ImageReveal>
              </div>
            </div>
            <section className="wrap pb-24"><FinalCta cta={s.cta} /></section>
          </>
        )}
      </Loaded>
    </>
  );
}

export function WhyPage() {
  useSeo('/why-udvexa');
  const site = useSite();
  return (
    <>
      <PageHeader title="Why students choose Udvexa" text="Good preparation is a system: clear teaching, steady practice, honest testing and someone to guide you through it." crumbs={[{ label: 'Why Udvexa' }]} />
      <Loaded query={site} loading={<PageSpinner />}>
        {(s) => (
          <>
            <section className="wrap grid gap-x-16 gap-y-10 pb-24 lg:grid-cols-[1.35fr_1fr]"><WhyGrid items={s.whyUdvexa} /><ImageReveal className="rounded-md max-lg:h-72"><Photo image={images.why} className="size-full" /></ImageReveal></section>
            <section className="bg-mist"><div className="wrap section"><SectionHeading title="Our learning approach" text="Every chapter goes through the same five steps, and each round starts a little higher." /><LearningPath steps={s.approach} /></div></section>
            <section className="wrap section"><FinalCta cta={s.cta} /></section>
          </>
        )}
      </Loaded>
    </>
  );
}

export function ResultsPage() {
  useSeo('/results');
  const query = useAchievements();
  return (
    <>
      <PageHeader title="Results and achievements" text="We publish a result only after it has been verified with the student." crumbs={[{ label: 'Results' }]} />
      <div className="wrap pb-28">
        <Loaded query={query}>
          {(items) => items.length ? <div className="pt-8"><ResultsWall items={items} /></div> : <Notice title="Results will be published here">We add each result once it has been verified.</Notice>}
        </Loaded>
      </div>
    </>
  );
}

export function FacultyPage() {
  useSeo('/faculty');
  const query = useFaculty();
  const enquire = useEnquiry();
  return (
    <>
      <PageHeader title="Our faculty" text="The teachers behind every Udvexa class." crumbs={[{ label: 'Our faculty' }]} />
      <div className="wrap pb-28">
        <Loaded query={query}>
          {(items) => items.length === 0 ? (
            <Notice title="Faculty profiles are being added" action={<button type="button" className="btn btn-primary" onClick={() => enquire({ type: 'demo' })}>Book a Free Demo</button>}>The best way to judge a teacher is to sit in their class. Book a demo and see for yourself.</Notice>
          ) : (
            <div className="grid grid-cols-1 gap-x-6 gap-y-12 min-[480px]:grid-cols-2 lg:grid-cols-4">{items.map((f) => <FacultyCard key={f.id} person={f} />)}</div>
          )}
        </Loaded>
      </div>
    </>
  );
}

export function ContactPage() {
  useSeo('/contact');
  const site = useSite().data;
  const c = site?.contact;
  const rows = c ? [
    { icon: Mail, label: 'Email', body: [c.email, c.altEmail].filter(Boolean).map((e) => <a key={e} href={`mailto:${e}`} className="block hover:text-royal">{e}</a>), show: true },
    { icon: Phone, label: 'Phone', body: <a href={`tel:${c.phone.replace(/\s/g, '')}`} className="hover:text-royal">{c.phone}</a>, show: c.phone },
    { icon: MessageCircle, label: 'WhatsApp', body: <a href={whatsappLink(c.whatsapp, 'Hello Udvexa, I have a question.')} target="_blank" rel="noopener noreferrer" className="hover:text-royal">Start a chat</a>, show: c.whatsapp },
    { icon: MapPin, label: 'Address', body: <span className="whitespace-pre-line">{c.address}</span>, show: c.address },
    { icon: Clock, label: 'Hours', body: c.hours, show: c.hours },
  ].filter((r) => r.show) : [];
  return (
    <>
      <PageHeader title="Talk to us" text="Ask about a course, book a demo class, or tell us where you are stuck. We will call you back." crumbs={[{ label: 'Contact' }]} />
      <div className="wrap grid gap-x-20 gap-y-14 pb-28 lg:grid-cols-[1.5fr_1fr]">
        <section aria-label="Enquiry form" className="relative rounded-lg border border-line p-6 shadow-sheet sm:p-9"><EnquiryForm type="contact" /></section>
        <div>
          <dl className="space-y-6">
            {rows.map(({ icon: Icon, label, body }) => (
              <div key={label} className="flex gap-4"><Icon className="mt-1 size-5 shrink-0 text-royal" aria-hidden /><div><dt className="text-muted">{label}</dt><dd className="text-lg font-medium text-navy">{body}</dd></div></div>
            ))}
          </dl>
          {site && <div className="mt-9 border-t border-line pt-8"><p className="mb-3 font-medium text-navy">Follow Udvexa</p><SocialLinks social={site.social} /></div>}
        </div>
      </div>
    </>
  );
}

function LegalPage({ title, field }: { title: string; field: 'privacy' | 'terms' }) {
  const site = useSite();
  return (
    <>
      <PageHeader title={title} crumbs={[{ label: title }]} />
      <div className="wrap pb-28"><Loaded query={site} loading={<PageSpinner />}>{(s) => <div className="prose"><Markdown>{s.pages[field]}</Markdown></div>}</Loaded></div>
    </>
  );
}
export function PrivacyPage() { useSeo('/privacy-policy'); return <LegalPage title="Privacy policy" field="privacy" />; }
export function TermsPage() { useSeo('/terms'); return <LegalPage title="Terms and conditions" field="terms" />; }

export function NotFoundPage() {
  useSeo({ title: 'Page not found | Udvexa', noindex: true });
  return (
    <div className="wrap section">
      <h1 className="h-page">We could not find that page</h1>
      <p className="mt-4 max-w-[50ch] text-xl text-muted">The address may be mistyped, or the page may have moved.</p>
      <div className="mt-8 flex gap-3"><Link to="/courses" className="btn btn-primary">See all courses</Link><Link to="/" className="btn btn-outline">Go to home</Link></div>
    </div>
  );
}
