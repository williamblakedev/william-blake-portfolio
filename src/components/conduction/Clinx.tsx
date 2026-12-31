"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { Film } from "./Film";
import { Rail } from "./Rail";
import { Reading } from "./Reading";

/** The line of light opens out into a sheet of paper, the report is read on it, and it closes back into the line. */
export function Clinx() {
  const { clinx } = site.conduction;
  const project = site.projects.find((p) => p.name === "Clinx")!;
  const paper = useRef<HTMLDivElement>(null);

  // The nav turns to paper while there's paper under it.
  useEffect(() => {
    const root = document.documentElement;
    const io = new IntersectionObserver((entries) => (entries[entries.length - 1].isIntersecting ? (root.dataset.over = "paper") : delete root.dataset.over), {
      rootMargin: "0px 0px -96% 0px",
    });
    if (paper.current) io.observe(paper.current);
    return () => {
      io.disconnect();
      delete root.dataset.over;
    };
  }, []);

  return (
    <section id="clinx" aria-labelledby="clinx-title" className="paper relative scroll-mt-[-20vh]">
      <div data-sheet="" className="paper-sheet" />
      <Rail kind="clinx" />
      <div ref={paper} className="paper-core" aria-hidden="true" />
      <div className="paper-body relative">
        <div className="col-wide">
          <p className="label rise text-signal">{clinx.label}</p>
          <h2 id="clinx-title" className="display rise mt-6 text-[clamp(2.2rem,9.6vw,11.5rem)] text-ink">
            {clinx.title.map((line) => (
              <span key={line} className="block">
                {line}{" "}
              </span>
            ))}
          </h2>
        </div>
        <Reading />
        <div className="col-wide over-line rise mt-[11vh]">
          <Film name="clinx" title="Clinx" label={clinx.film} />
          <div className="film-notes">
            <p className="max-w-[34rem] text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-snug text-ink">{clinx.body}</p>
            <div>
              <p className="flex flex-wrap items-center gap-x-8 gap-y-2">
                <a href="/clinx" className="approval-btn is-yes inline-flex items-center">
                  {clinx.cta}
                </a>
                <a href={project.href} className="link inline-flex min-h-11 items-center text-base" target="_blank" rel="noreferrer">
                  Source on GitHub
                </a>
              </p>
              <p className="readout mt-4 leading-relaxed text-ink-3">{project.stack.join(" / ")}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
