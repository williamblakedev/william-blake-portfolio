"use client";

import { useEffect, useRef, useSyncExternalStore } from "react";
import { site } from "@/content/site";
import { getBroken, getBrokenOnServer, watchBroken } from "@/lib/broken";
import { useStage } from "./Root";

/**
 * What the visitor broke on the way down, and what happened each time. The
 * line keeps a scar beside each one: a dead gap, with the light going round it.
 */
export function Record() {
  const c = site.conduction.record;
  const reading = site.conduction.clinx.reading;
  const broken = useSyncExternalStore(watchBroken, getBroken, getBrokenOnServer);
  const { elRef, handleRef } = useStage("rail");
  const titleRef = useRef<HTMLHeadingElement>(null);

  const row = reading.rows.find((r) => r.test === broken.reading);
  const items = [
    { ...c.line, href: "#main", did: broken.line ? c.line.did : null, then: broken.line === "out" ? c.line.out : c.line.then },
    { ...c.reading, href: "#clinx", did: row ? `${c.reading.did} ${row.test}: ${row.page} → ${row.misread}.` : null, then: row ? reading.why[row.check] : "" },
    { ...c.cord, href: "#nerve", did: broken.cord ? `${c.cord.did} ${broken.cord}.` : null, then: c.cord.then },
    { ...c.pole, href: "#grid", did: broken.pole ? `${c.pole.did} ${broken.pole}.` : null, then: c.pole.then },
  ];
  const count = items.filter((i) => i.did).length;
  const marks = items.map((i) => (i.did ? 1 : 0)).join("");
  const title = c.titles[count];

  useEffect(() => {
    // Redraw only this stretch of the line, so nothing on screen is rebuilt while it's being broken.
    if (handleRef.current) handleRef.current.params.scars = marks;
    // The heading's lit copy (light.ts) was made from the words it had then.
    const lit = titleRef.current?.querySelector<HTMLElement>(".lit-copy");
    if (lit) lit.dataset.t = title;
  }, [marks, title, handleRef]);

  return (
    <section id="record" aria-labelledby="record-title" className="relative py-[8vh]">
      <div ref={elRef} className="rail-col" aria-hidden="true" />
      <div className="col-wide">
        <div className="near-text">
          <h2 ref={titleRef} id="record-title" data-light="text" className="display rise text-[clamp(2.6rem,1.6rem+3.6vw,5.4rem)] text-ink">
            <span key={title}>{title}</span>
          </h2>
          <p className="rise prose-body mt-6">
            {count ? (
              <span key="some">{c.some}</span>
            ) : (
              <span key="none">
                <span data-needs-gl="">{c.none}</span>
                <span data-without-gl="">{c.noneWithoutGl}</span>
              </span>
            )}
          </p>
        </div>
        <ol className="mt-14">
          {items.map((item) => (
            // Without WebGL only the Clinx table can be broken, so the rest aren't offered.
            // An attribute, not a class: Root.tsx adds `is-in` to the class, and React would wipe it on a change.
            <li key={item.name} className="rise" data-needs-gl={item.href === "#clinx" || item.did ? undefined : ""}>
              <article data-light="rule" data-branch="rule" data-scar={item.did ? "" : undefined} className="far-row record-row">
                <h3 className="font-display text-[clamp(1.7rem,1.2rem+1.9vw,3rem)] leading-[1.08] font-bold tracking-tight [font-variation-settings:'wdth'_114]">
                  <span key={item.did ?? "whole"} className={item.did ? "text-ink" : "text-ink-3"}>
                    {item.did ?? item.name}
                  </span>
                </h3>
                <div className="past-line">
                  {item.did ? (
                    <p key={item.then} className="max-w-[20rem] text-[1.125rem] leading-snug text-signal">
                      {item.then}
                    </p>
                  ) : (
                    <a key="try" href={item.href} className="link inline-flex min-h-11 items-center text-[1.0625rem]">
                      {c.tryIt}
                      <span className="sr-only">: {item.name}</span>
                    </a>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
