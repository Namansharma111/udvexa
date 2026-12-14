import { useRef, type ReactNode } from 'react';
import { domAnimation, LazyMotion, MotionConfig, useInView, useReducedMotion } from 'motion/react';
import * as m from 'motion/react-m';

const ease = [0.22, 1, 0.36, 1] as const;

export const MotionProvider = ({ children }: { children: ReactNode }) => (
  <LazyMotion features={domAnimation} strict><MotionConfig reducedMotion="user">{children}</MotionConfig></LazyMotion>
);

interface Props { children?: ReactNode; className?: string; delay?: number }

function useReveal(amount: number) {
  const ref = useRef<HTMLDivElement>(null);
  const seen = useInView(ref, { once: true, amount });
  const still = useReducedMotion();
  return { ref, shown: still || seen, still };
}

/** Rises gently into place the first time it is seen. */
export function Reveal({ children, className, delay = 0 }: Props) {
  const { ref, shown, still } = useReveal(0.15);
  return <m.div ref={ref} className={className} initial={still ? false : { opacity: 0, y: 22 }} animate={shown ? { opacity: 1, y: 0 } : undefined} transition={{ duration: 0.6, ease, delay }}>{children}</m.div>;
}

/** Uncovers a photograph from top to bottom. A sliver stays visible so the browser still preloads lazy images. */
export function ImageReveal({ children, className = '', delay = 0 }: Props) {
  const { ref, shown, still } = useReveal(0.15);
  return (
    <div ref={ref} className={`overflow-hidden ${className}`}>
      <m.div className="size-full" initial={still ? false : { clipPath: 'inset(0% 0% 98% 0%)', scale: 1.06 }} animate={shown ? { clipPath: 'inset(0% 0% 0% 0%)', scale: 1 } : undefined} transition={{ duration: 0.9, ease, delay }}>{children}</m.div>
    </div>
  );
}

/** Draws its contents from left to right, as if by hand. */
export function DrawAcross({ children, className }: Props) {
  const { ref, shown, still } = useReveal(0.5);
  return (
    <div ref={ref} className={className}>
      <m.div className="absolute inset-0" initial={still ? false : { clipPath: 'inset(-24px 102% -24px -24px)' }} animate={shown ? { clipPath: 'inset(-24px -24px -24px -24px)' } : undefined} transition={{ duration: 1.5, ease: 'easeInOut' }}>{children}</m.div>
    </div>
  );
}

/** A slow, continuous drift for decorative objects. */
export function Float({ children, className, delay = 0 }: Props) {
  const still = useReducedMotion();
  return <m.div aria-hidden className={className} animate={still ? undefined : { y: [0, -9, 0] }} transition={{ duration: 5.5, repeat: Infinity, ease: 'easeInOut', delay }}>{children}</m.div>;
}
