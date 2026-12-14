import type { CSSProperties, ReactNode } from 'react';

/** A thick label that looks stuck on. `colour` should be dark enough for white text. */
export const Sticker = ({ children, colour = '#244fc5', className = '' }: { children: ReactNode; colour?: string; className?: string }) => (
  <span className={`sticker ${className}`} style={{ '--sticker': colour } as CSSProperties}>{children}</span>
);
