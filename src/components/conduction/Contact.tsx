"use client";

import { useCallback, useRef } from "react";
import type { FrameInfo } from "@/lib/conduction/engine";
import { site } from "@/content/site";
import { CopyEmail } from "@/components/CopyEmail";
import { FindMe } from "@/components/FindMe";
import { useStage, useWeave } from "./Root";

export function Contact() {
  const emailRef = useRef<HTMLSpanElement>(null);
  // The light gets to the end of the line, and goes on under the address while the threads write it out.
  const onFrame = useCallback((f: FrameInfo) => {
    const el = emailRef.current;
    if (f.visible && f.signal > 0.97 && el && !el.dataset.lit) el.dataset.lit = "1";
  }, []);
  const { elRef } = useStage("ending", { onFrame });
  const { elRef: writing } = useWeave("address", site.email);
  const { contact } = site.conduction;
  return (
    <section id="contact" aria-labelledby="contact-title" className="relative pt-[10vh] pb-[7vh]">
      <div ref={elRef} className="rail-col" aria-hidden="true" />
      <div className="col-text">
        <h2 id="contact-title" data-light="text" className="display rise text-[clamp(2.6rem,1.6rem+3.6vw,5.4rem)] text-ink">
          {contact.title}
        </h2>
        <p className="rise prose-body mt-8">{contact.body}</p>
      </div>
      <div className="col-wide">
        <div ref={writing} data-weave="" className="address-box gl-room" aria-hidden="true">
          {/* Written out this big, people will press it. The real link is underneath. */}
          <a href={`mailto:${site.email}`} tabIndex={-1} className="address-press" />
        </div>
      </div>
      <div className="col-text">
        <p className="rise address-text">
          <a
            href={`mailto:${site.email}`}
            className="group inline-flex flex-wrap items-baseline gap-x-3 font-display text-[clamp(1rem,4.6vw,1.25rem)] min-[900px]:text-[clamp(1.3rem,0.5rem+1.6vw,2.1rem)] font-semibold tracking-tight text-ink [font-variation-settings:'wdth'_110] hover:text-signal-hot"
          >
            <span ref={emailRef} className="email-line break-all underline decoration-signal/60 decoration-1 underline-offset-[0.24em] group-hover:decoration-signal">
              {site.email}
            </span>
          </a>
        </p>
        <CopyEmail className="mt-4" />
        <FindMe className="rise find-me mt-14 max-w-[31rem] text-[1.1875rem] text-ink-2" />
      </div>
    </section>
  );
}
