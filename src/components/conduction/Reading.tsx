"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { noteBroken } from "@/lib/broken";

/** The row that starts out misread, as it was in the real sample. */
const START = site.conduction.clinx.reading.rows.findIndex((r) => r.test === "Urea");

/**
 * The report passing through the line: what the page says on one side, what
 * the scan was read as on the other. Pick a number to misread it, and the
 * check that would catch it says why.
 */
export function Reading() {
  const c = site.conduction.clinx.reading;
  const [bad, setBad] = useState<number | null>(START);
  const [touched, setTouched] = useState(false);
  const figureRef = useRef<HTMLElement>(null);
  const fixRef = useRef<HTMLButtonElement>(null);
  const picks = useRef<(HTMLButtonElement | null)[]>([]);
  const last = useRef(START);

  const choose = (i: number | null) => {
    if (i !== null) {
      last.current = i;
      noteBroken({ reading: c.rows[i].test });
    }
    // Hold the space a flagged row needs, or the page below would jump up when it's corrected.
    const figure = figureRef.current;
    if (figure) figure.style.minHeight = i === null ? `${figure.offsetHeight}px` : "";
    setBad(i);
    setTouched(true);
  };

  useEffect(() => {
    if (!touched) return;
    // The branch of light follows the misread row, so have the line drawn again.
    window.dispatchEvent(new Event("conduction:moved"));
    // The button that was pressed has gone, so hand the keyboard to the one that replaced it.
    (bad === null ? picks.current[last.current] : fixRef.current)?.focus({ preventScroll: true });
  }, [bad, touched]);

  return (
    <figure ref={figureRef} className="reading rise">
      <table>
        <thead>
          <tr className="label text-ink-3">
            {c.columns.map((name) => (
              <th key={name} scope="col">
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {c.rows.map((r, i) => {
            const flagged = bad === i;
            return (
              // Until someone picks a number, phones light the misread row as the signal gets to it (Root.tsx).
              <tr key={r.test} className={flagged ? "is-flagged" : undefined} data-reach={i === START && !touched ? "" : undefined}>
                <th scope="row" data-light="rule" data-branch={flagged ? "rule" : undefined}>
                  <span>{r.test}</span>
                </th>
                <td>
                  <span>{r.page}</span>
                </td>
                <td>
                  {flagged ? (
                    <span key="flagged">
                      <span className="reading-wrong">{r.misread}</span>
                      <span className="reading-note">
                        <span className="label text-signal">{c.flag}</span>
                        <span>{c.why[r.check]}</span>
                        <button ref={fixRef} type="button" className="link reading-fix" onClick={() => choose(null)}>
                          {c.fix} {r.page}
                        </button>
                      </span>
                    </span>
                  ) : (
                    <button
                      key="read"
                      ref={(el) => {
                        picks.current[i] = el;
                      }}
                      type="button"
                      className="reading-pick"
                      onClick={() => choose(i)}
                    >
                      <span>{r.page}</span>
                      <span className="sr-only">. {c.misreadLabel}</span>
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p className="sr-only" role="status">
        {touched ? (bad === null ? c.clear : `${c.rows[bad].test}: ${c.flag}. ${c.why[c.rows[bad].check]}`) : ""}
      </p>
      <figcaption className="readout">
        <span>
          <span className="block text-ink-2">{touched && bad === null ? c.clear : c.tryIt}</span>
          <span className="block">{c.caption}</span>
        </span>
        <a href="/clinx#/reports/scan" className="link">
          {c.link}
        </a>
      </figcaption>
    </figure>
  );
}
