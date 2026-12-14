import { useId, type ComponentType } from 'react';
import { Lock } from 'lucide-react';
import type { BadgeTier } from '@udvexa/shared';

/*
 * Achievement artwork, drawn in SVG so it stays sharp at any size and loads instantly:
 * medals with ribbons in four metals, a laurel-wreath level emblem, and a trophy.
 */
export const METALS: Record<BadgeTier | 'locked', { hi: string; mid: string; lo: string; ribbon: string; ink: string }> = {
  bronze: { hi: '#f6d2b0', mid: '#c98a55', lo: '#8c5427', ribbon: '#7a3f1c', ink: '#5b2e12' },
  silver: { hi: '#ffffff', mid: '#c9d1dc', lo: '#8793a6', ribbon: '#3f4c63', ink: '#334155' },
  gold: { hi: '#fff3c4', mid: '#e2b24c', lo: '#a26f14', ribbon: '#1d3a8a', ink: '#6b4708' },
  platinum: { hi: '#f2f6ff', mid: '#b9c8e8', lo: '#6a7fb0', ribbon: '#172554', ink: '#1e2f63' },
  locked: { hi: '#f1f5f9', mid: '#dbe1e9', lo: '#b4bdca', ribbon: '#cbd5e1', ink: '#94a3b8' },
};
export const TIER_LABEL: Record<BadgeTier, string> = { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum' };

const star = (cx: number, cy: number, outer: number, inner: number, points: number) =>
  Array.from({ length: points * 2 }, (_, i) => {
    const r = i % 2 ? inner : outer;
    const a = (Math.PI * i) / points - Math.PI / 2;
    return `${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`;
  }).join(' ');

function MetalDefs({ id, m }: { id: string; m: (typeof METALS)['gold'] }) {
  return (
    <defs>
      <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={m.hi} /><stop offset="0.5" stopColor={m.mid} /><stop offset="1" stopColor={m.lo} /></linearGradient>
      <radialGradient id={`${id}-face`} cx="0.35" cy="0.3" r="0.85"><stop offset="0" stopColor={m.hi} /><stop offset="0.6" stopColor={m.mid} /><stop offset="1" stopColor={m.lo} /></radialGradient>
    </defs>
  );
}

/** A medal: ribbon tails, a ridged rim, an engraved face with the badge's symbol. */
export function Medal({ tier, icon: Icon, locked, size = 88, title }: { tier: BadgeTier; icon: ComponentType<any>; locked?: boolean; size?: number; title?: string }) {
  const id = useId().replace(/:/g, '');
  const m = METALS[locked ? 'locked' : tier];
  return (
    <svg viewBox="0 0 96 112" width={size} height={(size * 112) / 96} role={title ? 'img' : undefined} aria-label={title} aria-hidden={title ? undefined : true}>
      <MetalDefs id={id} m={m} />
      <path d="M30 70 L22 110 L34 102 L42 110 L48 76 Z" fill={m.ribbon} opacity={locked ? 0.6 : 1} />
      <path d="M66 70 L74 110 L62 102 L54 110 L48 76 Z" fill={m.ribbon} opacity={locked ? 0.5 : 0.85} />
      <polygon points={star(48, 46, 44, 40.5, 24)} fill={`url(#${id}-rim)`} />
      <circle cx="48" cy="46" r="35" fill={m.lo} opacity="0.55" />
      <circle cx="48" cy="46" r="33" fill={`url(#${id}-face)`} />
      <circle cx="48" cy="46" r="28" fill="none" stroke={m.hi} strokeOpacity="0.7" strokeWidth="1" />
      <path d="M24 34 A28 28 0 0 1 58 20" stroke="#fff" strokeOpacity={locked ? 0.4 : 0.65} strokeWidth="3" strokeLinecap="round" fill="none" />
      {locked ? <Lock x={36} y={34} width={24} height={24} color={m.ink} strokeWidth={2.2} /> : <Icon x={33} y={31} width={30} height={30} color={m.ink} strokeWidth={2} />}
    </svg>
  );
}

/** Two curved branches of leaves around a centre. */
export function Laurel({ color = '#c9a24a', size = 180, className = '' }: { color?: string; size?: number; className?: string }) {
  // Angles run clockwise from the right, with 90° at the bottom. Each branch climbs from the bottom to near the top.
  const r = 68;
  const leaves = (side: 1 | -1) => Array.from({ length: 8 }, (_, i) => {
    const deg = side === -1 ? 112 + i * 17 : 68 - i * 17;
    const a = (deg * Math.PI) / 180;
    const x = 90 + r * Math.cos(a), y = 90 + r * Math.sin(a);
    // Point along the branch (its tangent), tipped outwards.
    const rot = deg + (side === -1 ? 90 : -90) + side * -28;
    return (
      <g key={`${side}${i}`}>
        <ellipse cx={x} cy={y} rx="10.5" ry="4.2" transform={`rotate(${rot} ${x} ${y}) translate(-4 ${side * -5})`} fill={color} opacity={0.95 - i * 0.05} />
        <ellipse cx={x} cy={y} rx="9" ry="3.6" transform={`rotate(${rot + side * 52} ${x} ${y}) translate(-3 ${side * 5})`} fill={color} opacity={0.75 - i * 0.04} />
      </g>
    );
  });
  return (
    <svg viewBox="0 0 180 180" width={size} height={size} className={className} aria-hidden>
      <path d={`M84 158 A${r} ${r} 0 0 1 ${90 + r * Math.cos((231 * Math.PI) / 180)} ${90 + r * Math.sin((231 * Math.PI) / 180)}`} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <path d={`M96 158 A${r} ${r} 0 0 0 ${90 + r * Math.cos((-51 * Math.PI) / 180)} ${90 + r * Math.sin((-51 * Math.PI) / 180)}`} fill="none" stroke={color} strokeWidth="2" strokeLinecap="round" />
      {leaves(-1)}{leaves(1)}
    </svg>
  );
}

const LEVEL_TIER: Record<string, BadgeTier> = { Starter: 'bronze', Explorer: 'silver', Achiever: 'gold', Scholar: 'platinum', Champion: 'gold' };
const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
export const LEVEL_ORDER = ['Starter', 'Explorer', 'Achiever', 'Scholar', 'Champion'];

/** The level emblem: a shield in the level's metal inside a laurel wreath. */
export function LevelEmblem({ level, size = 132 }: { level: string; size?: number }) {
  const id = useId().replace(/:/g, '');
  const m = METALS[LEVEL_TIER[level] ?? 'gold'];
  const n = Math.max(0, LEVEL_ORDER.indexOf(level));
  return (
    <div className="relative grid place-items-center" style={{ width: size, height: size }}>
      <Laurel color={level === 'Champion' ? '#e2b24c' : '#c9a24a'} size={size} className="absolute inset-0" />
      <svg viewBox="0 0 80 92" width={size * 0.5} height={size * 0.575} role="img" aria-label={`${level} level`} className="relative -mt-1 drop-shadow-[0_6px_10px_rgba(15,27,61,0.35)]">
        <MetalDefs id={id} m={m} />
        <path d="M40 2 L76 14 V44 C76 66 60 82 40 90 C20 82 4 66 4 44 V14 Z" fill={`url(#${id}-rim)`} />
        <path d="M40 9 L69 19 V44 C69 62 56 75 40 82 C24 75 11 62 11 44 V19 Z" fill={`url(#${id}-face)`} />
        <path d="M17 24 L40 16 L52 20" stroke="#fff" strokeOpacity="0.6" strokeWidth="2.5" strokeLinecap="round" fill="none" />
        <text x="40" y="56" textAnchor="middle" fontSize="24" fontWeight="800" fill={m.ink} fontFamily="inherit">{ROMAN[n]}</text>
      </svg>
    </div>
  );
}

/** A trophy cup. Used for ranks, podiums and empty states. */
export function TrophyArt({ size = 120, tier = 'gold', className = '' }: { size?: number; tier?: BadgeTier; className?: string }) {
  const id = useId().replace(/:/g, '');
  const m = METALS[tier];
  return (
    <svg viewBox="0 0 120 130" width={size} height={(size * 130) / 120} className={className} aria-hidden>
      <MetalDefs id={id} m={m} />
      <path d="M30 22 H14 C14 48 24 58 38 60" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="7" strokeLinecap="round" />
      <path d="M90 22 H106 C106 48 96 58 82 60" fill="none" stroke={`url(#${id}-rim)`} strokeWidth="7" strokeLinecap="round" />
      <path d="M28 12 H92 V36 C92 58 78 72 60 74 C42 72 28 58 28 36 Z" fill={`url(#${id}-face)`} />
      <path d="M38 18 V36 C38 50 44 60 52 64" stroke="#fff" strokeOpacity="0.55" strokeWidth="4" strokeLinecap="round" fill="none" />
      <rect x="54" y="74" width="12" height="18" fill={m.lo} />
      <path d="M40 92 H80 L84 104 H36 Z" fill={`url(#${id}-rim)`} />
      <rect x="30" y="104" width="60" height="14" rx="3" fill="#172554" />
      <rect x="44" y="108" width="32" height="6" rx="1.5" fill={m.mid} opacity="0.9" />
      <polygon points={star(60, 38, 11, 4.6, 5)} fill={m.hi} opacity="0.95" />
    </svg>
  );
}

/** A few falling pieces for a celebration. Hidden for people who ask for reduced motion. */
export function Confetti() {
  const colors = ['#e2b24c', '#244fc5', '#16a34a', '#f97316', '#e11d48', '#8b5cf6'];
  return (
    <div aria-hidden className="confetti pointer-events-none absolute inset-0 overflow-hidden">
      {Array.from({ length: 36 }, (_, i) => (
        <span key={i} style={{ left: `${(i * 97) % 100}%`, background: colors[i % colors.length], animationDelay: `${(i % 12) * 0.08}s`, animationDuration: `${1.8 + (i % 5) * 0.25}s`, transform: `rotate(${i * 37}deg)` }} />
      ))}
    </div>
  );
}
