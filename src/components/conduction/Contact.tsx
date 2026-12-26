"use client";

import { site } from "@/content/site";
import { CopyEmail } from "@/components/CopyEmail";
import { useStage } from "./Root";

export function Contact() {
  const { elRef } = useStage("terminal");
  const { contact } = site.conduction;
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative pt-[14vh] pb-[18vh]">
      <div ref={elRef} className="rail-col" aria-hidden="true" />
      <div className="col-text">
        <h2 id="contact-title" className="display rise sweep text-[clamp(2.6rem,1.6rem+3.6vw,5.4rem)] text-ink">
          {contact.title}
        </h2>
        <p className="rise prose-body mt-8">{contact.body}</p>
        <p className="rise mt-12">
          <a
            href={`mailto:${site.email}`}
            className="group inline-flex flex-wrap items-baseline gap-x-3 font-display text-[clamp(1rem,4.6vw,1.25rem)] min-[900px]:text-[clamp(1.3rem,0.5rem+1.6vw,2.1rem)] font-semibold tracking-tight text-ink [font-variation-settings:'wdth'_110] hover:text-signal-hot"
          >
            <span className="break-all underline decoration-signal/60 decoration-1 underline-offset-[0.2em] group-hover:decoration-signal">
              {site.email}
            </span>
          </a>
        </p>
        <CopyEmail className="mt-4" />
        <ul className="rise label mt-14 flex flex-wrap gap-x-8 text-ink-2">
          <li>
            <a href={site.cv} className="inline-flex min-h-11 items-center hover:text-ink" download>
              CV (PDF)
            </a>
          </li>
          <li>
            <a href={site.linkedin} className="inline-flex min-h-11 items-center hover:text-ink" target="_blank" rel="noreferrer">
              LinkedIn
            </a>
          </li>
          <li>
            <a href={site.githubProfile} className="inline-flex min-h-11 items-center hover:text-ink" target="_blank" rel="noreferrer">
              GitHub
            </a>
          </li>
          <li>
            <a href={site.huggingFace} className="inline-flex min-h-11 items-center hover:text-ink" target="_blank" rel="noreferrer">
              Hugging Face
            </a>
          </li>
        </ul>
      </div>
    </section>
  );
}
