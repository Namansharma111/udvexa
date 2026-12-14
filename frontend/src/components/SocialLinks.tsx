import { Facebook, Instagram, Youtube } from 'lucide-react';
import type { SiteContent } from '@udvexa/shared';

const XIcon = () => <svg viewBox="0 0 24 24" className="size-[1.05rem]" fill="currentColor" aria-hidden><path d="M18.2 2h3.4l-7.400 8.500L23 22h-6.800l-5.300-7-6.100 7H1.300l8-9.100L1 2h7l4.800 6.400L18.200 2Zm-1.200 18h1.900L7.100 3.900h-2L17 20Z" /></svg>;

export function SocialLinks({ social, dark }: { social: SiteContent['social']; dark?: boolean }) {
  const items = [
    { name: 'YouTube', url: social.youtube, icon: <Youtube className="size-5" /> },
    { name: 'Facebook', url: social.facebook, icon: <Facebook className="size-5" /> },
    { name: 'Instagram', url: social.instagram, icon: <Instagram className="size-5" /> },
    { name: 'X', url: social.x, icon: <XIcon /> },
  ].filter((i) => i.url);
  return (
    <ul className="flex gap-2">
      {items.map((i) => (
        <li key={i.name}>
          <a href={i.url} target="_blank" rel="noopener noreferrer" aria-label={`Udvexa on ${i.name}`} className={`grid size-11 place-items-center rounded-md border transition-colors ${dark ? 'border-white/25 text-white hover:border-white' : 'border-line text-navy hover:border-royal hover:text-royal'}`}>{i.icon}</a>
        </li>
      ))}
    </ul>
  );
}
