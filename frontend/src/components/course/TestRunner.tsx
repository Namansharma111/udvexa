import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Check, ChevronLeft, ChevronRight, Clock, Lock, LogIn, X } from 'lucide-react';
import type { Lesson, TestResult, TestSession } from '@udvexa/shared';
import { messageOf, statusOf } from '@/api/client';
import { Modal } from '@/components/ui/Modal';
import { Skeleton } from '@/components/ui/States';
import { useAuth } from '@/context/AuthContext';
import { contentService } from '@/services/content';

type Answers = (number | null)[];
const LETTERS = ['A', 'B', 'C', 'D'];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

function Paper({ slug, lesson, session, onResult }: { slug: string; lesson: Lesson; session: Extract<TestSession, { status: 'open' }>; onResult: (r: TestResult) => void }) {
  const [answers, setAnswers] = useState<Answers>(session.answers);
  const [at, setAt] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const deadline = useRef(Date.now() + session.secondsLeft * 1000);
  const [left, setLeft] = useState(session.secondsLeft);
  const latest = useRef(answers);
  latest.current = answers;

  const submit = async () => {
    if (sending) return;
    setSending(true); setError('');
    try {
      const done = await contentService.submitTest(slug, lesson.id, latest.current);
      if (done.status === 'submitted') onResult(done.result);
    } catch (e) { setError(messageOf(e)); setSending(false); }
  };

  // The clock runs from the server's time left; at zero the answers so far are submitted.
  useEffect(() => {
    const tick = setInterval(() => {
      const s = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setLeft(s);
      if (s === 0) { clearInterval(tick); void submit(); }
    }, 1000);
    return () => clearInterval(tick);
  }, []);
  // Answers are saved as the student goes, so closing the window or losing the connection keeps them.
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const t = setTimeout(() => { contentService.saveAnswers(slug, lesson.id, answers).catch(() => undefined); }, 800);
    return () => clearTimeout(t);
  }, [answers]);

  const q = session.questions[at];
  const answered = answers.filter((a) => a !== null).length;
  const pick = (o: number | null) => setAnswers((a) => a.map((v, i) => (i === at ? o : v)));
  return (
    <div>
      <div className="sticky -top-6 z-10 -mx-6 mb-5 flex flex-wrap items-center justify-between gap-3 border-y border-line bg-white px-6 py-3 sm:-top-8 sm:-mx-8 sm:px-8">
        <p className="font-semibold text-navy">Question {at + 1} of {session.questions.length}</p>
        <p className={`flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold tabular-nums ${left < 300 ? 'bg-[#fee2e2] text-[#b91c1c]' : 'bg-mist text-navy'}`} role="timer" aria-label="Time left"><Clock className="size-4" aria-hidden />{clock(left)}</p>
        <button type="button" className="btn btn-primary btn-sm !rounded-lg" disabled={sending} onClick={() => setConfirming(true)}>Submit test</button>
      </div>

      {confirming ? (
        <div className="rounded-2xl bg-mist p-6 text-center">
          <p className="text-lg font-semibold text-navy">You have answered {answered} of {session.questions.length} questions.</p>
          <p className="mt-1 text-muted">You cannot change your answers after you submit.</p>
          {error && <p className="mt-3 text-danger">{error}</p>}
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button type="button" className="btn btn-primary !rounded-xl" disabled={sending} onClick={submit}>{sending ? 'Submitting' : 'Submit now'}</button>
            <button type="button" className="btn btn-outline !rounded-xl" disabled={sending} onClick={() => setConfirming(false)}>Keep going</button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-lg whitespace-pre-wrap text-navy">{q.text}</p>
          <div role="radiogroup" aria-label={`Options for question ${at + 1}`} className="mt-5 space-y-2.5">
            {q.options.map((text, o) => {
              const on = answers[at] === o;
              return (
                <button key={o} type="button" role="radio" aria-checked={on} onClick={() => pick(o)}
                  className={`flex w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-colors ${on ? 'border-royal bg-[#eef2ff]' : 'border-line hover:border-royal/40'}`}>
                  <span className={`grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold ${on ? 'bg-royal text-white' : 'bg-slate-100 text-navy'}`}>{LETTERS[o]}</span>
                  <span className="pt-0.5 whitespace-pre-wrap">{text}</span>
                </button>
              );
            })}
          </div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <button type="button" className="btn btn-outline btn-sm !rounded-lg" disabled={at === 0} onClick={() => setAt(at - 1)}><ChevronLeft className="size-4" aria-hidden />Previous</button>
            {answers[at] !== null && <button type="button" className="link text-[0.9375rem]" onClick={() => pick(null)}>Clear answer</button>}
            {at < session.questions.length - 1
              ? <button type="button" className="btn btn-primary btn-sm !rounded-lg" onClick={() => setAt(at + 1)}>Next<ChevronRight className="size-4" aria-hidden /></button>
              : <button type="button" className="btn btn-primary btn-sm !rounded-lg" onClick={() => setConfirming(true)}>Finish</button>}
          </div>
          <div className="mt-7 border-t border-line pt-5">
            <p className="mb-2.5 text-[0.9375rem] text-muted">{answered} answered · {session.questions.length - answered} left · +{session.marksCorrect} right{session.marksWrong ? `, −${session.marksWrong} wrong` : ''}</p>
            <div className="flex flex-wrap gap-1.5">
              {session.questions.map((_, i) => (
                <button key={i} type="button" aria-label={`Go to question ${i + 1}${answers[i] !== null ? ', answered' : ''}`} onClick={() => setAt(i)}
                  className={`size-9 rounded-lg text-sm font-semibold ${answers[i] !== null ? 'bg-navy text-white' : 'bg-slate-100 text-navy'} ${i === at ? 'ring-2 ring-royal ring-offset-2' : ''}`}>{i + 1}</button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

function Result({ result }: { result: TestResult }) {
  return (
    <div>
      <div className="rounded-2xl bg-navy p-6 text-white">
        <p className="text-slate-300">Your score</p>
        <p className="text-[2.5rem] leading-tight font-bold">{result.score} <span className="text-2xl font-medium text-slate-300">/ {result.total}</span></p>
        <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
          {([['Right', result.correct, 'text-[#86efac]'], ['Wrong', result.wrong, 'text-[#fca5a5]'], ['Not answered', result.skipped, 'text-slate-200']] as const).map(([k, v, c]) => (
            <div key={k} className="rounded-xl bg-white/10 py-2.5"><dd className={`text-2xl font-bold ${c}`}>{v}</dd><dt className="text-sm text-slate-300">{k}</dt></div>
          ))}
        </dl>
        <p className="mt-3 text-sm text-slate-300">+{result.marksCorrect} for each right answer{result.marksWrong ? `, −${result.marksWrong} for each wrong one` : ''}.</p>
      </div>
      <h3 className="mt-7 mb-3 !text-lg">Answers</h3>
      <ol className="space-y-4">
        {result.questions.map((q, i) => (
          <li key={i} className="rounded-2xl border border-line p-4">
            <p className="font-semibold whitespace-pre-wrap text-navy"><span className="text-muted">{i + 1}. </span>{q.text}</p>
            {q.yours === null && <p className="mt-1 text-sm font-semibold text-muted">Not answered</p>}
            <ul className="mt-3 space-y-1.5">
              {q.options.map((text, o) => {
                const right = o === q.answer;
                const wrongPick = o === q.yours && !right;
                return (
                  <li key={o} className={`flex items-start gap-2.5 rounded-lg px-3 py-2 ${right ? 'bg-[#dcfce7] text-[#14532d]' : wrongPick ? 'bg-[#fee2e2] text-[#7f1d1d]' : ''}`}>
                    <span className="font-semibold">{LETTERS[o]}</span><span className="flex-1 whitespace-pre-wrap">{text}</span>
                    {right && <Check className="size-5 shrink-0" aria-label="Right answer" />}
                    {wrongPick && <X className="size-5 shrink-0" aria-label="Your answer" />}
                    {right && o === q.yours && <span className="sr-only">Your answer</span>}
                  </li>
                );
              })}
            </ul>
            {q.explanation && <p className="mt-3 rounded-lg bg-mist px-3 py-2 text-[0.9375rem] whitespace-pre-wrap"><span className="font-semibold text-navy">Explanation: </span>{q.explanation}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Opens a test: asks visitors to log in, then gives the paper with a timer, or the result once submitted. */
export function TestRunner({ slug, lesson, onClose }: { slug: string; lesson: Lesson | null; onClose: () => void }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const client = useQueryClient();
  const [session, setSession] = useState<TestSession | null>(null);
  const [error, setError] = useState<unknown>(null);
  useEffect(() => {
    setSession(null); setError(null);
    if (!lesson || !user) return;
    let current = true;
    contentService.startTest(slug, lesson.id).then((s) => current && setSession(s), (e) => current && setError(e));
    return () => { current = false; };
  }, [lesson?.id, user?.id]);
  const close = () => { client.invalidateQueries({ queryKey: ['lessons', slug] }); onClose(); };
  const blocked = !user || error;
  return (
    <Modal wide open={Boolean(lesson)} title={lesson?.title ?? ''} onClose={close}>
      {lesson && (
        <>
          <p className="-mt-3 mb-5 text-muted">{[lesson.subject, lesson.chapter, `${lesson.questionCount} questions`, `${lesson.durationMinutes} min`].filter(Boolean).join(' · ')}</p>
          {blocked ? (
            <div className="rounded-2xl bg-slate-100 p-8 text-center">
              <Lock className="mx-auto size-9 text-slate-400" aria-hidden />
              <p className="mt-3 text-lg font-semibold text-navy">{!user ? 'Log in to take this test.' : messageOf(error)}</p>
              {!user && <p className="mt-1 text-muted">Any student with an account can take it.</p>}
              {(!user || statusOf(error) === 401) && <Link to="/login" state={{ from: pathname }} onClick={onClose} className="btn btn-primary mt-5 !rounded-xl"><LogIn className="size-[18px]" aria-hidden />Log in</Link>}
            </div>
          ) : !session ? <Skeleton className="h-72 w-full rounded-2xl" />
            : session.status === 'submitted' ? <Result result={session.result} />
              : <Paper slug={slug} lesson={lesson} session={session} onResult={(result) => { setSession({ status: 'submitted', result }); client.invalidateQueries({ queryKey: ['lessons', slug] }); }} />}
        </>
      )}
    </Modal>
  );
}
