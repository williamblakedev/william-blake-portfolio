"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { site } from "@/content/site";
import type { Level } from "@/lib/conduction/figures";
import type { FrameInfo } from "@/lib/conduction/engine";
import { noteBroken } from "@/lib/broken";
import { Chapter, Stack } from "./Chapter";
import { useStage } from "./Root";
import { useAsked } from "./useAsked";

// Labels shown at rest; every level is reachable by hover and the stepper.
const SHOWN = new Set(["C2", "C5", "T1", "T6", "T12", "L3", "S1", "S4-5"]);

export function Nerve() {
  const c = site.conduction.nerve;
  const readoutRef = useRef<HTMLSpanElement>(null);
  const bigRef = useRef<HTMLSpanElement>(null);
  const captionRef = useRef<HTMLSpanElement>(null);
  const labelsRef = useRef<HTMLDivElement>(null);
  const levelsRef = useRef<Level[]>([]);
  const [cut, setCut] = useState<number | null>(null);
  const [hover, setHover] = useState<number | null>(null);
  const upBtn = useRef<HTMLButtonElement>(null);

  const onFrame = useCallback(
    (f: FrameInfo) => {
      const levels = levelsRef.current;
      if (!f.visible || !levels.length || !readoutRef.current) return;
      const limit = cut === null ? f.signal : Math.min(f.signal, (levels[cut].u + levels[cut + 1].u) / 2);
      let at = -1;
      for (let i = 0; i < levels.length; i++) if (levels[i].u <= limit + 1e-4) at = i;
      const text =
        cut !== null
          ? `Cut below ${levels[cut].label}, no signal past it`
          : at < 0
            ? ""
            : `Signal at ${levels[at].label}`;
      if (readoutRef.current.textContent !== text) readoutRef.current.textContent = text;
      const big = at < 0 ? "" : levels[at].label;
      if (bigRef.current && bigRef.current.textContent !== big) bigRef.current.textContent = big;
      const caption = at < 0 ? "" : at === cut ? "No signal past here" : "Signal";
      if (captionRef.current && captionRef.current.textContent !== caption) captionRef.current.textContent = caption;
      const nodes = labelsRef.current?.children;
      if (nodes) {
        for (let i = 0; i < nodes.length; i++) {
          const el = nodes[i] as HTMLElement;
          const idx = Number(el.dataset.i);
          const lit = idx <= at ? "1" : "0";
          if (el.dataset.lit !== lit) el.dataset.lit = lit;
        }
      }
    },
    [cut],
  );

  const { elRef, sectionRef, handleRef, layout } = useStage("spine", { onFrame });
  const levels = useMemo(() => layout?.anchors.levels ?? [], [layout]);
  // Engine callbacks read this; keep it in sync with the latest layout.
  // and push the chosen cut to the engine as a position along the cord.
  useEffect(() => {
    levelsRef.current = levels;
    const h = handleRef.current;
    if (h && levels.length) h.params.cut = cut === null ? 1 : (levels[cut].u + levels[cut + 1].u) / 2;
  }, [levels, cut, handleRef]);

  const applyCut = (idx: number | null) => {
    setCut(idx);
    if (idx !== null) noteBroken({ cord: levels[idx].label });
  };

  // Shown, not recorded as something the visitor broke.
  useAsked(levels.length > 0, (show) => {
    const idx = levels.findIndex((l) => l.label === show);
    if (idx >= 0) setCut(idx);
  });

  const nearest = (clientY: number, rectTop: number) => {
    const y = clientY - rectTop;
    let best = 0;
    for (let i = 0; i < levels.length; i++) {
      if (Math.abs(levels[i].y - y) < Math.abs(levels[best].y - y)) best = i;
    }
    return Math.min(best, levels.length - 2);
  };

  const cx = levels[0]?.x ?? 0;
  const top = levels[0]?.y ?? 0;
  const bottom = levels[levels.length - 1]?.y ?? 0;
  const head = layout?.anchors.head ?? 0;
  // Where levels sit close together, the one being pointed at or cut takes the place of its neighbours.
  const labelled = new Set<number>();
  const clear = (i: number) => [...labelled].every((p) => Math.abs(levels[p].y - levels[i].y) >= 17);
  for (const i of [hover, cut]) if (i !== null && clear(i)) labelled.add(i);
  levels.forEach((l, i) => {
    if (SHOWN.has(l.label) && clear(i)) labelled.add(i);
  });

  const overlay = levels.length ? (
    <div className="gl-only absolute inset-0">
      <p className="readout absolute top-[var(--readout-top)] w-max -translate-x-full text-right text-signal max-[899px]:hidden min-[900px]:top-[max(var(--readout-top),4.5rem)]"
        style={{ left: cx - head - 20, maxWidth: cx - head - 20, "--readout-top": `${top - 58}px` } as React.CSSProperties}
      >
        <span ref={readoutRef} />
      </p>

      {/* Phones: the level the signal has reached, large, in the clear space beside the head. */}
      <p className="absolute top-[10.4rem] left-[var(--gut)] max-w-[6.5rem] min-[900px]:hidden" aria-hidden="true">
        <span ref={bigRef} className="display block min-h-[1em] text-[2.25rem] whitespace-nowrap text-signal" />
        <span ref={captionRef} className="readout mt-2 block min-h-[1.4em] leading-snug text-ink-2" />
      </p>

      <div ref={labelsRef} aria-hidden="true">
        {levels.map((l, i) =>
          labelled.has(i) ? (
            <span
              key={l.label}
              data-i={i}
              className="readout tick bg-bg/75 pl-1 absolute -translate-x-full -translate-y-1/2 pr-1 text-ink-3 transition-colors duration-300 data-[lit=1]:text-ink-2"
              style={{ left: cx - 16, top: l.y }}
            >
              {l.label}
            </span>
          ) : null,
        )}
      </div>

      {/* Pointer: hover the cord to pick a level, click to cut below it. */}
      <div
        aria-hidden="true"
        className="absolute cursor-crosshair"
        style={{ left: cx - 70, width: 140, top: top - 10, height: bottom - top + 20 }}
        onPointerMove={(e) => e.pointerType !== "touch" && setHover(nearest(e.clientY, e.currentTarget.parentElement!.getBoundingClientRect().top))}
        onPointerLeave={() => setHover(null)}
        onClick={(e) => {
          const idx = nearest(e.clientY, e.currentTarget.parentElement!.getBoundingClientRect().top);
          applyCut(cut === idx ? null : idx);
        }}
      />
      {hover !== null ? (
        <span
          className="readout pointer-events-none absolute -translate-y-1/2 bg-bg/80 px-2 py-1 text-ink"
          style={{ left: cx + 18, top: (levels[hover].y + levels[hover + 1].y) / 2 }}
        >
          {cut === hover ? "Click to heal" : `Cut below ${levels[hover].label}`}
        </span>
      ) : null}

      <div
        className="absolute flex flex-col gap-2 max-[899px]:top-20 max-[899px]:left-[var(--gut)] min-[900px]:top-[max(var(--controls-top),4.5rem)] min-[900px]:right-0 min-[900px]:items-end min-[900px]:text-right"
        style={{ "--controls-top": `${top - 62}px` } as React.CSSProperties}
        role="group"
        aria-label="Simulate a spinal cord injury"
      >
        <span className="label text-ink-3">Simulate an injury</span>
        <div className="flex items-center gap-1">
          {/* Not `disabled` at either end: that drops the keyboard's place. */}
          <button
            ref={upBtn}
            type="button"
            className="link readout min-h-11 min-w-11 text-left cursor-pointer aria-disabled:cursor-default aria-disabled:opacity-30"
            aria-label="Move the injury up one level"
            aria-disabled={cut === 0}
            onClick={() => applyCut(cut === null ? 11 : Math.max(0, cut - 1))}
          >
            Up
          </button>
          <span className="readout min-w-[5.25rem] text-center text-ink">
            <span aria-hidden="true">{cut === null ? "None" : `Below ${levels[cut].label}`}</span>
            <span className="sr-only" role="status">
              {cut === null ? "No injury" : `Injury below ${levels[cut].label}, no signal past it`}
            </span>
          </span>
          <button
            type="button"
            className="link readout min-h-11 min-w-11 min-[900px]:text-right cursor-pointer aria-disabled:cursor-default aria-disabled:opacity-30"
            aria-label="Move the injury down one level"
            aria-disabled={cut === levels.length - 2}
            onClick={() => applyCut(cut === null ? 11 : Math.min(levels.length - 2, cut + 1))}
          >
            Down
          </button>
        </div>
        {cut !== null ? (
          <button type="button" className="readout text-ink-2 underline underline-offset-4 hover:text-ink max-[899px]:absolute max-[899px]:-top-3 max-[899px]:left-full max-[899px]:ml-1 max-[899px]:h-10 max-[899px]:px-2" onClick={() => {
              applyCut(null);
              // This button goes away, so hand the keyboard to the one beside it.
              upBtn.current?.focus({ preventScroll: true });
            }}>
            Clear
          </button>
        ) : null}
      </div>
    </div>
  ) : null;

  return (
    <Chapter
      id="nerve"
      org={c.org}
      role={c.role}
      dates={c.dates}
      title={c.title}
      body={c.body}
      working="health-nz-production"
      sectionRef={sectionRef}
      elRef={elRef}
      overlay={overlay}
      pin
    >
      <p className="rise gl-room mt-10 max-w-[34rem] text-[1.125rem] leading-relaxed text-ink">
        {c.tryIt}
      </p>
      <Stack items={c.stack} />
      <p className="rise mt-6 flex flex-wrap items-center gap-x-8 gap-y-2">
        <Link href={c.tool.href} className="go">
          {c.tool.cta}
        </Link>
        <Link href="/work/health-nz" className="way is-side">
          How we built it
        </Link>
        <a href={c.source} className="way is-side" target="_blank" rel="noreferrer">
          Source on GitHub
        </a>
      </p>
      <figure className="rise mt-8 max-w-[34rem]">
        <Image src={c.tool.still} alt={c.tool.stillAlt} width={1500} height={960} sizes="(min-width: 900px) 34rem, 90vw" className="w-full" />
        <figcaption className="readout mt-3 text-ink-3">{c.tool.note}</figcaption>
      </figure>
      <figure className="rise mt-12 max-w-[34rem]">
        <div data-light="photo">
        <Image
          src={c.photo}
          alt={c.photoAlt}
          width={1200}
          height={600}
          sizes="(min-width: 900px) 34rem, 90vw"
          className="photo aspect-[2/1] w-full object-cover"
        />
        </div>
        <figcaption className="readout mt-3 text-ink-3">{c.photoCaption}</figcaption>
      </figure>
    </Chapter>
  );
}
