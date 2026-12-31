"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";

export type Outcome = "waiting" | "approved" | "rejected" | "blocked";

const DEMO = site.conduction.systems.demo;
type Request = { node: string; call: string; why: string; approved?: string; rejected?: string; blocked?: string };
const REQUESTS: readonly Request[] = DEMO.requests;

const VERDICT = { approved: "Approved", rejected: "Rejected", blocked: "Blocked" } as const;

/**
 * The visitor is the person in the loop. Each request waits at the gate in the
 * figure until they decide; one never gets that far.
 */
export function Approval({ onChange }: { onChange: (node: string, outcome: Outcome) => void }) {
  const [step, setStep] = useState(0);
  const [log, setLog] = useState<Outcome[]>([]);
  const panelRef = useRef<HTMLDivElement>(null);
  const moveFocus = useRef(false);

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

  const decide = (o: Outcome) => {
    moveFocus.current = true;
    setLog((l) => [...l, o]);
  };
  const next = () => {
    moveFocus.current = true;
    const n = step + 1;
    // A request for something that doesn't exist is refused without asking.
    if (REQUESTS[n]?.blocked) setLog((l) => [...l, "blocked"]);
    setStep(n);
  };
  const restart = () => {
    moveFocus.current = true;
    setLog([]);
    setStep(0);
  };

  return (
    <div ref={panelRef} role="group" aria-label={DEMO.label} data-light="panel" className="approval">
      <div className="flex items-baseline justify-between gap-4">
        <p className="label text-signal">{request ? (outcome === "waiting" ? DEMO.asks : VERDICT[outcome]) : DEMO.logTitle}</p>
        <p className="readout whitespace-nowrap text-ink-3">{request ? `${step + 1} of ${REQUESTS.length}` : null}</p>
      </div>

      <div aria-live="polite">
        {request ? (
          <>
            <p key={`${step}${outcome}`} className="approval-ask toy-in">
              {outcome === "waiting" ? request.why : request[outcome]}
            </p>
            <p className="readout mt-3 break-words text-ink-2">{request.call}</p>
          </>
        ) : (
          <ol className="readout mt-3 space-y-1.5 text-ink-2">
            {REQUESTS.map((r, i) => (
              <li key={r.call} className="flex justify-between gap-4">
                <span className="truncate">{r.call}</span>
                <span className={log[i] === "approved" ? "text-signal" : "text-ink"}>{VERDICT[log[i] as keyof typeof VERDICT]}</span>
              </li>
            ))}
          </ol>
        )}
      </div>

      <div className="mt-5 flex gap-3">
        {!request ? (
          <button type="button" className="approval-btn" onClick={restart}>
            Start again
          </button>
        ) : outcome === "waiting" ? (
          <>
            <button type="button" className="approval-btn is-yes" onClick={() => decide("approved")}>
              Approve
            </button>
            <button type="button" className="approval-btn" onClick={() => decide("rejected")}>
              Reject
            </button>
          </>
        ) : (
          <button type="button" className="approval-btn" onClick={next}>
            {step + 1 < REQUESTS.length ? "Next request" : "See the log"}
          </button>
        )}
      </div>
    </div>
  );
}
