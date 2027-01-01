"use client";

import { useEffect, useRef } from "react";
import { Rail } from "./Rail";

/** The line of light opens out into a sheet of paper, and closes back into the line below it. */
export function Paper({ id, labelledBy, kind, className = "", children }: { id: string; labelledBy: string; kind: "clinx" | "paper"; className?: string; children: React.ReactNode }) {
  const core = useRef<HTMLDivElement>(null);
  const sheet = useRef<HTMLElement>(null);

  // The canvas only draws the sheet near the screen. Further off it keeps its own paper, so anything reading the page sees dark ink on paper, not on black.
  useEffect(() => {
    const el = sheet.current!;
    const io = new IntersectionObserver((entries) => el.toggleAttribute("data-near", entries[entries.length - 1].isIntersecting), { rootMargin: "50% 0px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The nav turns to paper while there's paper under it.
  useEffect(() => {
    const root = document.documentElement;
    // Only clears what this sheet set: there's more than one on the page.
    let over = false;
    const set = (on: boolean) => {
      if (on) root.dataset.over = "paper";
      else if (over) delete root.dataset.over;
      over = on;
    };
    const io = new IntersectionObserver((entries) => set(entries[entries.length - 1].isIntersecting), { rootMargin: "0px 0px -96% 0px" });
    if (core.current) io.observe(core.current);
    return () => {
      io.disconnect();
      set(false);
    };
  }, []);

  return (
    <section ref={sheet} id={id} aria-labelledby={labelledBy} className={`paper relative ${className}`}>
      <div data-sheet="" className="paper-sheet" />
      <Rail kind={kind} />
      <div ref={core} className="paper-core" aria-hidden="true" />
      <div className="paper-body relative">{children}</div>
    </section>
  );
}
