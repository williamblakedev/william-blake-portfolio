"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import type { FrameInfo } from "@/lib/conduction/engine";
import { Rail } from "./Rail";
import { useWeave } from "./Root";

const { freelance } = site.conduction;
const JOBS = freelance.jobs;
/** How long the tangle is left to look at, in ms. */
const TANGLED = 3400;
type Job = (typeof JOBS)[number]["id"];

/** One tangle with everything in it. Pick a job, and its scraps come out of it as the tool I'd build. */
export function Freelance() {
  const c = freelance;
  const [picked, setPicked] = useState<Job | null>(null);
  const [begun, setBegun] = useState(false);
  const [passed, setPassed] = useState(false);
  // Left alone, the first one comes out by itself, once there's been time to see the tangle.
  const timer = useRef(0);
  const onFrame = useCallback((f: FrameInfo) => {
    if (f.visible && f.signal > 0) setBegun(true);
    if (f.visible && f.signal > 0.25) timer.current ||= window.setTimeout(() => setPassed(true), TANGLED);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  const id = picked ?? (passed ? JOBS[0].id : null);
  const job = JOBS.find((j) => j.id === id);
  const { elRef, layout } = useWeave("jobs", id ?? "tangle", onFrame, !!picked);
  const marks = layout?.anchors.marks;

  return (
    <section id="freelance" aria-labelledby="freelance-title" className="relative py-[9vh]">
      <Rail />
      <div className="col-wide">
        <div className="near-text">
          <h2 id="freelance-title" data-light="text" className="display rise text-[clamp(2.3rem,1.4rem+3.4vw,5.2rem)] text-ink">
            {c.title}
          </h2>
          <p className="prose-body rise mt-6 max-w-[40rem]">{c.body}</p>
        </div>
        <div className="jobs">
          <div role="group" aria-label={c.label} className="jobs-picks">
            {JOBS.map((j) => (
              <button key={j.id} type="button" className="pick is-large" aria-pressed={id === j.id} onClick={() => setPicked(j.id)}>
                {j.name}
              </button>
            ))}
          </div>
          <div ref={elRef} className="jobs-box gl-room" data-job={id ?? "tangle"} data-begun={begun || picked ? "" : undefined} aria-hidden="true">
            {marks
              ? JOBS.flatMap((j, k) =>
                  j.scraps.map((s, i) => {
                    const at = marks[k * 4 + i];
                    return (
                      <div
                        key={s.mess}
                        className={`scrap ${id === j.id ? "is-sorted" : ""} ${"ask" in s ? "is-ask" : ""}`}
                        style={{ transform: `translate(${at.x}px, ${at.y}px)`, width: at.w, "--n": i } as React.CSSProperties}
                      >
                        <span className="scrap-mess">{s.mess}</span>
                        <span className="scrap-what">{s.what}</span>
                        <span className="scrap-when">{s.when}</span>
                      </div>
                    );
                  }),
                )
              : null}
            {marks ? (
              <div className={`scrap-days ${id === "bookings" ? "is-on" : ""}`}>
                {c.days.map((d) => (
                  <span key={d}>{d}</span>
                ))}
              </div>
            ) : null}
          </div>
          <div className="jobs-say" aria-live={picked ? "polite" : "off"}>
            <p key={id ?? ""} className="toy-in text-[1.1875rem] leading-snug text-ink">
              {job ? job.build : c.before}
            </p>
            {/* What the picture shows, for anyone who can't see it. */}
            {job ? (
              <ul className="jobs-list sr-only">
                {job.scraps.map((s) => (
                  <li key={s.mess}>
                    {s.what}: {s.when}
                  </li>
                ))}
              </ul>
            ) : null}
            <p className="readout mt-4 text-ink-3">{c.note}</p>
          </div>
          <p className="jobs-ways">
            <Link href="/services" className="way">
              {c.cta}
            </Link>
            <Link href="/services/mcp-servers" className="way is-side">
              {c.mcp}
            </Link>
          </p>
        </div>
      </div>
    </section>
  );
}
