"use client";

import { useCallback, useState } from "react";
import { site } from "@/content/site";
import type { FrameInfo } from "@/lib/conduction/engine";
import { useWeave } from "./Root";

type Scans = "familiar" | "unfamiliar";

/** A hundred threads, one for each 1 in 100 misreads. The ones the model caught write the number, and the ones it missed hang loose. */
export function Caught() {
  const c = site.conduction.more.caught;
  const [scans, setScans] = useState<Scans | null>(null);
  const [passed, setPassed] = useState(false);
  // Left alone, it goes on to the harder set as the signal goes by.
  const onFrame = useCallback((f: FrameInfo) => {
    if (f.visible && f.signal > 1.3) setPassed(true);
  }, []);
  const now = scans ?? (passed ? "unfamiliar" : "familiar");
  const { elRef } = useWeave("caught", now, onFrame, !!scans);
  return (
    <div className="caught">
      <div ref={elRef} className="caught-box gl-room" aria-hidden="true" />
      <div className="caught-foot">
        <div role="group" aria-label={c.label} className="flex gap-x-7">
          {(["familiar", "unfamiliar"] as const).map((s) => (
            <button key={s} type="button" className="pick" aria-pressed={now === s} onClick={() => setScans(s)}>
              {c[s].name}
            </button>
          ))}
        </div>
        <p className="readout text-ink-2" aria-live={scans ? "polite" : "off"}>
          <span key={now}>
            {c[now].say} <span className="gl-room">{c.each}</span>
          </span>
        </p>
      </div>
    </div>
  );
}
