import { Link } from 'react-router-dom';
import { Atom, Award, ChevronRight, Compass, Dna, type LucideIcon } from 'lucide-react';
import { images } from '@/config/images';
import { useEnquiry } from '@/context/EnquiryContext';
import { useSite } from '@/hooks/queries';
import { Photo } from '../ui/Photo';
import { Skeleton } from '../ui/States';

/** Puts each sentence of the heading on its own line. */
const sentences = (text: string) => text.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) ?? [text];

const shortcuts: { to: string; label: string; icon: LucideIcon; colour: string }[] = [
  { to: '/courses/jee', label: 'JEE', icon: Atom, colour: '#B84A08' },
  { to: '/courses/neet', label: 'NEET', icon: Dna, colour: '#1D5FD1' },
  { to: '/courses/foundation', label: 'Class 6 to 10', icon: Compass, colour: '#157A3A' },
  { to: '/usat', label: 'USAT Scholarship', icon: Award, colour: '#7c3aed' },
];

/** The homepage hero. The photo is `images.hero` in src/config/images.ts. */
export function HeroSection() {
  const site = useSite();
  const enquire = useEnquiry();
  return (
    <section className="hero-warm relative">
      <div className="relative">
        <div className="wrap relative z-10 pt-12 pb-6 lg:pt-20 lg:pb-36">
          <div className="lg:max-w-[46%]">
          {site.data ? (
            <>
              <h1 className="text-[clamp(2.75rem,5.6vw,4.75rem)] !leading-[1.03]">{sentences(site.data.hero.heading).map((s, i) => <span key={s} className={`block ${i === 1 ? 'text-royal' : ''}`}>{s}</span>)}</h1>
              <p className="mt-6 max-w-[46ch] text-xl leading-relaxed">{site.data.hero.text}</p>
            </>
          ) : <div className="space-y-4"><Skeleton className="h-16 w-4/5" /><Skeleton className="h-16 w-full" /><Skeleton className="mt-8 h-20" /></div>}
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/courses" className="btn btn-primary btn-go !rounded-full !px-7">Explore Courses<ChevronRight className="size-[18px]" aria-hidden /></Link>
            <button type="button" className="btn !rounded-full border border-navy/20 bg-white !px-7 text-navy hover:border-navy" onClick={() => enquire({ type: 'demo' })}>Book a Free Demo</button>
          </div>
          </div>
        </div>
        {/* On large screens the photo sits in the bottom-right corner, behind the goal cards. */}
        <div className="hero-photo lg:absolute lg:right-0 lg:bottom-0 lg:w-[56vw] lg:max-w-[1040px]">
          <Photo image={images.hero} eager sizes="(min-width: 1024px) 56vw, 100vw" className="aspect-[1120/623] w-full" />
        </div>
      </div>
      <nav aria-label="Choose your goal" className="wrap relative z-10 -mt-8 pb-12 lg:-mt-20">
        <ul className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4 lg:gap-5">
          {shortcuts.map(({ to, label, icon: Icon, colour }) => (
            <li key={to}>
              <Link to={to} className="group flex min-h-[4.75rem] items-center gap-3 rounded-2xl bg-white p-3 shadow-goal transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-goal-lift sm:gap-4 sm:p-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl text-white sm:size-12" style={{ background: colour }}><Icon className="size-6" strokeWidth={1.75} aria-hidden /></span>
                <span className="min-w-0 text-[1.0625rem] leading-tight font-semibold text-navy sm:text-lg">{label}</span>
                <span aria-hidden className="ml-auto grid size-7 shrink-0 place-items-center rounded-full bg-navy text-white transition-transform group-hover:translate-x-0.5 max-sm:hidden"><ChevronRight className="size-4" /></span>
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </section>
  );
}
