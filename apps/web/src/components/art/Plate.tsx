import { useId } from 'react';
import type { Artwork } from '@udvexa/shared';

/**
 * Textbook figures used as course artwork. Each is drawn from the real geometry (true parabolas,
 * a true 3-4-5 triangle, a correct ray diagram), since our readers will notice if it is wrong.
 */
const BLUE = '#244FC5';
const NAVY = '#172554';
const GREY = '#94A3B8';
const TINT = '#DBE4FB';
const ORANGE = '#F59E0B';

const label = { fontSize: 15, fill: NAVY, fontFamily: 'inherit', fontWeight: 500 } as const;
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const points = (list: number[][]) => list.map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ');

function Projectile() {
  const [ox, oy, r] = [52, 206, 290];
  const arc = (deg: number) => {
    const t = (deg * Math.PI) / 180;
    const reach = r * Math.sin(2 * t);
    return `M${ox} ${oy}Q${ox + reach / 2} ${oy - (reach / 2) * Math.tan(t)} ${ox + reach} ${oy}`;
  };
  return (
    <>
      <path d={`M24 ${oy}H376`} stroke={NAVY} strokeWidth="1.5" />
      {[15, 30, 60, 75].map((d) => <path key={d} d={arc(d)} stroke={GREY} strokeWidth="1.25" strokeDasharray="4 5" />)}
      <path d={arc(45)} stroke={BLUE} strokeWidth="3" />
      <path d={`M${ox + 34} ${oy}A34 34 0 0 0 ${ox + 24} ${oy - 24}`} stroke={NAVY} strokeWidth="1.25" />
      <text x={ox + 40} y={oy - 9} {...label} fontStyle="italic">θ</text>
      <path d={`M${ox} ${oy}l46 -46m-13 2l13 -2l-2 13`} stroke={NAVY} strokeWidth="1.75" />
      <text x={ox + 18} y={oy - 60} {...label} fontStyle="italic">v</text>
      <circle cx={ox + r / 2} cy={oy - r / 4} r="8" fill={ORANGE} />
      <path d={`M${ox + r / 2} ${oy - r / 4 + 12}V${oy}`} stroke={NAVY} strokeWidth="1" strokeDasharray="2 4" />
      <text x={ox + r / 2 + 8} y={oy - 30} {...label} fontStyle="italic">H</text>
    </>
  );
}

function Calculus() {
  const [ox, oy] = [52, 212];
  const f = (x: number) => 52 + 0.26 * x + 32 * Math.sin(x / 44);
  const w = 24;
  const start = 48;
  return (
    <>
      {range(9).map((i) => {
        const x = start + i * w;
        const h = f(x + w / 2);
        return <rect key={i} x={ox + x} y={oy - h} width={w} height={h} fill={TINT} stroke={BLUE} strokeWidth="1" />;
      })}
      <path d={`M${ox} 30V${oy}H372`} stroke={NAVY} strokeWidth="1.5" />
      <polyline points={points(range(76).map((i) => [ox + i * 4, oy - f(i * 4)]))} stroke={BLUE} strokeWidth="3" />
      <circle cx={ox + start + w * 4.5} cy={oy - f(start + w * 4.5)} r="6" fill={ORANGE} />
      <text x={ox + start - 4} y={oy + 20} {...label} fontStyle="italic">a</text>
      <text x={ox + start + 9 * w - 4} y={oy + 20} {...label} fontStyle="italic">b</text>
      <text x="300" y="42" {...label} fontStyle="italic">y = f(x)</text>
    </>
  );
}

function Benzene() {
  const r = 58;
  const half = (r * Math.sqrt(3)) / 2;
  const [cx, cy] = [160, 126];
  const hex = (x: number, s = r) => range(6).map((i) => {
    const a = ((i * 60 - 90) * Math.PI) / 180;
    return [x + s * Math.cos(a), cy + s * Math.sin(a)];
  });
  const left = hex(cx);
  const right = hex(cx + 2 * half);
  const inner = (x: number, pairs: number[][]) => {
    const p = hex(x, r * 0.8);
    return pairs.map(([a, b]) => {
      const q = (k: number) => [p[a][0] + (p[b][0] - p[a][0]) * k, p[a][1] + (p[b][1] - p[a][1]) * k];
      return <polyline key={`${a}${b}`} points={points([q(0.06), q(0.94)])} stroke={BLUE} strokeWidth="2.5" />;
    });
  };
  return (
    <>
      <polygon points={points(left)} fill="#fff" stroke={NAVY} strokeWidth="2.5" />
      <polygon points={points(right)} fill="#fff" stroke={NAVY} strokeWidth="2.5" />
      {inner(cx, [[0, 1], [2, 3], [4, 5]])}
      {inner(cx + 2 * half, [[0, 1], [2, 3]])}
      <polyline points={points([right[1], [right[1][0] + 34, right[1][1] - 20]])} stroke={NAVY} strokeWidth="2.5" />
      <text x={right[1][0] + 39} y={right[1][1] - 18} {...label} fontSize="19" fill={BLUE}>OH</text>
      <polyline points={points([left[4], [left[4][0] - 34, left[4][1] + 20]])} stroke={NAVY} strokeWidth="2.5" />
      <text x={left[4][0] - 78} y={left[4][1] + 34} {...label} fontSize="19">H₃C</text>
      <circle cx={right[1][0]} cy={right[1][1]} r="5.5" fill={ORANGE} />
    </>
  );
}

function Cell() {
  const mito = (x: number, y: number, rot: number) => (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <ellipse rx="23" ry="11" fill="#fff" stroke={BLUE} strokeWidth="1.75" />
      <path d="M-15 0q3 -9 6 0t6 0t6 0t6 0t6 0" stroke={BLUE} strokeWidth="1.25" />
    </g>
  );
  return (
    <>
      <path d="M78 128C74 70 128 34 196 36C268 38 312 74 310 130C308 188 258 220 190 218C124 216 82 184 78 128Z" fill="#fff" stroke={NAVY} strokeWidth="2.25" />
      <path d="M84 128C80 74 132 41 196 42C264 44 305 78 304 130C302 183 255 213 190 212C128 210 88 180 84 128Z" stroke={GREY} strokeWidth="1" />
      <circle cx="182" cy="126" r="42" fill={TINT} stroke={BLUE} strokeWidth="2" />
      <circle cx="192" cy="118" r="11" fill={ORANGE} />
      {[54, 64, 74].map((r) => <path key={r} d={`M${182 + r * 0.5} ${126 + r * 0.87}A${r} ${r} 0 0 1 ${182 - r * 0.87} ${126 + r * 0.5}`} stroke={GREY} strokeWidth="1.5" />)}
      {mito(262, 92, 30)}
      {mito(132, 78, -35)}
      {mito(258, 168, -20)}
      {[[228, 64], [212, 196], [284, 134], [108, 132], [116, 160]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" stroke={NAVY} strokeWidth="1.25" fill="#fff" />)}
      <path d="M203 118L338 54M280 90L338 108" stroke={NAVY} strokeWidth="0.9" />
      <text x="322" y="46" {...label} fontSize="13">Nucleolus</text>
      <text x="312" y="125" {...label} fontSize="13">Mitochondrion</text>
    </>
  );
}

function Dna() {
  const y = (x: number, sign: number) => 125 + sign * 62 * Math.sin((x - 30) / 48);
  const strand = (sign: number) => points(range(86).map((i) => [30 + i * 4, y(30 + i * 4, sign)]));
  return (
    <>
      {range(24).map((i) => {
        const x = 37 + i * 14.2;
        const a = y(x, 1);
        const b = y(x, -1);
        if (Math.abs(a - b) < 16) return null;
        const mid = (a + b) / 2;
        const hot = i === 11;
        return (
          <g key={i} strokeWidth={hot ? 4 : 2.5}>
            <path d={`M${x} ${a}V${mid}`} stroke={hot ? ORANGE : i % 2 ? BLUE : GREY} />
            <path d={`M${x} ${mid}V${b}`} stroke={hot ? ORANGE : i % 2 ? GREY : BLUE} opacity={hot ? 1 : 0.55} />
          </g>
        );
      })}
      <polyline points={strand(-1)} stroke={NAVY} strokeWidth="4" />
      <polyline points={strand(1)} stroke={BLUE} strokeWidth="4" />
    </>
  );
}

function Ecg() {
  const beat = (x: number) => `h26q8 -16 16 0h10l5 8l9 -82l10 104l7 -30h12q11 -24 22 0h${x}`;
  return (
    <>
      <path d={`M18 138${beat(8)}${beat(8)}${beat(2)}`} stroke={BLUE} strokeWidth="2.75" strokeLinejoin="round" />
      {[['P', 52, 118], ['R', 89, 50], ['T', 124, 112]].map(([t, x, yy]) => <text key={t} x={x} y={yy} {...label} fontSize="14">{t}</text>)}
      <circle cx="386" cy="138" r="7" fill={ORANGE} />
    </>
  );
}

function Solar() {
  const planet = (rx: number, deg: number, size: number, fill: string) => {
    const a = (deg * Math.PI) / 180;
    return <circle cx={200 + rx * Math.cos(a)} cy={125 + rx * 0.5 * Math.sin(a)} r={size} fill={fill} stroke="#fff" strokeWidth="2" />;
  };
  return (
    <>
      {[60, 98, 138, 178].map((r) => <ellipse key={r} cx="200" cy="125" rx={r} ry={r * 0.5} stroke={GREY} strokeWidth="1.25" />)}
      <circle cx="200" cy="125" r="20" fill={ORANGE} />
      {planet(60, 215, 7, NAVY)}
      {planet(98, 40, 10, BLUE)}
      {planet(138, 160, 8, GREY)}
      {planet(178, 320, 15, NAVY)}
      <ellipse cx={200 + 178 * Math.cos(5.585)} cy={125 + 89 * Math.sin(5.585)} rx="27" ry="6" stroke={BLUE} strokeWidth="2" transform={`rotate(-18 ${200 + 178 * Math.cos(5.585)} ${125 + 89 * Math.sin(5.585)})`} />
    </>
  );
}

function Circuit() {
  return (
    <>
      <path d="M90 60H180M220 60H310V190H250M214 190H206M194 190H90V60" stroke={NAVY} strokeWidth="2.25" />
      <path d="M180 60l5 -10l8 20l8 -20l8 20l6 -10h5" stroke={NAVY} strokeWidth="2.25" strokeLinejoin="round" />
      <path d="M194 172v36M206 181v18" stroke={BLUE} strokeWidth="3" />
      <circle cx="214" cy="190" r="4" fill={NAVY} /><circle cx="252" cy="190" r="4" fill={NAVY} />
      <path d="M214 190L252 190" stroke={BLUE} strokeWidth="3" />
      <circle cx="310" cy="125" r="19" fill="#FEF3C7" stroke={NAVY} strokeWidth="2.25" />
      <path d="M297 112l26 26M323 112l-26 26" stroke={ORANGE} strokeWidth="2.25" />
      {range(8).map((i) => <path key={i} d="M0 -27v-9" stroke={ORANGE} strokeWidth="2.25" transform={`translate(310 125) rotate(${i * 45})`} />)}
      <path d="M132 60l-9 -5v10z" fill={BLUE} />
      <text x="150" y="40" {...label} fontStyle="italic">I</text>
      <text x="176" y="228" {...label}>+</text><text x="212" y="228" {...label}>−</text>
    </>
  );
}

function Prism() {
  const fan = ['#F59E0B', '#FBBF24', '#93B0F5', '#5B82E6', '#244FC5', '#172554'];
  return (
    <>
      {fan.map((c, i) => <path key={c} d={`M236 117L384 ${118 + i * 17}`} stroke={c} strokeWidth="3.5" />)}
      <path d="M16 176L164 130L236 117" stroke={NAVY} strokeWidth="2.25" />
      <path d="M200 44L286 200H114Z" fill={TINT} fillOpacity="0.6" stroke={NAVY} strokeWidth="2.25" strokeLinejoin="round" />
      <path d="M182 106l44 17" stroke={GREY} strokeWidth="1" strokeDasharray="3 4" transform="rotate(-10 164 130)" opacity="0" />
      <path d="M84 155l-9 -2l3 8z" fill={NAVY} />
      <text x="22" y="200" {...label} fontSize="14">White light</text>
    </>
  );
}

function Pythagoras() {
  const u = 18;
  const [x, y] = [182, 152];
  const cells = (n: number, ax: number[], bx: number[], o: number[], fill: string) => (
    <>
      <polygon points={points([o, [o[0] + ax[0] * n, o[1] + ax[1] * n], [o[0] + (ax[0] + bx[0]) * n, o[1] + (ax[1] + bx[1]) * n], [o[0] + bx[0] * n, o[1] + bx[1] * n]])} fill={fill} stroke={BLUE} strokeWidth="1.75" />
      {range(n - 1).map((i) => (
        <g key={i} stroke={BLUE} strokeWidth="0.75">
          <path d={`M${o[0] + ax[0] * (i + 1)} ${o[1] + ax[1] * (i + 1)}l${bx[0] * n} ${bx[1] * n}`} />
          <path d={`M${o[0] + bx[0] * (i + 1)} ${o[1] + bx[1] * (i + 1)}l${ax[0] * n} ${ax[1] * n}`} />
        </g>
      ))}
    </>
  );
  return (
    <>
      {cells(3, [u, 0], [0, u], [x, y], '#fff')}
      {cells(4, [-u, 0], [0, -u], [x, y], '#fff')}
      {cells(5, [0.6 * u, 0.8 * u], [0.8 * u, -0.6 * u], [x, y - 4 * u], TINT)}
      <polygon points={points([[x, y], [x + 3 * u, y], [x, y - 4 * u]])} fill="#fff" stroke={NAVY} strokeWidth="2.5" strokeLinejoin="round" />
      <path d={`M${x + 11} ${y}v-11h-11`} stroke={ORANGE} strokeWidth="2.25" />
    </>
  );
}

function Lens() {
  return (
    <>
      <path d="M20 125H380" stroke={NAVY} strokeWidth="1.25" />
      <path d="M200 34Q226 125 200 216Q174 125 200 34Z" fill={TINT} fillOpacity="0.7" stroke={BLUE} strokeWidth="2" />
      <path d="M70 125V65m-6 9l6 -9l6 9" stroke={NAVY} strokeWidth="2.75" />
      <path d="M70 65H200L330 185" stroke={BLUE} strokeWidth="1.75" />
      <path d="M70 65L330 185" stroke={BLUE} strokeWidth="1.75" />
      <path d="M330 125V185m-6 -9l6 9l6 -9" stroke={ORANGE} strokeWidth="2.75" />
      {[[135, 'F'], [265, 'F']].map(([x, t]) => <g key={x}><circle cx={x} cy="125" r="3.5" fill={NAVY} /><text x={Number(x) - 4} y="147" {...label} fontSize="14">{t}</text></g>)}
    </>
  );
}

const figures: Record<Artwork, () => React.ReactNode> = {
  projectile: Projectile, calculus: Calculus, benzene: Benzene, cell: Cell, dna: Dna, ecg: Ecg,
  solar: Solar, circuit: Circuit, prism: Prism, pythagoras: Pythagoras, lens: Lens,
};

/** A course picture: the uploaded image when there is one, otherwise a drawn figure on graph paper. */
export function Plate({ artwork, image, alt = '', className = '' }: { artwork: Artwork; image?: string; alt?: string; className?: string }) {
  const id = useId();
  if (image) return <img src={image} alt={alt} loading="lazy" decoding="async" width={400} height={250} className={`aspect-[8/5] w-full object-cover ${className}`} />;
  const Figure = figures[artwork] ?? Projectile;
  return (
    <svg viewBox="0 0 400 250" fill="none" className={`aspect-[8/5] w-full bg-mist ${className}`} aria-hidden>
      <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse" y="5">
        <path d="M20 0H0V20" stroke="#E6ECF6" strokeWidth="1" />
      </pattern>
      <rect width="400" height="250" fill={`url(#${id})`} />
      <Figure />
    </svg>
  );
}
