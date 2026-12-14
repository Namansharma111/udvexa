import type { Faculty } from '@udvexa/shared';
import { facultyImage } from '@/config/images';
import { DemoTag } from './ui/DemoTag';
import { Photo } from './ui/Photo';

export function FacultyCard({ person: f, compact }: { person: Faculty; compact?: boolean }) {
  return (
    <article className="group">
      <div className="relative overflow-hidden rounded-md bg-tint">
        <Photo
          image={facultyImage(f)} sizes="(min-width: 1024px) 25vw, 50vw"
          className="aspect-[10/11] w-full transition-transform duration-500 group-hover:scale-[1.03]"
          fallback={<div aria-hidden className="grid size-full place-items-center text-6xl font-bold text-royal/30">{f.name.charAt(0)}</div>}
        />
        {f.isDemo && <span className="absolute top-3 left-3"><DemoTag>Demo profile</DemoTag></span>}
      </div>
      <p className="mt-4 font-semibold text-royal">{f.subject}</p>
      <h3 className="text-[1.375rem]">{f.name}</h3>
      <dl className="mt-2 text-[0.9375rem] text-muted">
        {f.qualification && <div><dt className="sr-only">Qualification</dt><dd>{f.qualification}</dd></div>}
        {f.experience && <div><dt className="sr-only">Experience</dt><dd>{f.experience}</dd></div>}
      </dl>
      {!compact && f.bio && <p className="mt-3">{f.bio}</p>}
    </article>
  );
}
