"use client";

import Link from "next/link";
import { useState } from "react";
import { site } from "@/content/site";
import type { BreakState } from "@/lib/conduction/break";
import { getBroken, noteBroken } from "@/lib/broken";
import { useStage } from "./Root";

export function Hero() {
  const [state, setState] = useState<BreakState>("whole");
  const { elRef, handleRef } = useStage("hero", {
    onBreak: (next) => {
      setState(next);
      if (next === "broken") noteBroken({ line: "out" });
      // A lost context also reports "whole", with nothing drawn as broken any more.
      else if (getBroken().line === "out") noteBroken({ line: "mended" });
    },
  });
  const { hero } = site.conduction;

  return (
    <section
      ref={elRef}
      aria-labelledby="hero-name"
      data-break={state}
      className="relative min-h-[640px] overflow-hidden"
      style={{ height: "100svh" }}
    >
      <div className="col-wide relative h-full">
        <div className="hero-head display-name enter" style={{ "--d": "320ms" } as React.CSSProperties}>
          <h1 id="hero-name">
            <span className="hero-kicker">
              <span className="hero-who">{hero.name}</span> <span className="hero-role">{hero.role}</span>
            </span>{" "}
            {/* Two lines where there's room, three on a phone. */}
            Give me
            <br className="min-[900px]:hidden" /> the
            <br className="max-[899px]:hidden" /> messy
            <br className="min-[900px]:hidden" /> part<span className="hero-dot text-signal">.</span>
          </h1>
          {/* The cable's light (name.ts). It's CSS content, so find, copy and screen readers only meet the words once.
              Beside them, not in them: added to the heading later, it made Chrome repaint and re-time the whole heading (LCP). */}
          <span className="name-light" data-t={"Give me\nthe messy\npart"} data-wide={"Give me the\nmessy part"} aria-hidden="true" />
        </div>

        <p className="hero-say enter" style={{ "--d": "700ms" } as React.CSSProperties}>
          {hero.say} <span>{hero.now}</span>
        </p>

        <div
          className="enter absolute bottom-[6%] left-0 flex items-center gap-x-6 max-[899px]:flex-col max-[899px]:items-start"
          style={{ "--d": "1100ms" } as React.CSSProperties}
        >
          <a href="#mess" className="hero-go group">
            Follow the line
            <span className="hero-go-line" aria-hidden="true" />
          </a>
          <span className="readout gl-room flex min-h-11 items-center gap-[0.3em] text-ink-3">
            <span className="sr-only" role="status">
              {state === "broken" ? hero.broken : state === "mended" ? hero.mended : ""}
            </span>
            {/* Each label has its own element: a browser's page translation replaces bare text, and React would then fail to remove it.
                The button says what happened, rather than hiding, so the keyboard keeps its place. With reduced motion the line stays broken until asked. */}
            <button
              type="button"
              className={`snap min-h-11 cursor-pointer ${state === "whole" ? "" : "motion-safe:cursor-default"}`}
              data-line={state}
              onClick={() => {
                if (handleRef.current) handleRef.current.params.trip = true;
              }}
            >
              {state === "whole" ? <span key="whole">{hero.breakLabel}</span> : null}
              {state === "broken" ? (
                <>
                  <span className="motion-reduce:hidden">{hero.broken}</span>
                  <span className="motion-safe:hidden">{hero.mendLabel}</span>
                </>
              ) : null}
              {state === "mended" ? <span key="mended">{hero.mended}</span> : null}
            </button>
          </span>
          <nav aria-label={hero.ways.label} className="mt-1 flex gap-x-7 min-[900px]:hidden">
            <a href="#work" className="way">
              {hero.ways.work}
            </a>
            <Link href="/cv" className="way">
              {hero.ways.cv}
            </Link>
            <a href={`mailto:${site.email}`} className="way">
              {hero.ways.email}
            </a>
          </nav>
        </div>
      </div>
    </section>
  );
}
