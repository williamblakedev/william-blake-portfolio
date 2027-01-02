"use client";

import { useState } from "react";
import { site } from "@/content/site";
import { KINDS, type Kind } from "@/lib/untangle/answer";
import { Paper } from "../conduction/Paper";
import { askedAbout, choose, quoteOf, useJourney } from "./store";
import { Turning } from "./Turning";

/** The end of the line: the message as one page someone could act on, with the visitor's own decision in it. */
export function Brief() {
  const { journey: copy, mess: sorter } = site.conduction;
  const j = useJourney();
  const [copied, setCopied] = useState(false);
  if (!j) return null;
  const asked = askedAbout(j.answer);
  const of = (kind: Kind) => j.answer.items.filter((i) => i.kind === kind);

  const said = (i: (typeof j.answer.items)[number]) => (i === asked ? ` (${j.choice === "yes" ? copy.approved : j.choice === "no" ? copy.rejected : copy.waiting})` : "");
  const text = [j.answer.gist, ...KINDS.filter((k) => of(k).length).map((k) => [sorter.kinds[k], ...of(k).map((i) => `- ${i.text}${said(i)}`)].join("\n")), `${copy.asSent}\n${j.mess}`].join("\n\n");
  // Mail apps give up on very long links.
  const mail = `mailto:${site.email}?subject=${encodeURIComponent(copy.subject)}&body=${encodeURIComponent(text.length > 1700 ? `${text.slice(0, 1700)}…` : text)}`;

  const group = (kind: Kind) =>
    of(kind).length ? (
      <section key={kind} className="brief-group">
        <h3>{sorter.kinds[kind]}</h3>
        <ul>
          {of(kind).map((i) => (
            <li key={`${i.from}-${i.text}`} data-choice={i === asked ? j.choice ?? "waiting" : undefined}>
              <span className="brief-item">{i.text}</span>
              <span className="brief-quote">
                {sorter.quote} “{quoteOf(j.mess, i)}”
              </span>
              {i === asked ? (
                <span className="brief-choice">
                  <span role="status">{j.choice === "yes" ? copy.approved : j.choice === "no" ? copy.rejected : copy.waiting}</span>
                  <button type="button" aria-pressed={j.choice === "yes"} onClick={() => choose(j.choice === "yes" ? null : "yes")}>
                    {copy.approve}
                  </button>
                  <button type="button" aria-pressed={j.choice === "no"} onClick={() => choose(j.choice === "no" ? null : "no")}>
                    {copy.reject}
                  </button>
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      </section>
    ) : null;

  return (
    <Paper id="brief" labelledBy="brief-title" kind="paper">
      <div className="col-wide brief">
        <header>
          <p className="brief-lead">{j.saved ? copy.briefMadeUp : copy.briefYours}</p>
          <h2 id="brief-title" className="display">
            {j.answer.gist}
          </h2>
        </header>
        <div className="brief-cols">
          <div>{(["do", "when"] as const).map(group)}</div>
          <div>{(["know", "ask"] as const).map(group)}</div>
          {j.piece ? (
            <figure>
              <Turning piece={j.piece} label={sorter.made(j.piece.thing)} />
              <figcaption>
                <strong>{j.piece.title}</strong>
                {copy.wire}
              </figcaption>
            </figure>
          ) : null}
        </div>
        <div className="brief-end">
          <a className="go" href={mail}>
            {copy.send}
          </a>
          <button
            type="button"
            className="way is-side"
            onClick={() =>
              navigator.clipboard?.writeText(text).then(
                () => setCopied(true),
                () => {},
              )
            }
          >
            <span aria-live="polite">{copied ? sorter.copied : copy.copy}</span>
          </button>
          <a className="way is-side" href="#mess">
            {copy.another}
          </a>
          <p className="brief-note">{copy.sendNote}</p>
        </div>
      </div>
    </Paper>
  );
}
