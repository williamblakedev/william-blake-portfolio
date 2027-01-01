"use client";

import { useState } from "react";
import { healthNz } from "@/content/work";

const copy = healthNz.sheet;

/** A paper score sheet with a sum that's wrong, beside one that does its own. */
export function Sheet() {
  const [scores, setScores] = useState<number[]>(copy.rows.map((r) => r.score));
  const [checked, setChecked] = useState(false);
  const [touched, setTouched] = useState(false);
  const total = scores.reduce((a, b) => a + b, 0);
  const wrong = total !== copy.written;

  return (
    <div className="over-line self-center">
      <div className="worksheet paper">
        <p className="label text-ink">{copy.label}</p>
        <ul className="mt-4">
          {copy.rows.map((r, n) => (
            <li key={r.level} className="worksheet-row">
              <span className="label w-9 text-ink">{r.level}</span>
              <span className="grow text-ink-2">{r.muscle}</span>
              <button
                type="button"
                className="worksheet-score"
                style={{ "--n": n } as React.CSSProperties}
                aria-label={`${r.level}, ${r.muscle}: ${scores[n]} out of 5. Change it`}
                onClick={() => {
                  setScores((s) => s.map((v, i) => (i === n ? (v + 1) % 6 : v)));
                  setTouched(true);
                  setChecked(true);
                }}
              >
                {scores[n]}
              </button>
            </li>
          ))}
        </ul>
        <dl className="worksheet-totals">
          <div>
            <dt className="readout text-ink-2">{copy.onPaper}</dt>
            <dd className="worksheet-hand">
              <span data-wrong={checked && wrong ? "" : undefined}>{copy.written}</span>
            </dd>
          </div>
          <div aria-live="polite">
            <dt className="readout text-ink-2">{copy.inApp}</dt>
            <dd className="display worksheet-sum">{checked ? total : <span aria-label="not worked out yet">?</span>}</dd>
          </div>
        </dl>
      </div>
      {/* Solid, so the line stays behind the words. */}
      <div className="worksheet-say bg-bg">
        <p className="text-[1.25rem] leading-snug text-ink" role="status">
          {!checked ? copy.ask : !wrong ? copy.right : touched ? copy.changed : copy.found}
        </p>
        {/* One button throughout, so pressing it never takes the keyboard's place away. */}
        <p className="mt-1 flex flex-wrap items-center gap-x-5">
          <button
            type="button"
            className="link inline-flex min-h-11 cursor-pointer items-center text-[1.0625rem]"
            onClick={() => {
              if (checked) setScores(copy.rows.map((r) => r.score));
              setTouched(false);
              setChecked(!checked);
            }}
          >
            {checked ? copy.again : copy.check}
          </button>
          {checked ? <span className="readout text-ink-2">{copy.hint}</span> : null}
        </p>
        <p className="readout text-ink-3">{copy.note}</p>
      </div>
    </div>
  );
}
