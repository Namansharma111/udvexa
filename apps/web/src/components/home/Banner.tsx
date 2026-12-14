import { useState } from 'react';
import { ChevronRight, GraduationCap } from 'lucide-react';
import { images } from '@/config/images';
import { useEnquiry } from '@/context/EnquiryContext';
import type { Achievement } from '@udvexa/shared';
import { Float } from '../motion';
import { DemoTag } from '../ui/DemoTag';
import { Photo } from '../ui/Photo';
import { Sticker } from '../ui/Sticker';

export function AdmissionBanner() {
  const enquire = useEnquiry();
  const sheet = 'absolute inset-0 rounded-3xl';
  return (
    <section aria-labelledby="banner-title" className="wrap pb-[clamp(4rem,8vw,7rem)]">
      <div className="goal-grid grid items-center gap-x-10 overflow-hidden rounded-[32px] bg-navy md:grid-cols-[1.25fr_1fr]">
        <div className="px-7 pt-12 pb-4 sm:px-14 md:py-16">
          <p className="text-xl text-sky-200">NEET, JEE and Foundation courses</p>
          <h2 id="banner-title" className="mt-4 text-[clamp(2.25rem,4.5vw,3.5rem)] !text-white">Sit in a class<br /><Sticker colour="#F59E0B" className="mt-3 !rounded-xl !px-4 !py-1 !text-[1em] !text-navy">before you join</Sticker></h2>
          <p className="mt-6 max-w-[40ch] text-lg text-slate-200">Book a free demo, meet a teacher and ask your questions. Then decide.</p>
          <button type="button" className="btn btn-go mt-8 !rounded-xl bg-white text-navy hover:bg-tint" onClick={() => enquire({ type: 'demo' })}>Book a Free Demo<ChevronRight className="size-[18px]" aria-hidden /></button>
        </div>
        <div className="px-14 py-12 sm:px-20 md:px-10">
          <div className="relative mx-auto aspect-[9/10] max-w-[320px]">
            <div aria-hidden className={`${sheet} rotate-6 bg-amber`} /><div aria-hidden className={`${sheet} -rotate-6 bg-white`} />
            <Photo image={images.banner} sizes="320px" className={`${sheet} size-full`} />
            <Float className="absolute -bottom-5 -left-8"><span className="block -rotate-3 rounded-xl bg-white px-4 py-3 font-bold text-navy shadow-goal">Classes 6 to 12<span className="block font-medium text-royal">and droppers</span></span></Float>
          </div>
        </div>
      </div>
    </section>
  );
}

/** Student results, filtered by exam. */
export function ResultsWall({ items }: { items: Achievement[] }) {
  const exams = [...new Set(items.map((i) => i.exam))];
  const [exam, setExam] = useState('');
  const shown = exam ? items.filter((i) => i.exam === exam) : items;
  return (
    <>
      {exams.length > 1 && (
        <div role="group" aria-label="Filter by exam" className="mb-14 flex flex-wrap justify-center gap-2">
          {['', ...exams].map((e) => <button key={e} type="button" aria-pressed={exam === e} onClick={() => setExam(e)} className={`btn btn-sm border ${exam === e ? 'border-navy bg-navy text-white' : 'border-line bg-white text-navy hover:border-navy'}`}>{e || 'All'}</button>)}
        </div>
      )}
      <ul className="flex flex-wrap justify-center gap-x-5 gap-y-12">
        {shown.map((a) => (
          <li key={a.id} className="fade-in w-[calc(50%-0.625rem)] max-w-[12.500rem] rounded-3xl border border-line bg-white px-3 pb-5 text-center shadow-goal">
            <Photo
              image={a.image ? { src: a.image, alt: a.studentName, position: 'center top' } : undefined} sizes="12rem" className="mx-auto -mt-7 aspect-square w-[88%] rounded-2xl border-4 border-white"
              fallback={<div aria-hidden className="grid size-full place-items-center"><GraduationCap className="size-12 text-royal/40" strokeWidth={1.25} /></div>}
            />
            <p className="mt-3 text-lg leading-tight font-bold text-navy">{a.studentName}</p>
            <p className="mt-1 text-royal">{a.result}</p>
            <p className="mt-0.5 text-[0.9375rem] text-muted">{[a.exam, a.year].filter(Boolean).join(' ')}</p>
            {a.isDemo && <p className="mt-2"><DemoTag>Placeholder</DemoTag></p>}
          </li>
        ))}
      </ul>
    </>
  );
}
