"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import type { Pole } from "@/lib/conduction/figures";
import type { FrameInfo } from "@/lib/conduction/engine";
import { noteBroken } from "@/lib/broken";
import { useStage } from "./Root";
import { useAsked } from "./useAsked";
import { Claim, WorkingCard } from "@/components/Working";

/** Set large, and the start of the claim its label finishes. */
const FIGURE = "95%";

/** The frame round the top of a pole: its corner, width and height. */
const frame = (p: Pole) => {
  const w = Math.max(30, p.arm * 2.5);
  const y = p.top - 8 - p.arm * 0.25;
  // Just the crossarm: that's the part being checked.
  return { x: p.x - w / 2, y, w, h: Math.max(26, p.arm * 1.7) };
};

/** Dusk over the lines. The page's own line comes down the nearest pole, and the check runs away along the rest. */
export function Grid() {
  const c = site.conduction.grid;
  const polesRef = useRef<Pole[]>([]);
  const scanRef = useRef<HTMLDivElement>(null);
  const tagRef = useRef<HTMLSpanElement>(null);
  const shown = useRef(-2);
  /** The pole someone last broke or mended. The check stays there until the signal reaches another. */
  const picked = useRef<{ pole: number; from: number } | null>(null);
  const [touched, setTouched] = useState(false);

  const onFrame = useCallback((f: FrameInfo) => {
    const poles = polesRef.current;
    const scan = scanRef.current;
    if (!f.visible || !poles.length || !scan || !tagRef.current) return;
    let reached = -1;
    for (let i = 0; i < poles.length; i++) if (poles[i].u <= f.signal + 1e-4) reached = i;
    // -3 holds it through the journey here from a link.
    if (picked.current && picked.current.from === -2) picked.current.from = reached;
    if (picked.current && picked.current.from !== -3 && picked.current.from !== reached) picked.current = null;
    const at = picked.current?.pole ?? reached;
    if (at === shown.current) return;
    shown.current = at;
    const p = poles[at];
    scan.style.opacity = p ? "1" : "0";
    if (!p) return;
    const box = frame(p);
    scan.style.transform = `translate(${box.x}px, ${box.y}px)`;
    scan.style.width = `${box.w}px`;
    scan.style.height = `${box.h}px`;
    scan.dataset.fault = p.fault ? "1" : "0";
    scan.dataset.side = f.mobile && at > 1 ? "left" : "right";
    tagRef.current.textContent = `Pole ${at + 1}: ${p.fault ? "split crossarm" : "clear"}`;
  }, []);

  const { elRef, sectionRef, handleRef, layout } = useStage("grid", { onFrame });
  const poles = layout?.anchors.poles;

  useEffect(() => {
    polesRef.current = poles ?? [];
    shown.current = -2;
    // A phone has fewer poles than a wide screen, so a picked one may be gone.
    if (picked.current && picked.current.pole >= polesRef.current.length) picked.current = null;
  }, [poles]);

  const pick = (i: number) => {
    const next = poles?.[i].fault ? -1 : i;
    picked.current = { pole: i, from: -2 };
    setTouched(true);
    if (next >= 0) noteBroken({ pole: next + 1 });
    if (handleRef.current) handleRef.current.params.pole = next;
  };

  const fault = poles?.findIndex((p) => p.fault) ?? -1;

  const arrive = useRef(0);
  useEffect(() => () => clearTimeout(arrive.current), []);
  useAsked(!!poles?.length, (show) => {
    if (show !== "fault") return;
    const pole = fault < 0 ? 1 : fault;
    const held = { pole, from: -3 };
    picked.current = held;
    shown.current = -2;
    if (handleRef.current) handleRef.current.params.pole = pole;
    // Once there, the check follows the signal again.
    clearTimeout(arrive.current);
    arrive.current = window.setTimeout(() => {
      held.from = -2;
    }, 3000);
  });

  return (
    <>
    <section id="grid" ref={sectionRef} aria-labelledby="grid-title" data-chapter={c.org} className="dusk relative">
      <div ref={elRef} className="dusk-stage">
        <div className="col-wide dusk-head">
          <p className="org">{c.org}</p>
          <h2 id="grid-title" className="display mt-5 text-[clamp(2.1rem,1.2rem+3.2vw,4.8rem)] text-ink">
            {c.title}
          </h2>
        </div>

        {poles?.length ? (
          <>
            <div className="gl-only pointer-events-none absolute inset-0" aria-hidden="true">
              <div ref={scanRef} data-fault="0" className="scan group">
                <span className="is-tl" />
                <span className="is-tr" />
                <span className="is-bl" />
                <span className="is-br" />
                <span ref={tagRef} className="scan-tag readout" />
              </div>
            </div>
            <div className="gl-only pointer-events-none absolute inset-0" role="group" aria-label={c.tryIt}>
              {poles
                .map((p, i) => {
                  const box = frame(p);
                  // Never wider than the gap to the next pole.
                  const w = Math.min(Math.max(44, box.w), poles[i + 1] ? Math.max(24, (p.x - poles[i + 1].x) * 1.1) : 44);
                  return (
                    <button
                      key={i}
                      type="button"
                      className="pole-pick"
                      style={{ left: p.x, top: box.y, height: Math.max(44, p.base - box.y), width: w }}
                      aria-label={`${p.fault ? c.mendPole : c.breakPole} ${i + 1}`}
                      onClick={() => pick(i)}
                    />
                  );
                })}
              <span className="sr-only" role="status">
                {!touched ? "" : fault < 0 ? "Every pole is clear." : `Pole ${fault + 1}: split crossarm found.`}
              </span>
            </div>
          </>
        ) : null}

        <div className="col-wide dusk-foot">
          <p className="dusk-stat">
            <span className="display text-[clamp(3rem,2rem+3.6vw,5.6rem)] text-signal">{FIGURE}</span>
            <span className="max-w-[14rem] text-base leading-snug text-ink-2 min-[900px]:max-w-[11rem]">
              <Claim id="pole-95" lead={`${FIGURE} `} text={c.stat} />
            </span>
          </p>
          <div className="max-w-[31rem]">
            <p className="text-base leading-normal text-ink min-[900px]:text-[1.1875rem]">{c.body}</p>
            <p className="mt-3 text-[0.95rem] text-ink-2">
              {c.role}, <span className="whitespace-nowrap">{c.dates}</span>
            </p>
            <p className="dusk-way">
              <Link href="/work/top-energy" className="way">
                How it was trained
              </Link>
              <span className="readout gl-room text-ink-2">{c.tryIt}</span>
            </p>
          </div>
        </div>
      </div>
    </section>
    <WorkingCard id="pole-95" />
    </>
  );
}
