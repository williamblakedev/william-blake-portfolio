"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";

export type Outcome = "waiting" | "approved" | "rejected" | "blocked" | "undone";

const DEMO = site.conduction.systems.demo;
type Request = { node: string; call: string; why: string; approved?: string; rejected?: string; blocked?: string; undone?: string };
const REQUESTS: readonly Request[] = DEMO.requests;

const VERDICT = { approved: "Approved", rejected: "Rejected", blocked: "Blocked", undone: "Undone" } as const;

/** Each press puts a new button under the pointer. The second half of a double click mustn't answer something nobody has read. */
const SETTLE_MS = 350;

/**
 * The visitor is the person in the loop. Each request waits at the gate in the
 * figure until they decide; one never gets that far. A yes floods the panel
 * upwards, towards the request it lets go. A no falls back down.
 */
export function Approval({ onChange, id }: { /** For a link to land on. */ id?: string; onChange: (node: string, outcome: Outcome) => void }) {
  const [step, setStep] = useState(0);
  const [log, setLog] = useState<Outcome[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);
  const changedAt = useRef(-Infinity);

  const request = REQUESTS[step];
  const outcome: Outcome = log[step] ?? "waiting";

  useEffect(() => {
    if (request) onChange(request.node, log[step] ?? "waiting");
  }, [request, step, log, onChange]);

  // The pressed button is gone after each step, so carry focus to the next one.
  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    panelRef.current?.querySelector("button")?.focus({ preventScroll: true });
  }, [step, log]);

  /** Whether this press counts. If it does, the panel is about to change. */
  const press = () => {
    const now = performance.now();
    if (now - changedAt.current < SETTLE_MS) return false;
    changedAt.current = now;
    moveFocus.current = true;
    return true;
  };

  const decide = (o: Outcome) => {
    if (!press()) return;
    // Phones that can, answer in the hand too: one tap for yes, two for no.
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) navigator.vibrate?.(o === "approved" ? 14 : [8, 45, 8]);
    setLog((l) => [...l, o]);
  };
  const undo = () => {
    if (!press()) return;
    setLog((l) => [...l.slice(0, -1), "undone"]);
  };
  const next = () => {
    if (!press()) return;
    const n = step + 1;
    // A request for something that doesn't exist is refused without asking.
    if (REQUESTS[n]?.blocked) setLog((l) => [...l, "blocked"]);
    setStep(n);
  };
  const restart = () => {
    if (!press()) return;
    setLog([]);
    setStep(0);
  };

  return (
    <div ref={panelRef} id={id} role="group" aria-label={DEMO.label} data-light="panel" className="approval">
      {request && outcome !== "waiting" ? (
        <span key={`${step}${outcome}`} className={`approval-flash is-${outcome}`} aria-hidden="true">
          <span />
        </span>
      ) : null}

      <div className="approval-body">
        <div className="flex items-baseline justify-between gap-4">
          <p className="label text-ink-2">{!request ? DEMO.logTitle : outcome === "waiting" ? DEMO.asks : outcome === "blocked" ? DEMO.stopped : DEMO.answered}</p>
          <p className="readout whitespace-nowrap text-ink-3">{request ? `${step + 1} of ${REQUESTS.length}` : null}</p>
        </div>

        <div aria-live="polite">
          {!request ? (
            <ol className="approval-log">
              {REQUESTS.map((r, i) => (
                <li key={r.call}>
                  <span className="code truncate text-ink-2">{r.call}</span>
                  <span className={log[i] === "approved" ? "text-signal" : "text-ink"}>{log[i] === "undone" ? DEMO.both : VERDICT[log[i] as keyof typeof VERDICT]}</span>
                </li>
              ))}
            </ol>
          ) : outcome === "waiting" ? (
            <div key={`${step}ask`} className="toy-in">
              <p className="approval-ask">{request.why}</p>
              <p className="code mt-3 break-words text-ink-2">{request.call}</p>
            </div>
          ) : (
            <div key={`${step}${outcome}`} className={`approval-verdict is-${outcome}`}>
              <p className="display">{VERDICT[outcome]}</p>
              <p className="mt-2 text-[1.0625rem] leading-snug text-ink">{request[outcome]}</p>
              {/* Nobody was asked about this one, so show what it tried. */}
              {outcome === "blocked" ? <p className="code mt-2 break-words text-ink-2">{request.call}</p> : null}
            </div>
          )}
        </div>
      </div>

      {/* Keyed, so a new button never starts with the last one's light still on it. */}
      <div className="approval-switch">
        {!request ? (
          <button key="restart" type="button" onClick={restart}>
            <span>Start again</span>
          </button>
        ) : outcome === "waiting" ? (
          <>
            <button key="yes" type="button" className="is-yes" onClick={() => decide("approved")}>
              <span>Approve</span>
            </button>
            <button key="no" type="button" className="is-no" onClick={() => decide("rejected")}>
              <span>Reject</span>
            </button>
          </>
        ) : (
          <>
            <button key="next" type="button" onClick={next}>
              <span>{step + 1 < REQUESTS.length ? "Next request" : "See the log"}</span>
            </button>
            {outcome === "approved" && request.undone ? (
              <button key="undo" type="button" className="is-undo" onClick={undo}>
                <span>{DEMO.undo}</span>
              </button>
            ) : null}
          </>
        )}
      </div>
    </div>
  );
}
