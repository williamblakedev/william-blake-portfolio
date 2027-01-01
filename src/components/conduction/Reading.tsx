"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { noteBroken } from "@/lib/broken";

/** The row that starts out misread, as it was in the real sample. */
const START = site.conduction.clinx.reading.rows.findIndex((r) => r.test === "Urea");

/**
 * The sample scan, printed straight onto the paper. Pick one of its numbers to
 * misread it, and the check in Clinx that would catch it says why.
 */
export function Reading() {
  const c = site.conduction.clinx.reading;
  const [bad, setBad] = useState<number | null>(START);
  const [touched, setTouched] = useState(false);
  const picks = useRef<(HTMLButtonElement | null)[]>([]);
  /** The row last picked, whether or not it's been put right since. */
  const [last, setLast] = useState(START);

  const choose = (i: number | null) => {
    if (i !== null) {
      setLast(i);
      noteBroken({ reading: c.rows[i].test });
    }
    setBad(i);
    setTouched(true);
  };

  useEffect(() => {
    if (!touched) return;
    // The ink runs along under the misread row, so have the line drawn again.
    window.dispatchEvent(new Event("conduction:moved"));
    // The button that puts it right has gone, so hand the keyboard back to the number.
    if (bad === null) picks.current[last]?.focus({ preventScroll: true });
  }, [bad, last, touched]);

  const row = c.rows[bad ?? last];

  return (
    <div className="reading">
      <figure>
        <div className="report">
          <div className="report-page">
            <Image src="/work/report.webp" alt={c.alt} width={1060} height={830} unoptimized className="block h-auto w-full" />
            {c.rows.map((r, i) => (
              <button
                key={r.test}
                ref={(el) => {
                  picks.current[i] = el;
                }}
                type="button"
                // The hero names this row, and links to it.
                id={r.test === "Platelets" ? "platelets" : undefined}
                className="report-pick"
                aria-pressed={bad === i}
                style={{ top: `${(r.y / 830) * 100}%` }}
                onClick={() => choose(bad === i ? null : i)}
              >
                <span className="sr-only">
                  {r.test} {r.page}. {c.misreadLabel}
                </span>
              </button>
            ))}
            {bad !== null ? <span className="report-rule" data-branch="rule" style={{ top: `${((c.rows[bad].y + 15) / 830) * 100}%` }} /> : null}
          </div>
        </div>
        <figcaption className="readout mt-6 text-ink-3">
          <span className="block text-ink-2">{c.tryIt}</span>
          <span className="block">{c.caption}</span>
        </figcaption>
      </figure>

      <div className="verdict" role="status">
        <p className="label text-ink-2"><span key={`${row.test} ${bad === null}`}>
            {row.test}, {bad === null ? c.right : c.read}
          </span></p>
        <p key={`${bad}`} className={`verdict-number display ${bad === null ? "text-ink" : "is-wrong"}`}>
          {bad === null ? row.page : row.misread}
        </p>
        {bad === null ? (
          <p key="clear" className="mt-5 max-w-[18rem] text-[1.125rem] leading-snug text-ink">
            {c.clear}
          </p>
        ) : (
          <div key="flag" className="mt-5">
            <p className="label text-signal">{c.flag}</p>
            <p className="mt-2 max-w-[18rem] text-[1.125rem] leading-snug text-ink">{c.why[row.check]}</p>
            <div className="mt-2 flex flex-wrap gap-x-7">
              <button type="button" className="way" onClick={() => choose(null)}>
                {c.fix} {row.page}
              </button>
              {row.test === c.post.test ? (
                <Link href={c.post.href} className="way is-side">
                  {c.post.label}
                </Link>
              ) : null}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
