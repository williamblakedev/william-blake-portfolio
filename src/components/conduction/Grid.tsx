"use client";

import { useCallback, useEffect, useRef } from "react";
import { site } from "@/content/site";
import type { Pole } from "@/lib/conduction/figures";
import type { FrameInfo } from "@/lib/conduction/engine";
import { Chapter, Stack } from "./Chapter";
import { useStage } from "./Root";

export function Grid() {
  const c = site.conduction.grid;
  const polesRef = useRef<Pole[]>([]);
  const scanRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const marksRef = useRef<HTMLDivElement>(null);
  const shown = useRef(-2);
  const widthRef = useRef(0);

  const onFrame = useCallback((f: FrameInfo) => {
    const poles = polesRef.current;
    const scan = scanRef.current;
    if (!f.visible || !poles.length || !scan || !tagRef.current) return;
    let at = -1;
    for (let i = 0; i < poles.length; i++) if (poles[i].u <= f.signal + 1e-4) at = i;
    if (at === shown.current) return;
    shown.current = at;
    // Every pole the signal has passed keeps its result.
    for (const m of marksRef.current?.children ?? []) {
      (m as HTMLElement).dataset.done = Number((m as HTMLElement).dataset.i) <= at ? "1" : "0";
    }
    if (at < 0) {
      scan.style.opacity = "0";
      return;
    }
    const p = poles[at];
    scan.style.opacity = "1";
    // Keep the frame and its label inside the stage at the last pole.
    const x = Math.min(p.x - 40, widthRef.current - 84);
    // The line comes down onto the first pole, so its label steps aside.
    scan.dataset.first = at === 0 ? "1" : "0";
    scan.dataset.end = x > widthRef.current * 0.5 ? "1" : "0";
    scan.style.transform = `translate(${x}px, ${p.top - 34}px)`;
    scan.dataset.fault = p.fault ? "1" : "0";
    // Restart the sweep for this pole.
    const beam = scan.querySelector<HTMLElement>(".scan-beam");
    if (beam) {
      beam.style.animation = "none";
      void beam.offsetWidth;
      beam.style.animation = "";
    }
    tagRef.current.textContent = `Pole ${String(at + 1).padStart(2, "0")} · ${p.fault ? "split crossarm" : "clear"}`;
  }, []);

  const { elRef, sectionRef, layout } = useStage("grid", { onFrame });
  const poles = layout?.anchors.poles;

  useEffect(() => {
    polesRef.current = poles ?? [];
    widthRef.current = layout?.w ?? 0;
    shown.current = -2;
  }, [poles, layout]);

  const height = poles?.length ? poles[0].base - poles[0].top + 46 : 0;

  const overlay = poles?.length ? (
    <div className="gl-only pointer-events-none absolute inset-0" aria-hidden="true">
      <div
        ref={scanRef}
        data-fault="0"
        className="group absolute top-0 left-0 w-20 opacity-0 transition-[transform,opacity] duration-500 ease-out"
        style={{ height }}
      >
        <span className="absolute top-0 left-0 h-3 w-3 border-t border-l border-ink-2 group-data-[fault=1]:border-signal" />
        <span className="absolute top-0 right-0 h-3 w-3 border-t border-r border-ink-2 group-data-[fault=1]:border-signal" />
        <span className="absolute bottom-0 left-0 h-3 w-3 border-b border-l border-ink-2 group-data-[fault=1]:border-signal" />
        <span className="absolute right-0 bottom-0 h-3 w-3 border-r border-b border-ink-2 group-data-[fault=1]:border-signal" />
        <span className="scan-beam" />
        <span
          ref={tagRef}
          className="readout absolute -top-6 left-0 whitespace-nowrap text-ink-2 group-data-[first=1]:left-15 group-data-[end=1]:right-0 group-data-[end=1]:left-auto group-data-[fault=1]:text-signal"
        />
      </div>
      <div ref={marksRef}>
        {poles.map((p, i) => (
          <span
            key={i}
            data-i={i}
            data-done="0"
            data-fault={p.fault ? "1" : "0"}
            className="readout absolute -translate-x-1/2 text-ink-2 opacity-0 transition-opacity duration-500 data-[done=1]:opacity-100 data-[fault=1]:text-signal"
            // The line comes down just right of the last pole.
            style={{ left: i === poles.length - 1 ? p.x - 11 : p.x, top: p.base + 10 }}
          >
            {p.fault ? "Fault" : "OK"}
          </span>
        ))}
      </div>
      <p className="readout absolute left-0 text-ink-3 max-[899px]:left-4 min-[900px]:max-w-[calc(100%-6rem)]" style={{ top: poles[0].base + 44 }}>
        {c.caption}
      </p>
    </div>
  ) : null;

  return (
    <Chapter
      id="grid"
      index={c.index}
      name={c.name}
      org={c.org}
      role={c.role}
      dates={c.dates}
      title={c.title}
      body={c.body}
      sectionRef={sectionRef}
      elRef={elRef}
      overlay={overlay}
      short
    >
      <p className="rise mt-12 flex items-baseline gap-4">
        <span className="display text-[clamp(3rem,2rem+3vw,5rem)] text-signal">95%</span>
        <span className="max-w-[16rem] text-base leading-snug text-ink-2">accuracy and recall on pole-imagery fault detection</span>
      </p>
      <Stack items={c.stack} />
    </Chapter>
  );
}
