import { useState } from 'react';

/** The hero's working sample question, answered by filling an OMR bubble as students do in the real exam. */
interface Question {
  tab: string;
  prompt: string;
  options: string[];
  answer: number;
  /** One reply per option, so a wrong pick teaches something specific. */
  replies: string[];
  Figure: (props: { picked: number | null; tried: number[]; solved: boolean }) => React.ReactNode;
}

const ANGLES = [30, 45, 60, 75];
function ThrowFigure({ picked, tried }: { picked: number | null; tried: number[] }) {
  const [ox, oy, r] = [40, 168, 330];
  const reach = (deg: number) => r * Math.sin((2 * deg * Math.PI) / 180);
  const arc = (deg: number) => `M${ox} ${oy}Q${ox + reach(deg) / 2} ${oy - (reach(deg) / 2) * Math.tan((deg * Math.PI) / 180)} ${ox + reach(deg)} ${oy}`;
  return (
    <svg viewBox="0 0 440 200" fill="none" className="w-full" role="img" aria-label="Path of a ball thrown from the ground">
      <path d="M12 168H428" stroke="#172554" strokeWidth="1.5" />
      {[0, 1, 2, 3, 4, 5, 6].map((i) => <path key={i} d={`M${ox + i * 55} 168v6`} stroke="#172554" strokeWidth="1.25" />)}
      {picked === null && <path d={arc(45)} stroke="#CBD5E1" strokeWidth="1.5" strokeDasharray="3 6" />}
      {tried.filter((t) => t !== picked).map((t) => (
        <g key={t}><path d={arc(ANGLES[t])} stroke="#94A3B8" strokeWidth="1.25" /><circle cx={ox + reach(ANGLES[t])} cy={oy - 5} r="5" fill="#CBD5E1" /></g>
      ))}
      {picked !== null && (
        <g key={picked}>
          <path d={arc(ANGLES[picked])} pathLength={1} className="draw" stroke="#244FC5" strokeWidth="3" />
          <circle cx={ox + reach(ANGLES[picked])} cy={oy - 7} r="8" fill="#F59E0B" className="appear-late" />
        </g>
      )}
      {picked === null && <circle cx={ox} cy={oy - 7} r="8" fill="#F59E0B" />}
      <text x={ox - 12} y="192" fontSize="14" fill="#64748B">Thrown from here</text>
    </svg>
  );
}

const STRANDS = ['ATGC', 'UACG', 'TACG', 'GCAT'];
function DnaFigure({ picked }: { picked: number | null }) {
  const top = 'ATGC';
  const partner: Record<string, string> = { A: 'T', T: 'A', G: 'C', C: 'G' };
  return (
    <svg viewBox="0 0 440 200" fill="none" className="w-full" role="img" aria-label="Two strands of DNA, one of them missing its bases">
      <path d="M50 26H390" stroke="#172554" strokeWidth="5" strokeLinecap="round" />
      <path d="M50 174H390" stroke="#244FC5" strokeWidth="5" strokeLinecap="round" />
      {[...top].map((base, i) => {
        const x = 92 + i * 85;
        const below = picked === null ? '' : STRANDS[picked][i];
        const pairs = below === partner[base];
        return (
          <g key={i}>
            <rect x={x - 24} y="29" width="48" height="50" fill="#EEF3FD" stroke="#172554" strokeWidth="1.5" />
            <text x={x} y="62" textAnchor="middle" fontSize="23" fontWeight="600" fill="#172554">{base}</text>
            <rect x={x - 24} y="121" width="48" height="50" fill={pairs ? '#EEF3FD' : '#fff'} stroke="#244FC5" strokeWidth="1.5" strokeDasharray={below ? undefined : '4 4'} />
            <text x={x} y="154" textAnchor="middle" fontSize="23" fontWeight="600" fill="#244FC5">{below || '?'}</text>
            {pairs && [-8, 0, 8].filter((o) => o !== 0 || 'GC'.includes(base)).map((o) => <path key={o} d={`M${x + o} 84V116`} stroke="#F59E0B" strokeWidth="3" strokeDasharray="5 4" />)}
            {below && !pairs && <path d={`M${x - 8} 92l16 16m0 -16l-16 16`} stroke="#94A3B8" strokeWidth="2.5" />}
          </g>
        );
      })}
    </svg>
  );
}

const SIDES = [5, 6, 7, 12];
function TriangleFigure({ picked, solved }: { picked: number | null; solved: boolean }) {
  const u = 15;
  const [x, y] = [190, 132];
  const grid = (n: number, ax: number[], bx: number[], o: number[], fill: string) => (
    <g stroke="#244FC5">
      <path d={`M${o[0]} ${o[1]}l${ax[0] * n} ${ax[1] * n}l${bx[0] * n} ${bx[1] * n}l${-ax[0] * n} ${-ax[1] * n}z`} fill={fill} strokeWidth="1.5" />
      {Array.from({ length: n - 1 }, (_, i) => i + 1).map((i) => (
        <path key={i} strokeWidth="0.75" d={`M${o[0] + ax[0] * i} ${o[1] + ax[1] * i}l${bx[0] * n} ${bx[1] * n}M${o[0] + bx[0] * i} ${o[1] + bx[1] * i}l${ax[0] * n} ${ax[1] * n}`} />
      ))}
    </g>
  );
  return (
    <svg viewBox="0 0 440 200" fill="none" className="w-full" role="img" aria-label="A right triangle with squares drawn on its two short sides">
      {grid(3, [u, 0], [0, u], [x, y], '#fff')}
      {grid(4, [-u, 0], [0, -u], [x, y], '#fff')}
      {solved && grid(5, [0.6 * u, 0.8 * u], [0.8 * u, -0.6 * u], [x, y - 4 * u], '#DBE4FB')}
      <path d={`M${x} ${y}h${3 * u}L${x} ${y - 4 * u}z`} fill="#fff" stroke="#172554" strokeWidth="2.5" strokeLinejoin="round" />
      <path d={`M${x + 10} ${y}v-10h-10`} stroke="#F59E0B" strokeWidth="2" />
      <text x={x - 4 * u - 12} y={y - 2 * u + 6} fontSize="17" fill="#172554" textAnchor="end">4</text>
      <text x={x + 1.5 * u} y={y + 3 * u + 18} fontSize="17" fill="#172554" textAnchor="middle">3</text>
      <text x={x + (solved ? 8.6 : 2.2) * u} y={y - (solved ? 4.9 : 2.6) * u} fontSize="20" fontWeight="600" fill="#244FC5">{picked === null ? '?' : SIDES[picked]}</text>
    </svg>
  );
}

const questions: Question[] = [
  {
    tab: 'JEE', prompt: 'A ball is thrown at the same speed every time. Which launch angle carries it farthest?',
    options: ['30°', '45°', '60°', '75°'], answer: 1, Figure: ThrowFigure,
    replies: [
      'Not quite. 30° lands short. Try 60° and see where that one lands.',
      'Right. Range depends on sin 2θ, which is largest when θ is 45°.',
      'Not quite. 60° lands exactly where 30° does, because sin 120° equals sin 60°.',
      'Not quite. At 75° the ball goes mostly up, and very little forward.',
    ],
  },
  {
    tab: 'NEET', prompt: 'One strand of DNA reads A T G C. What does the strand opposite it read?',
    options: ['A T G C', 'U A C G', 'T A C G', 'G C A T'], answer: 2, Figure: DnaFigure,
    replies: [
      'Not quite. A base never pairs with itself. A pairs with T, and G pairs with C.',
      'Very close. U replaces T in RNA, but this is DNA.',
      'Right. A pairs with T and G pairs with C, so each base decides its partner.',
      'Not quite. A needs T opposite it, and G needs C.',
    ],
  },
  {
    tab: 'Classes 6–10', prompt: 'A right triangle has short sides of 3 and 4. How long is its longest side?',
    options: ['5', '6', '7', '12'], answer: 0, Figure: TriangleFigure,
    replies: [
      'Right. 9 squares and 16 squares make 25, and 25 is a 5 by 5 square.',
      'Not quite. A 6 by 6 square holds 36, but the other two hold only 25 together.',
      'Not quite. 7 is 3 + 4. It is the squares that add up, not the sides.',
      'Not quite. 12 is 3 × 4. Count the small squares in the figure instead.',
    ],
  },
];

export function QuestionSheet() {
  const [index, setIndex] = useState(0);
  const [tried, setTried] = useState<Record<number, number[]>>({});
  const q = questions[index];
  const picks = tried[index] ?? [];
  const picked = picks.at(-1) ?? null;
  const solved = picked === q.answer;

  const pick = (i: number) => setTried((t) => ({ ...t, [index]: [...picks.filter((p) => p !== i), i] }));

  return (
    <section aria-label="Try a sample question" className="relative rounded-md border border-line bg-white pl-9 shadow-sheet sm:pl-12">
      {/* Timing marks, as printed down the edge of a real OMR sheet. */}
      <div aria-hidden className="absolute inset-y-6 left-3.5 flex flex-col justify-between sm:left-5">
        {Array.from({ length: 15 }, (_, i) => <span key={i} className="h-[5px] w-3 bg-navy" />)}
      </div>

      <div className="border-l border-line">
        <div role="group" aria-label="Choose an exam" className="flex border-b border-line">
          {questions.map((item, i) => (
            <button key={item.tab} type="button" aria-pressed={i === index} onClick={() => setIndex(i)} className={`-mb-px flex-1 border-b-2 px-2 py-3.5 font-medium whitespace-nowrap transition-colors ${i === index ? 'border-royal text-royal' : 'border-transparent text-muted hover:text-navy'}`}>{item.tab}</button>
          ))}
        </div>

        <div className="p-5 sm:p-7">
          <p className="text-[1.1875rem] leading-snug font-medium text-navy sm:min-h-[3.3rem]">{q.prompt}</p>
          <div className="my-4"><q.Figure picked={picked} tried={picks} solved={solved} /></div>

          <div role="group" aria-label="Answers" className="grid grid-cols-2 gap-x-4 gap-y-1 sm:grid-cols-4">
            {q.options.map((option, i) => {
              const on = picked === i;
              return (
                <button key={option} type="button" aria-pressed={on} onClick={() => pick(i)} className="group flex min-h-11 items-center gap-2.5 rounded text-left text-[1.0625rem] whitespace-nowrap">
                  <span className={`grid size-8 shrink-0 place-items-center rounded-full border-[1.5px] pt-px text-[0.9375rem] leading-none font-medium transition-colors ${on ? 'mark border-navy bg-navy text-white' : 'border-slate-400 text-muted group-hover:border-navy group-hover:text-navy'}`}>{'ABCD'[i]}</span>
                  {option}
                </button>
              );
            })}
          </div>

          <p aria-live="polite" className={`mt-4 min-h-[3.2rem] border-t border-line pt-4 ${solved ? 'text-success' : picked === null ? 'text-muted' : 'text-ink'}`}>
            {picked === null ? 'Fill a bubble to answer.' : q.replies[picked]}
          </p>
        </div>
      </div>
    </section>
  );
}
