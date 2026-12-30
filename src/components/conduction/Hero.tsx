"use client";

import { site } from "@/content/site";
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
  const { elRef } = useStage("hero");
  const { hero } = site.conduction;

  return (
    <section
      ref={elRef}
      aria-labelledby="hero-name"
      className="relative min-h-[640px] overflow-hidden"
      style={{ height: "100svh" }}
    >
      <div className="col-wide relative h-full">
        <p className="label enter absolute bottom-[83%] text-ink-2" style={{ "--d": "200ms" } as React.CSSProperties}>
          {hero.kicker}
        </p>

        <h1
          id="hero-name"
          className="display-name enter absolute top-[19%] text-[clamp(3.6rem,13.2vw,13.5rem)] text-ink"
          style={{ "--d": "320ms" } as React.CSSProperties}
        >
          William
          <br />
          Blake<span className="text-signal">.</span>
        </h1>

        {/* Desktop: the statement sits above the line column, where the cable is clear. */}
        <div
          className="enter absolute top-[19%] right-0 hidden w-[calc(var(--stage-w)*0.62)] min-[900px]:block"
          style={{ "--d": "700ms" } as React.CSSProperties}
        >
          <p className="font-serif text-[clamp(1.4rem,1.1rem+0.9vw,2.1rem)] leading-[1.25] text-balance text-ink">
            {hero.line}
          </p>
          <p className="mt-5 text-[clamp(1.1rem,1rem+0.35vw,1.35rem)] leading-normal text-ink">{hero.now}</p>
          <HeroLink />
        </div>

        <div
          className="enter absolute top-[calc(19%+clamp(3.6rem,13.2vw,13.5rem)*1.85)] max-w-[34ch] min-[900px]:hidden"
          style={{ "--d": "700ms" } as React.CSSProperties}
        >
          <p className="font-serif text-[1.4rem] leading-snug text-ink">{hero.line}</p>
          <p className="mt-3 text-[1.1rem] leading-normal text-ink">{hero.now}</p>
          <HeroLink />
        </div>

        <div
          className="enter absolute bottom-[6%] left-0 flex items-center gap-4"
          style={{ "--d": "1100ms" } as React.CSSProperties}
        >
          <a href="#work" className="label group flex items-center gap-3 text-ink-2 transition-colors hover:text-ink">
            <span className="block h-px w-10 bg-signal transition-all group-hover:w-16" aria-hidden="true" />
            Follow the line
          </a>
          <span className="readout gl-only hidden text-ink-3 [@media(hover:hover)]:inline">{hero.hint}</span>
        </div>
      </div>
    </section>
  );
}
