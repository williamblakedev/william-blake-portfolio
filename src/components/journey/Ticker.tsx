"use client";

import { useEffect, useRef } from "react";
import { site } from "@/content/site";
import { askedAbout, useJourney } from "./store";

/** Sections where the message is already on screen as itself. */
const SHOWN = ["#main > section:first-of-type", "#clinx", "#brief", "#contact"];
/** Where it steps out to the edge, clear of a picture. */
const SCENES = ["#work", "#nerve", "#grid", "#background"];

/**
 * The visitor's words, running down the page beside the line. Their to-do is
 * marked in them from the moment it's asked about, with whatever they said.
 */
export function Ticker() {
  const j = useJourney();
  const copy = site.conduction.journey;
  const box = useRef<HTMLAnchorElement>(null);
  const strip = useRef<HTMLSpanElement>(null);
  const mark = useRef<HTMLSpanElement>(null);
  const asked = askedAbout(j.answer);

  useEffect(() => {
    let frame = 0;
    const move = () => {
      frame = 0;
      const el = box.current!;
      const s = strip.current!;
      const H = window.innerHeight;
      const across = (q: string, top: number, bottom: number) =>
        [...document.querySelectorAll(q)].some((e) => {
          const r = e.getBoundingClientRect();
          return r.top < H * bottom && r.bottom > H * top;
        });
      // Paper covers the window from about a third of its section in.
      // On a phone the servers fill the screen, so the words wait there until the question is answered.
      const hidden =
        across(SHOWN[0], 0.3, 1) || across(SHOWN[1], 0.25, 0.6) || across(SHOWN[2], 0.2, 0.7) || across(SHOWN[3], 0, 0.6) || (!j.choice && window.innerWidth < 900 && across("#work .stage-col", 0.2, 0.6));
      el.toggleAttribute("data-off", hidden);
      el.toggleAttribute("data-edge", across(SCENES.join(), 0.3, 0.7));
      if (hidden) return;
      const h = el.clientHeight;
      const length = s.scrollHeight;
      // Scroll positions where a given part of the message should be in the middle.
      const top = (id: string) => {
        const e = document.getElementById(id);
        return e ? e.getBoundingClientRect().top + window.scrollY : 0;
      };
      const m = mark.current;
      const middle = m ? m.offsetTop + m.offsetHeight / 2 : length / 2;
      const ends: [number, number][] = [
        [0, h / 2],
        [top("work") - H * 0.5, middle],
        [top("work") + H * 0.9, middle],
        [top("brief") - H, Math.max(h / 2, length - h / 2)],
      ];
      const y = window.scrollY;
      let at = ends[0][1];
      for (let i = 1; i < ends.length; i++) {
        const [y0, p0] = ends[i - 1];
        const [y1, p1] = ends[i];
        if (y >= y0) at = y1 > y0 ? p0 + (p1 - p0) * Math.min(1, (y - y0) / (y1 - y0)) : p1;
      }
      s.style.transform = `translate3d(0, ${h / 2 - at}px, 0)`;
    };
    const ask = () => void (frame ||= requestAnimationFrame(move));
    ask();
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", ask);
    const later = setTimeout(ask, 600);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(later);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", ask);
    };
  }, [j]);

  const one = (s: string) => s.replace(/\s+/g, " ");
  return (
    <a ref={box} href="#brief" className="ticker" data-off="" aria-label={copy.follow}>
      <span ref={strip} className="ticker-strip" aria-hidden="true">
        {asked ? (
          <>
            {one(j.mess.slice(0, asked.from))}
            <span ref={mark} className="ticker-mark" data-choice={j.choice ?? "waiting"}>
              {one(j.mess.slice(asked.from, asked.to))}
            </span>
            {j.choice ? <span className="ticker-said">{j.choice === "yes" ? ` ${copy.yes}` : ` ${copy.no}`}</span> : null}
            {one(j.mess.slice(asked.to))}
          </>
        ) : (
          one(j.mess)
        )}
      </span>
    </a>
  );
}
