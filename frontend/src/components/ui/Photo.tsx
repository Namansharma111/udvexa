import { useState, type ReactNode } from 'react';
import type { SiteImage } from '@/config/images';
import { LogoIcon } from '../Logo';

const WIDTHS = [400, 700, 1000, 1500];

function sources({ src, face }: SiteImage) {
  if (!src.includes('images.unsplash.com')) return { src };
  const at = (w: number) => `${src}?auto=format&q=75&w=${w}${face ? `&h=${Math.round(w * 1.1)}&fit=facearea&facepad=3.2` : '&fit=max'}`;
  return { src: at(1000), srcSet: WIDTHS.map((w) => `${at(w)} ${w}w`).join(', ') };
}

/** A photograph that fills its box. If it is missing or fails to load, `fallback` is shown instead. */
export function Photo({ image, className = '', sizes = '(min-width: 1024px) 50vw, 100vw', eager, fallback }: {
  image?: SiteImage; className?: string; sizes?: string; eager?: boolean; fallback?: ReactNode;
}) {
  const [failed, setFailed] = useState('');
  if (!image || failed === image.src) {
    return <div className={`overflow-hidden bg-tint ${className}`}>{fallback ?? <div className="grid size-full min-h-24 place-items-center"><LogoIcon className="size-14 opacity-40" /></div>}</div>;
  }
  return (
    <img
      {...sources(image)} sizes={sizes} alt={image.alt} style={{ objectPosition: image.position }}
      loading={eager ? 'eager' : 'lazy'} fetchPriority={eager ? 'high' : undefined} decoding="async"
      onError={() => setFailed(image.src)} className={`bg-tint object-cover ${className}`}
    />
  );
}
