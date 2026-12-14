import { Link } from 'react-router-dom';
import type { Category } from '@udvexa/shared';
import { byGoal, goalFor } from '@/config/goals';
import { images } from '@/config/images';
import { Reveal } from '../motion';
import { Photo } from '../ui/Photo';
import { Sticker } from '../ui/Sticker';

function GoalCard({ category, delay }: { category: Category; delay: number }) {
  const goal = goalFor(category);
  return (
    <Reveal delay={delay} className="h-full">
      <Link to={`/courses/${category.slug}`} aria-label={`${goal.line.join(' ')}: see ${category.name} courses`} className="group relative block rounded-[30px] bg-white p-2 shadow-goal transition-[transform,box-shadow] duration-300 ease-out hover:-translate-y-2 hover:shadow-goal-lift active:translate-y-0">
        <div className="goal-grid relative aspect-[6/5] overflow-hidden rounded-[24px]" style={{ backgroundColor: goal.colour }}>
          <div className="absolute inset-x-[17%] top-[9%] bottom-0 overflow-hidden rounded-t-full border-[6px] border-b-0 border-white bg-white">
            <Photo image={images.goals[category.slug] ?? images.categories[category.slug]} sizes="(min-width: 768px) 30vw, 90vw" className="size-full grayscale transition-transform duration-700 ease-out group-hover:scale-[1.06]" />
          </div>
        </div>
        <p className="py-4 text-center text-[1.375rem] text-muted">{goal.line[0]} <strong className="font-bold text-navy">{goal.line[1]}</strong></p>
        <span className="sway absolute -top-4 -left-1 sm:-left-3"><Sticker colour={goal.accent} className="!px-4 !py-1.5 !text-[1.5rem] transition-transform duration-300 group-hover:scale-105">{goal.sticker}</Sticker></span>
      </Link>
    </Reveal>
  );
}

export function GoalSection({ categories }: { categories: Category[] }) {
  return (
    <section id="goals" aria-labelledby="goals-title" className="goal-sky">
      <div className="wrap section">
        <div className="mb-14 text-center">
          <h2 id="goals-title" className="flex flex-wrap items-center justify-center gap-x-4 gap-y-3 text-[clamp(2.375rem,5vw,3.75rem)]">Choose Your <Sticker className="!rounded-xl !px-5 !py-1 !text-[1em] -rotate-2">Goal</Sticker></h2>
          <p className="mx-auto mt-5 max-w-[46ch] text-xl">Start your journey towards your dream career with Udvexa.</p>
        </div>
        <div className="mx-auto grid max-w-md gap-x-8 gap-y-12 md:max-w-none md:grid-cols-3">
          {byGoal(categories).map((c, i) => <GoalCard key={c.id} category={c} delay={i * 0.12} />)}
        </div>
      </div>
    </section>
  );
}

/** Switches between goals on a goal's own page. */
export function GoalSwitch({ categories, current }: { categories: Category[]; current: string }) {
  return (
    <nav aria-label="Choose your goal" className="flex flex-wrap gap-2">
      {byGoal(categories).map((c) => {
        const active = c.slug === current;
        return <Link key={c.id} to={`/courses/${c.slug}`} aria-current={active ? 'page' : undefined} className={`btn btn-sm border ${active ? 'border-navy bg-navy text-white' : 'border-slate-300 bg-white text-navy hover:border-navy'}`}>{goalFor(c).sticker}</Link>;
      })}
    </nav>
  );
}
