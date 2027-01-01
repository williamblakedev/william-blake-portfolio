"use client";

import { useEffect, useSyncExternalStore } from "react";
import { site } from "@/content/site";
import { getBroken, getBrokenOnServer, watchBroken } from "@/lib/broken";
import { useStage } from "./Root";

/**
 * What the visitor broke on the way down, and what happened each time. The
 * line keeps a scar beside each one: a dead gap, with the light going round it.
 */
export function Record() {
  const broken = useSyncExternalStore(watchBroken, getBroken, getBrokenOnServer);
  return Object.values(broken).some(Boolean) ? <Broken /> : null;
}

/** Mounted late, so nothing in here can wait for the page's own reveal (.rise) or light (data-light). */
function Broken() {
  const c = site.conduction.record;
  const reading = site.conduction.clinx.reading;
  const broken = useSyncExternalStore(watchBroken, getBroken, getBrokenOnServer);
  const { elRef, handleRef } = useStage("rail");

  const row = reading.rows.find((r) => r.test === broken.reading);
  const items = [
    { ...c.line, did: broken.line ? c.line.did : null, then: broken.line === "out" ? c.line.out : c.line.then },
    { ...c.reading, did: row ? `${c.reading.did} ${row.test}: ${row.page} → ${row.misread}.` : null, then: row ? reading.why[row.check] : "" },
    { ...c.cord, did: broken.cord ? `${c.cord.did} ${broken.cord}.` : null, then: c.cord.then },
    { ...c.pole, did: broken.pole ? `${c.pole.did} ${broken.pole}.` : null, then: c.pole.then },
    { ...c.misread, did: broken.misread ? `${c.misread.did} ${broken.misread.page} → ${broken.misread.text}.` : null, then: broken.misread ? `It was ${broken.misread.sure} ${c.misread.then}` : "" },
  ];
  const count = items.filter((i) => i.did).length;
  const marks = items.map((i) => (i.did ? 1 : 0)).join("");
  const title = c.titles[Math.max(0, count - 1)];

  useEffect(() => {
    // Redraw only this stretch of the line, so nothing on screen is rebuilt while it's being broken.
    if (handleRef.current) handleRef.current.params.scars = marks;
  }, [marks, handleRef]);

  return (
    <section id="record" aria-labelledby="record-title" className="relative py-[6vh]">
      <div ref={elRef} className="rail-col" aria-hidden="true" />
      <div className="col-wide">
        <div className="near-text">
          <h2 id="record-title" className="display text-[clamp(2.6rem,1.6rem+3.6vw,5.4rem)] text-ink">
            <span key={title}>{title}</span>
          </h2>
          <p className="prose-body mt-6">{c.some}</p>
        </div>
        <ol className="mt-12">
          {items
            .filter((item) => item.did)
            .map((item) => (
              <li key={item.name}>
                <article data-branch="rule" data-scar="" className="far-row record-row">
                  <h3 className="font-display text-[clamp(1.7rem,1.2rem+1.9vw,3rem)] leading-[1.08] font-bold tracking-tight [font-variation-settings:'wdth'_114]">
                    <span key={item.did}>{item.did}</span>
                  </h3>
                  <div className="past-line">
                    <p key={item.then} className="max-w-[20rem] text-[1.125rem] leading-snug text-signal">
                      {item.then}
                    </p>
                  </div>
                </article>
              </li>
            ))}
        </ol>
      </div>
    </section>
  );
}
