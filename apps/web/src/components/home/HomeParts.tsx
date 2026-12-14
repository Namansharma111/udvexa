import { MonitorPlay, Radio } from 'lucide-react';
import { images } from '@/config/images';
import { useEnquiry } from '@/context/EnquiryContext';
import { EnquiryForm } from '../EnquiryForm';
import { ImageReveal } from '../motion';
import { Photo } from '../ui/Photo';

export function ClassModes() {
  const modes = [
    { icon: Radio, title: 'Live classes', image: images.liveClass, text: 'Teachers solve problems with you and stop when you have a question. Revision and doubt sessions follow the same way.' },
    { icon: MonitorPlay, title: 'Recorded classes', image: images.recordedClass, text: 'Missed a day, or want to hear it again? Watch the recording at your own pace, as often as you need.' },
  ];
  return (
    <div className="grid gap-x-10 gap-y-12 md:grid-cols-[1.35fr_1fr]">
      {modes.map(({ icon: Icon, title, image, text }) => (
        <article key={title}>
          <ImageReveal className="rounded-md"><Photo image={image} className="h-64 w-full sm:h-80 lg:h-[26rem]" /></ImageReveal>
          <h3 className="mt-6 flex items-center gap-3 text-2xl"><Icon className="size-6 text-royal" strokeWidth={1.75} aria-hidden />{title}</h3>
          <p className="mt-2 max-w-[52ch] text-lg">{text}</p>
        </article>
      ))}
    </div>
  );
}

export function AdmissionSection({ heading, text }: { heading: string; text: string }) {
  const enquire = useEnquiry();
  return (
    <section id="admission" aria-labelledby="admission-heading" className="relative border-t border-line bg-mist">
      <div className="wrap section grid items-start gap-x-16 gap-y-10 lg:grid-cols-[1fr_1.25fr]">
        <div>
          <h2 id="admission-heading" className="h-section">{heading}</h2>
          <p className="mt-4 max-w-[42ch] text-lg">{text}</p>
          <button type="button" className="btn btn-outline mt-7" onClick={() => enquire({ type: 'demo' })}>Book a Free Demo</button>
          <Photo image={images.admission} className="mt-10 hidden aspect-[4/3] w-full rounded-md lg:block" />
        </div>
        <div className="relative rounded-md border border-line bg-white p-6 shadow-sheet sm:p-9">
          <h3 className="mb-6 text-2xl">Admission enquiry</h3>
          <EnquiryForm />
        </div>
      </div>
    </section>
  );
}
