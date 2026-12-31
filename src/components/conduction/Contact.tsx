"use client";

import { profiles, site } from "@/content/site";
import { CopyEmail } from "@/components/CopyEmail";
import { useStage } from "./Root";

export function Contact() {
  const { elRef } = useStage("ending");
  const { contact } = site.conduction;
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative pt-[14vh] max-[899px]:pb-[clamp(320px,60vw,480px)] min-[900px]:pb-[7vh]">
      <div ref={elRef} className="rail-col" aria-hidden="true" />
      <div className="col-text">
        <h2 id="contact-title" data-light="text" className="display rise text-[clamp(2.6rem,1.6rem+3.6vw,5.4rem)] text-ink">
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
          {profiles.map((profile) => (
            <li key={profile.href}>
              <a href={profile.href} className="inline-flex min-h-11 items-center hover:text-ink" target="_blank" rel="me noreferrer">
                {profile.label}
                <span className="ml-2 normal-case text-ink-3">{profile.handle}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
