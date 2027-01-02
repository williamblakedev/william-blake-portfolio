"use client";

import { useCallback, useRef, useState } from "react";
import { site } from "@/content/site";
import type { FrameInfo } from "@/lib/conduction/engine";
import { LEVELS } from "@/lib/conduction/figures";
import { useWeave } from "./Root";

/** The level that goes missing in the post about this. */
const LOST = LEVELS.indexOf("T5");
/** Named on a phone, where there isn't room for all of them. */
const MAIN = ["C2", "T1", "L1", "S1"];

/** The exam's 28 levels on one thread. Leave a score out and it parts there, and the server says which one. */
export function Gap() {
  const c = site.conduction.more.gap;
  /** Undefined until someone has a go. Null once they've put it back. */
  const [picked, setPicked] = useState<number | null | undefined>(undefined);
  const [passed, setPassed] = useState(false);
  const onFrame = useCallback((f: FrameInfo) => {
    if (f.visible && f.signal > 1.4) setPassed(true);
  }, []);
  const missing = picked === undefined ? (passed ? LOST : null) : picked;
  const { elRef } = useWeave("gap", missing === null ? "whole" : `${missing}`, onFrame, picked !== undefined);
  const rowRef = useRef<HTMLDivElement>(null);
  const slideRef = useRef<HTMLInputElement>(null);
  /** Where a finger came down. It may only be scrolling past. */
  const downAt = useRef(0);
  const take = (x: number) => {
    const r = rowRef.current!.getBoundingClientRect();
    setPicked(Math.min(27, Math.max(0, Math.round(((x - r.left) / r.width) * 27))));
  };
  return (
    <div className="gap-row">
      {/* A press or a drag takes the level it's over. The slider is the same thing for a keyboard: its own stops don't line up with the thread. */}
      <div
        ref={elRef}
        className="gap-box"
        onPointerDown={(e) => {
          if (e.button) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          downAt.current = e.clientX;
          if (e.pointerType === "mouse") take(e.clientX);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId) && (e.pointerType === "mouse" || Math.abs(e.clientX - downAt.current) > 6)) take(e.clientX);
        }}
        onClick={(e) => take(e.clientX)}
      >
        <div ref={rowRef} className="gap-levels" aria-hidden="true">
          {LEVELS.map((l, i) => (
            <span key={l} className={`readout tick ${missing === i ? "is-out" : ""} ${MAIN.includes(l) ? "is-main" : ""}`} style={{ left: `${(i / 27) * 100}%` }}>
              {l}
            </span>
          ))}
        </div>
        <input
          ref={slideRef}
          type="range"
          min={-1}
          max={27}
          value={missing ?? -1}
          className="gap-slide"
          aria-label={c.label}
          aria-valuetext={missing === null ? c.none : LEVELS[missing]}
          onChange={(e) => setPicked(e.target.valueAsNumber < 0 ? null : e.target.valueAsNumber)}
        />
      </div>
      <div className="gap-foot" aria-live={picked === undefined ? "off" : "polite"}>
        {missing === null ? (
          <p key="whole" className="readout text-ink-2">
            {c.whole}
          </p>
        ) : (
          <>
            <p key="out" className="code text-signal">
              left.pinPrick: no score for {LEVELS[missing].replace("-", "_")}. Use &quot;NT&quot; if a level was not tested.
            </p>
            <button type="button" className="pick" onClick={() => {
                setPicked(null);
                // This button is about to go.
                slideRef.current?.focus({ preventScroll: true });
              }}>
              {c.back}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
