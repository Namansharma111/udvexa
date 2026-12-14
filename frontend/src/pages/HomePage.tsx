import { Link } from 'react-router-dom';
import { CourseCard } from '@/components/CourseCard';
import { AdmissionBanner, ResultsWall } from '@/components/home/Banner';
import { CallbackSection } from '@/components/home/CallbackSection';
import { GoalSection } from '@/components/home/GoalSection';
import { HeroSection } from '@/components/home/HeroSection';
import { SectionHeading } from '@/components/ui/Section';
import { CardSkeletons, Loaded } from '@/components/ui/States';
import { useAchievements, useCategories, useCourses, useSite } from '@/hooks/queries';
import { useSeo } from '@/seo/useSeo';
import routes from '@/seo/routes.json';

/** Kept short on purpose: the details live on the course and scholarship pages. */
export function HomePage() {
  const site = useSite();
  const categories = useCategories();
  const courses = useCourses();
  const achievements = useAchievements();

  useSeo({
    ...routes['/'],
    jsonLd: {
      '@type': 'EducationalOrganization', name: 'Udvexa', slogan: 'Rise Beyond Limits', url: 'https://www.udvexa.com',
      email: site.data?.contact.email, sameAs: Object.values(site.data?.social ?? {}).filter(Boolean),
    },
  });

  return (
    <>
      <HeroSection />

      <Loaded query={categories} loading={<div className="wrap section"><CardSkeletons className="md:grid-cols-3" /></div>}>{(cats) => <GoalSection categories={cats} />}</Loaded>

      <section className="wrap section">
        <SectionHeading title="Popular courses" action={<Link to="/courses" className="link">See all courses</Link>} />
        <Loaded query={courses} loading={<CardSkeletons />}>
          {(all) => <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">{all.filter((c) => c.isPopular).slice(0, 3).map((c) => <CourseCard key={c.id} course={c} />)}</div>}
        </Loaded>
      </section>

      <AdmissionBanner />

      {Boolean(achievements.data?.length) && (
        <section className="goal-sky">
          <div className="wrap section text-center">
            <h2 className="h-section mb-12">Results</h2>
            <ResultsWall items={achievements.data!.slice(0, 12)} />
            <Link to="/results" className="btn btn-primary mt-12 !rounded-xl">See all results</Link>
          </div>
        </section>
      )}

      <CallbackSection />
    </>
  );
}
