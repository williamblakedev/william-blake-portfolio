"use client";

import { useRef, useState } from "react";
import { site } from "@/content/site";

/** Trivia on Tap, in miniature: three questions about this page. */
export function Quiz() {
  const { quiz } = site.conduction.more;
  const [at, setAt] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const line = useRef<HTMLParagraphElement>(null);
  const q = quiz.questions[at];
  const done = at >= quiz.questions.length;

  const pick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    if (i === q.right) setScore((s) => s + 1);
  };
  const next = () => {
    setPicked(null);
    setAt(done ? 0 : at + 1);
    if (done) setScore(0);
    // The button that was pressed is going away, and this reads out what comes next.
    requestAnimationFrame(() => line.current?.focus({ preventScroll: true }));
  };

  return (
    <div className="toy" data-light="panel" role="group" aria-label={quiz.title}>
      <p className="label flex justify-between gap-4 text-ink-2">
        <span>{quiz.title}</span>
        <span className="readout">{`${done ? quiz.questions.length : at + 1}/${quiz.questions.length}`}</span>
      </p>
      <div key={at} className="toy-in toy-ask mt-4">
        <p ref={line} tabIndex={-1} className="outline-none font-display text-[clamp(1.35rem,1.1rem+0.9vw,1.9rem)] leading-[1.15] font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]">
          {done ? <span key="end">{quiz.ends[score]}</span> : <span key="ask">{q.ask}</span>}
        </p>
        {done ? null : (
          <div className="mt-5 flex flex-wrap gap-2">
            {q.answers.map((a, i) => (
              <button key={a} type="button" className="toy-pick" aria-disabled={picked !== null} data-mark={picked === null ? undefined : i === q.right ? "right" : i === picked ? "wrong" : "off"} onClick={() => pick(i)}>
                {a}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="mt-4 flex min-h-11 flex-wrap max-[899px]:min-h-[6.25rem] items-center gap-x-6">
        <p role="status" className="text-[1.0625rem] text-ink-2">
          {picked === null ? null : <span key={at}>{`${picked === q.right ? quiz.yes : `${quiz.no} ${q.answers[q.right]}.`} ${q.why}`}</span>}
        </p>
        {picked !== null || done ? (
          <button type="button" onClick={next} className="link min-h-11 cursor-pointer text-base">
            {done ? <span key="again">{quiz.again}</span> : <span key="next">{quiz.next}</span>}
          </button>
        ) : null}
      </div>
    </div>
  );
}
