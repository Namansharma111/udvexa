import { useCallback, useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';

/*
 * Small hand-made charts for the student dashboard.
 * Marks: 2px lines, 8px markers with a 2px white ring, bars at most 24px with 4px rounded ends,
 * 2px gaps between stacked parts, hairline grid. Text always in text colours, never the series colour.
 * Every chart has a hover/focus tooltip, and its card offers a table view.
 */
export const SERIES = { blue: '#244fc5', amber: '#f59e0b' };
const GRID = '#e5e7eb';
const AXIS_TEXT = '#64748b';

/** Width of the chart's box. A callback ref, so it also works when the box appears after the first render. */
function useWidth<T extends HTMLElement>(fallback = 600) {
  const [width, setWidth] = useState(fallback);
  const ro = useRef<ResizeObserver | null>(null);
  const ref = useCallback((el: T | null) => {
    ro.current?.disconnect();
    if (!el) return;
    const measure = () => setWidth(Math.max(240, Math.round(el.clientWidth)));
    measure();
    ro.current = new ResizeObserver(measure);
    ro.current.observe(el);
  }, []);
  useEffect(() => () => ro.current?.disconnect(), []);
  return [ref, width] as const;
}

function Tip({ x, y, width, children }: { x: number; y: number; width: number; children: ReactNode }) {
  const left = Math.min(Math.max(x, 90), width - 90);
  return (
    <div role="status" className="pointer-events-none absolute z-10 w-max max-w-[220px] -translate-x-1/2 -translate-y-full rounded-lg border border-line bg-white px-3 py-2 text-sm shadow-lg" style={{ left, top: y - 10 }}>
      {children}
    </div>
  );
}
export const TipRow = ({ color, value, label }: { color?: string; value: ReactNode; label: ReactNode }) => (
  <div className="flex items-center gap-2">
    {color && <span aria-hidden className="h-0.5 w-3 rounded-full" style={{ background: color }} />}
    <strong className="font-semibold text-navy">{value}</strong><span className="text-muted">{label}</span>
  </div>
);

const niceStep = (span: number) => (span <= 4 ? 1 : span <= 10 ? 2 : span <= 25 ? 5 : span <= 50 ? 10 : 25);

/** One line over time, with an average line. Values are percentages. */
export function TrendChart({ points, average, label }: {
  points: { value: number; title: string; date: string; detail: string }[]; average: number | null; label: string;
}) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const H = 240, m = { l: 40, r: 20, t: 28, b: 30 };
  const lo = Math.min(0, Math.floor(Math.min(...points.map((p) => p.value)) / 25) * 25);
  const y = (v: number) => m.t + ((100 - v) / (100 - lo)) * (H - m.t - m.b);
  const x = (i: number) => (points.length === 1 ? (W + m.l - m.r) / 2 : m.l + (i / (points.length - 1)) * (W - m.l - m.r));
  const ticks = Array.from({ length: (100 - lo) / 25 + 1 }, (_, i) => lo + i * 25);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${x(i)},${y(p.value)}`).join('');
  const area = points.length > 1 ? `${line}L${x(points.length - 1)},${y(Math.max(lo, 0))}L${x(0)},${y(Math.max(lo, 0))}Z` : '';
  const near = (px: number) => points.reduce((best, _, i) => (Math.abs(x(i) - px) < Math.abs(x(best) - px) ? i : best), 0);
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight') setAt(Math.min(points.length - 1, (at ?? -1) + 1));
    else if (e.key === 'ArrowLeft') setAt(Math.max(0, (at ?? points.length) - 1));
    else return;
    e.preventDefault();
  };
  const p = at === null ? null : points[at];
  return (
    <div ref={ref} className="relative">
      <svg width={W} height={H} role="img" aria-label={label} tabIndex={0} onKeyDown={onKey} onBlur={() => setAt(null)}
        onPointerMove={(e) => setAt(near(e.clientX - e.currentTarget.getBoundingClientRect().left))} onPointerLeave={() => setAt(null)} className="block touch-pan-y outline-none focus-visible:ring-2 focus-visible:ring-royal">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#cbd5e1' : GRID} strokeWidth={1} />
            <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={12} fill={AXIS_TEXT} className="tabular-nums">{t}%</text>
          </g>
        ))}
        {average !== null && (
          <g>
            <line x1={m.l} x2={W - m.r} y1={y(average)} y2={y(average)} stroke={AXIS_TEXT} strokeWidth={1.5} strokeDasharray="6 4" />
            <text x={W - m.r} y={y(average) - 6} textAnchor="end" fontSize={12} fill={AXIS_TEXT}>Your average {average}%</text>
          </g>
        )}
        {area && <path d={area} fill={SERIES.blue} opacity={0.1} />}
        <path d={line} fill="none" stroke={SERIES.blue} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
        {p && <line x1={x(at!)} x2={x(at!)} y1={m.t} y2={H - m.b} stroke="#94a3b8" strokeWidth={1} />}
        {points.map((pt, i) => <circle key={i} cx={x(i)} cy={y(pt.value)} r={i === at ? 6 : 4} fill={SERIES.blue} stroke="#fff" strokeWidth={2} />)}
        {points.length > 0 && [0, points.length - 1].filter((v, i, a) => a.indexOf(v) === i).map((i) => (
          <text key={i} x={x(i)} y={H - 8} textAnchor={points.length === 1 ? 'middle' : i === 0 ? 'start' : 'end'} fontSize={12} fill={AXIS_TEXT}>{points[i].date}</text>
        ))}
        <text x={x(points.length - 1) + (points.length === 1 ? 10 : 0)} y={y(points[points.length - 1].value) - 12} textAnchor={points.length === 1 ? 'start' : 'end'} fontSize={13} fontWeight={600} fill="#172554">{points[points.length - 1].value}%</text>
      </svg>
      {p && <Tip x={x(at!)} y={y(p.value)} width={W}><TipRow color={SERIES.blue} value={`${p.value}%`} label={p.detail} /><p className="mt-1 text-muted">{p.title} · {p.date}</p></Tip>}
    </div>
  );
}

/** Columns made of stacked parts, one column per period. */
export function StackedColumns({ data, series, label }: {
  data: { label: string; values: number[]; title: string }[]; series: { name: string; color: string }[]; label: string;
}) {
  const [ref, W] = useWidth<HTMLDivElement>();
  const [at, setAt] = useState<number | null>(null);
  const H = 200, m = { l: 32, r: 8, t: 14, b: 28 };
  const maxTotal = Math.max(1, ...data.map((d) => d.values.reduce((a, b) => a + b, 0)));
  const step = niceStep(maxTotal);
  const top = Math.ceil(maxTotal / step) * step;
  const y = (v: number) => m.t + ((top - v) / top) * (H - m.t - m.b);
  const band = (W - m.l - m.r) / data.length;
  const bw = Math.min(24, band * 0.55);
  // Label every column that fits; otherwise every 2nd, 3rd... counting back from the latest.
  const every = Math.max(1, Math.ceil(52 / band));
  const ticks = Array.from({ length: top / step + 1 }, (_, i) => i * step);
  return (
    <div ref={ref} className="relative">
      <svg width={W} height={H} role="img" aria-label={label} className="block">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={m.l} x2={W - m.r} y1={y(t)} y2={y(t)} stroke={t === 0 ? '#cbd5e1' : GRID} strokeWidth={1} />
            <text x={m.l - 8} y={y(t)} dy="0.32em" textAnchor="end" fontSize={12} fill={AXIS_TEXT} className="tabular-nums">{t}</text>
          </g>
        ))}
        {data.map((d, i) => {
          const cx = m.l + band * i + band / 2;
          let base = 0;
          const last = d.values.reduce((k, v, j) => (v > 0 ? j : k), -1);
          const parts = d.values.map((v, j) => {
            if (!v) return null;
            const y0 = y(base), y1 = y(base + v);
            base += v;
            const h = Math.max(0, y0 - y1 - (j === 0 ? 0 : 2));
            const yTop = y1;
            if (j !== last) return <rect key={j} x={cx - bw / 2} y={yTop} width={bw} height={h} fill={series[j].color} opacity={at === null || at === i ? 1 : 0.55} />;
            const r = Math.min(4, h);
            return <path key={j} d={`M${cx - bw / 2},${yTop + h}V${yTop + r}Q${cx - bw / 2},${yTop} ${cx - bw / 2 + r},${yTop}H${cx + bw / 2 - r}Q${cx + bw / 2},${yTop} ${cx + bw / 2},${yTop + r}V${yTop + h}Z`} fill={series[j].color} opacity={at === null || at === i ? 1 : 0.55} />;
          });
          return (
            <g key={d.label}>
              {parts}
              {(data.length - 1 - i) % every === 0 && <text x={cx} y={H - 8} textAnchor="middle" fontSize={12} fill={AXIS_TEXT}>{d.label}</text>}
              <rect x={cx - band / 2} y={m.t} width={band} height={H - m.t - m.b} fill="transparent" tabIndex={0} role="button"
                aria-label={`${d.title}: ${series.map((s, j) => `${d.values[j]} ${s.name.toLowerCase()}`).join(', ')}`}
                onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(null)} onFocus={() => setAt(i)} onBlur={() => setAt(null)} className="outline-none focus-visible:stroke-royal" />
            </g>
          );
        })}
      </svg>
      {at !== null && (
        <Tip x={m.l + band * at + band / 2} y={y(data[at].values.reduce((a, b) => a + b, 0))} width={W}>
          <p className="mb-1 text-muted">{data[at].title}</p>
          {series.map((s, j) => <TipRow key={s.name} color={s.color} value={data[at].values[j]} label={s.name} />)}
        </Tip>
      )}
    </div>
  );
}

export const Legend = ({ series }: { series: { name: string; color: string }[] }) => (
  <ul className="flex flex-wrap gap-x-5 gap-y-1 text-[0.9375rem] text-muted">
    {series.map((s) => <li key={s.name} className="flex items-center gap-2"><span aria-hidden className="size-3 rounded-[3px]" style={{ background: s.color }} />{s.name}</li>)}
  </ul>
);

/** Horizontal bars for percentages, the value at the tip. */
export function PercentBars({ rows }: { rows: { label: string; value: number; detail: string }[] }) {
  const [at, setAt] = useState<number | null>(null);
  return (
    <ul className="space-y-3.5">
      {rows.map((r, i) => (
        <li key={r.label} className="relative" tabIndex={0} aria-label={`${r.label}: ${r.value}%, ${r.detail}`}
          onPointerEnter={() => setAt(i)} onPointerLeave={() => setAt(null)} onFocus={() => setAt(i)} onBlur={() => setAt(null)}>
          <div className="mb-1 flex justify-between gap-3 text-[0.9375rem]"><span className="font-medium text-navy">{r.label}</span><span className="text-muted">{r.detail}</span></div>
          <div className="flex items-center gap-2.5">
            <div className="h-3 flex-1"><div className="h-full rounded-r-[4px] transition-opacity" style={{ width: `${Math.max(r.value, 1)}%`, background: SERIES.blue, opacity: at === null || at === i ? 1 : 0.55 }} /></div>
            <span className="w-11 text-right text-[0.9375rem] font-semibold text-navy tabular-nums">{r.value}%</span>
          </div>
        </li>
      ))}
    </ul>
  );
}

/** A card that can switch its chart for a plain table. */
export function ChartCard({ title, note, actions, table, children, className = '' }: { title: string; note?: ReactNode; actions?: ReactNode; table?: ReactNode; children: ReactNode; className?: string }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={`min-w-0 rounded-2xl border border-[#e4e8f0] bg-white p-5 sm:p-6 ${className}`}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div><h2 className="!text-xl">{title}</h2>{note && <p className="mt-0.5 text-[0.9375rem] text-muted">{note}</p>}</div>
        <div className="flex items-center gap-3">
          {actions}
          {table && (
            <div className="flex rounded-lg bg-mist p-0.5 text-sm" role="group" aria-label="View">
              {['Chart', 'Table'].map((v) => <button key={v} type="button" aria-pressed={asTable === (v === 'Table')} onClick={() => setAsTable(v === 'Table')} className={`rounded-md px-2.5 py-1 font-medium ${asTable === (v === 'Table') ? 'bg-white text-navy shadow-sm' : 'text-muted hover:text-navy'}`}>{v}</button>)}
            </div>
          )}
        </div>
      </div>
      {asTable && table ? <div className="overflow-x-auto">{table}</div> : children}
    </section>
  );
}

export function DataTable({ head, rows }: { head: string[]; rows: ReactNode[][] }) {
  return (
    <table className="w-full text-left text-[0.9375rem]">
      <thead className="text-muted"><tr>{head.map((h) => <th key={h} scope="col" className="border-b border-line py-2 pr-4 font-medium">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} className="border-b border-line py-2 pr-4 tabular-nums">{c}</td>)}</tr>)}</tbody>
    </table>
  );
}
