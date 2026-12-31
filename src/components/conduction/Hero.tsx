"use client";

import { useState } from "react";
import { site } from "@/content/site";
import type { BreakState } from "@/lib/conduction/break";
import { getBroken, noteBroken } from "@/lib/broken";
import { useStage } from "./Root";

function HeroLink() {
  const { demo } = site.conduction.hero;
  return (
    <a href={demo.href} className="link mt-3 inline-flex min-h-11 items-center text-base">
      {demo.label}
    </a>
  );
}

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
        <p className="label enter absolute bottom-[83%] text-ink-2" style={{ "--d": "200ms" } as React.CSSProperties}>
          {hero.kicker}
        </p>

        <div
          className="display-name enter absolute top-[19%] text-[length:var(--name-size)] text-ink"
          style={{ "--d": "320ms" } as React.CSSProperties}
        >
          <h1 id="hero-name">
            William
            <br />
            Blake<span className="hero-dot text-signal">.</span>
          </h1>
          {/* The cable's light (name.ts). It's CSS content, so find, copy and screen readers only meet the name once.
              Beside the name, not in it: added to the heading later, it made Chrome repaint and re-time the whole name (LCP). */}
          <span className="name-light" data-t={"William\nBlake"} aria-hidden="true" />
        </div>

        {/* Desktop: the statement sits above the line column, where the cable is clear. */}
        <div
          className="enter absolute top-[19%] right-0 hidden w-[calc(var(--stage-w)*0.62)] min-[900px]:block"
          style={{ "--d": "700ms" } as React.CSSProperties}
        >
          <p className="font-serif text-[clamp(1.4rem,1.1rem+0.9vw,max(2.1rem,min(1.55vw,2.75vh)))] leading-[1.25] text-balance text-ink">
            {hero.line}
          </p>
          <p className="mt-5 text-[clamp(1.1rem,1rem+0.35vw,max(1.35rem,min(0.95vw,1.7vh)))] leading-normal text-ink">{hero.now}</p>
          <HeroLink />
        </div>

        <div
          className="enter absolute top-[calc(19%+var(--name-size)*1.85)] max-w-[34ch] min-[900px]:hidden"
          style={{ "--d": "700ms" } as React.CSSProperties}
        >
          <p className="font-serif text-[1.4rem] leading-snug text-ink">{hero.line}</p>
          <p className="mt-3 text-[1.1rem] leading-normal text-ink">{hero.now}</p>
          <HeroLink />
        </div>

        <div
          className="enter absolute bottom-[6%] left-0 flex items-center gap-x-4 max-[899px]:flex-col max-[899px]:items-start"
          style={{ "--d": "1100ms" } as React.CSSProperties}
        >
          <a href="#work" className="label group flex min-h-11 items-center gap-3 text-ink-2 transition-colors hover:text-ink">
            <span className="block h-px w-10 bg-signal transition-all group-hover:w-16" aria-hidden="true" />
            Follow the line
          </a>
          <span className="readout gl-room flex min-h-11 items-center gap-[0.6em] text-ink-3">
            {state === "whole" ? <span className="hidden motion-safe:[@media(hover:hover)]:inline">{hero.hint}</span> : null}
            <span className="sr-only" role="status">
              {state === "broken" ? hero.broken : state === "mended" ? hero.mended : ""}
            </span>
            {/* Each label has its own element: a browser's page translation replaces bare text, and React would then fail to remove it.
                The button says what happened, rather than hiding, so the keyboard keeps its place. With reduced motion the line stays broken until asked. */}
            <button
              type="button"
              className={`link min-h-11 cursor-pointer motion-reduce:first-letter:uppercase [@media(hover:none)]:first-letter:uppercase ${state === "whole" ? "" : "motion-safe:cursor-default motion-safe:no-underline"}`}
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
        </div>
      </div>
    </section>
  );
}
