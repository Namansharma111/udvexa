import { Check } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { CourseCard } from '@/components/CourseCard';
import { FinalCta } from '@/components/home/Sections';
import { Plate } from '@/components/art/Plate';
import { Breadcrumbs, PageHeader, SectionHeading } from '@/components/ui/Section';
import { CardSkeletons, Loaded, Notice, PageSpinner, ErrorNotice } from '@/components/ui/States';
import { GoalSwitch } from '@/components/home/GoalSection';
import { ImageReveal, Reveal } from '@/components/motion';
import { Photo } from '@/components/ui/Photo';
import { categoryImage } from '@/config/images';
import { useEnquiry } from '@/context/EnquiryContext';
import { useCategories, useCourses, useSite } from '@/hooks/queries';
import { useSeo } from '@/seo/useSeo';
import { NotFoundPage } from './InfoPages';

const grid = 'grid gap-6 md:grid-cols-2 lg:grid-cols-3';
const Paragraphs = ({ text }: { text: string }) => <div className="max-w-[66ch] space-y-4 text-lg leading-relaxed">{text.split(/\n\s*\n/).map((p) => <p key={p}>{p}</p>)}</div>;
const Ticks = ({ items }: { items: string[] }) => (
  <ul className="space-y-3">
    {items.map((i) => <li key={i} className="flex gap-3"><Check className="mt-1 size-[18px] shrink-0 text-royal" strokeWidth={2.5} aria-hidden />{i}</li>)}
  </ul>
);

export function CoursesPage() {
  useSeo('/courses');
  const categories = useCategories();
  const courses = useCourses();
  return (
    <>
      <PageHeader title="All courses" text="Find the programme for your class and goal. Each page lists what is taught, how it is tested and who it suits." crumbs={[{ label: 'Courses' }]}>
        {categories.data && (
          <nav aria-label="Course categories" className="mt-7 flex flex-wrap gap-2">
            {categories.data.map((c) => <a key={c.id} href={`#${c.slug}`} className="btn btn-outline btn-sm">{c.name}</a>)}
          </nav>
        )}
      </PageHeader>
      <div className="wrap space-y-20 pb-28">
        <Loaded query={categories}>
          {(cats) => cats.map((cat) => {
            const items = courses.data?.filter((c) => c.category?.slug === cat.slug);
            return (
              <section key={cat.id} id={cat.slug} className="border-t border-line pt-12">
                <SectionHeading title={cat.name} text={cat.tagline} action={<Link className="link" to={`/courses/${cat.slug}`}>About {cat.name}</Link>} />
                {courses.isError ? <ErrorNotice error={courses.error} retry={courses.refetch} /> : items ? <div className={grid}>{items.map((c) => <CourseCard key={c.id} course={c} />)}</div> : <CardSkeletons />}
              </section>
            );
          })}
        </Loaded>
      </div>
    </>
  );
}

export function CategoryPage() {
  const { category: slug } = useParams();
  const categories = useCategories();
  const courses = useCourses();
  const site = useSite();
  const enquire = useEnquiry();
  const category = categories.data?.find((c) => c.slug === slug);
  useSeo({ title: category && `${category.name} | Udvexa`, description: category?.tagline, image: category?.image });

  if (categories.isPending) return <PageSpinner />;
  if (categories.isError) return <div className="wrap section"><ErrorNotice error={categories.error} retry={categories.refetch} /></div>;
  if (!category) return <NotFoundPage />;
  return (
    <>
      <header className="goal-sky">
        <div className="wrap pt-10 pb-14 lg:pt-12">
          <Breadcrumbs items={[{ label: 'Courses', to: '/courses' }, { label: category.name }]} />
          <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-6">
            <div>
              <h1 className="h-page">{category.name}</h1>
              <p className="mt-4 max-w-[52ch] text-xl leading-relaxed">{category.tagline}</p>
            </div>
            <GoalSwitch categories={categories.data} current={category.slug} />
          </div>
        </div>
      </header>
      <section aria-label={`${category.name} courses`} className="wrap pb-[clamp(4rem,8vw,7rem)]">
        <Loaded query={courses}>
          {(all) => {
            const items = all.filter((c) => c.category?.slug === slug);
            return items.length ? <div className={grid}>{items.map((c, i) => <Reveal key={c.id} delay={i * 0.08} className="h-full"><CourseCard course={c} /></Reveal>)}</div> : <Notice title="Courses are on the way">Send us an enquiry and we will tell you when they open.</Notice>;
          }}
        </Loaded>
      </section>
      <section className="border-t border-line">
        <div className="wrap section grid items-center gap-x-16 gap-y-10 lg:grid-cols-[1.2fr_1fr]">
          <div>
            <h2 className="h-section mb-6">About {category.name}</h2>
            <Paragraphs text={category.description} />
            {category.highlights.length > 0 && <div className="mt-8"><Ticks items={category.highlights} /></div>}
            <button type="button" className="btn btn-outline mt-9" onClick={() => enquire({ type: 'demo' })}>Book a Free Demo</button>
          </div>
          <ImageReveal className="rounded-2xl"><Photo image={categoryImage(category)} className="aspect-[4/3] w-full" fallback={<Plate artwork={category.artwork} />} /></ImageReveal>
        </div>
      </section>
      {site.data && <section className="wrap pb-24"><FinalCta cta={site.data.cta} /></section>}
    </>
  );
}

