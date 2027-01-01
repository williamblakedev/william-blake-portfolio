"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { noteBroken } from "@/lib/broken";
import type { Said, Smudge } from "@/lib/reader/smudge";
import { Rail } from "./Rail";

/** Never 100: it isn't. */
const percent = (v: number) => `${Math.min(99, Math.round(v * 100))}%`;

/** A number to smear, read by the real misread detector's network as you do it, in the visitor's own browser. */
export function Misread() {
  const c = site.conduction.misread;
  const canvas = useRef<HTMLCanvasElement>(null);
  const smudge = useRef<Smudge | null>(null);
  const [said, setSaid] = useState<Said | null>(null);
  const [failed, setFailed] = useState(false);
  const [n, setN] = useState(0);
  const [aloud, setAloud] = useState("");

  useEffect(() => {
    const el = canvas.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let gone = false;
    let timer = 0;
    let touched = false;
    let s: Smudge | null = null;
    let shown = false;
    const touch = () => (touched = true);
    const down = (e: PointerEvent) => s?.down(e);
    const move = (e: PointerEvent) => s?.move(e);
    const up = (e: PointerEvent) => s?.up(e);
    const leave = () => s?.leave();
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", leave);
    const stage = el.closest("section")!;
    stage.addEventListener("pointerdown", touch);
    stage.addEventListener("keydown", touch);

    // Nothing is fetched until the section is a screen away.
    const near = new IntersectionObserver(
      async ([e]) => {
        if (!e.isIntersecting) return;
        near.disconnect();
        const got = await Promise.all([import("@/lib/reader/smudge"), document.fonts.ready]).catch(() => null);
        if (gone) return;
        if (!got) return setFailed(true);
        el.dataset.ready = "";
        const [{ Smudge }] = got;
        s = smudge.current = new Smudge(el, still, (said) => (said ? setSaid(said) : setFailed(true)));
        size.observe(el);
        view.observe(el);
      },
      { rootMargin: "100% 0px" },
    );
    near.observe(el);
    const size = new ResizeObserver(() => s?.resize());
    const view = new IntersectionObserver(
      (entries) => {
        const e = entries[entries.length - 1];
        s?.show(e.isIntersecting);
        // Come to from below, it's already gone past: print anyway, or it says it's reading for ever.
        const past = e.boundingClientRect.top < 0;
        if (shown || (e.intersectionRatio < 0.55 && !past)) return;
        shown = true;
        s?.print(c.numbers[0], still || past);
        // Shown once, for anyone who wouldn't think to touch it.
        if (!still && !past) timer = window.setTimeout(() => !touched && s?.smear(false), 2100);
      },
      { threshold: [0, 0.55] },
    );
    return () => {
      gone = true;
      clearTimeout(timer);
      near.disconnect();
      size.disconnect();
      view.disconnect();
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      el.removeEventListener("pointerleave", leave);
      stage.removeEventListener("pointerdown", touch);
      stage.removeEventListener("keydown", touch);
      s?.dispose();
      smudge.current = null;
    };
  }, [c]);

  const wrong = !!said && said.text !== said.page;
  useEffect(() => {
    if (said?.byHand && wrong && said.text) noteBroken({ misread: { page: said.page, text: said.text, sure: percent(said.sure) } });
  }, [said, wrong]);

  // Read out once it settles, not on every change along the way.
  useEffect(() => {
    if (!said) return;
    const text = `${wrong && !said.byHand ? `${c.shown} ` : ""}${said.text ? `${c.reads} ${said.text}, ${percent(said.sure)} ${wrong ? c.wrong : c.right}` : c.nothing} ${c.pageSaid} ${said.page}.`;
    const timer = window.setTimeout(() => setAloud(text), 700);
    return () => clearTimeout(timer);
  }, [said, wrong, c]);

  const another = () => {
    setN((n + 1) % c.numbers.length);
    smudge.current?.print(c.numbers[(n + 1) % c.numbers.length]);
  };

  return (
    <section id="misread" aria-labelledby="misread-title" className="misread relative">
      <Rail />
      <div className="col-wide">
        <div className="near-text">
          <h2 id="misread-title" data-light="text" className="display rise text-[clamp(2.6rem,1.4rem+4.6vw,6.4rem)] text-ink">
            {c.title}
          </h2>
          <p className="prose-body rise mt-6 max-w-[34rem]">{c.body}</p>
        </div>
        <div className="misread-work">
          <div>
            <canvas ref={canvas} className="misread-canvas" role="img" aria-label={c.alt} />
            <span data-branch="rule" className="misread-rule" />
          </div>
          <div className="misread-says">
            {failed ? (
              <p className="text-[1.125rem] leading-snug text-ink">{c.failed}</p>
            ) : (
              <>
                <p className={`display misread-sure ${wrong ? "text-signal" : "text-ink"}`} aria-hidden="true">
                  {!said ? c.waiting : !said.text ? c.nothing : `${percent(said.sure)} ${wrong ? c.wrong : c.right}`}
                </p>
                <p className="mt-4 max-w-[17rem] text-[1.125rem] leading-snug text-ink-2" aria-hidden="true">
                  {!said || !wrong ? c.tryIt : said.byHand ? `${c.pageSaid} ${said.page}.` : `${c.shown} ${c.pageSaid} ${said.page}.`}
                </p>
                <p className="sr-only" role="status">
                  {aloud}
                </p>
                <p className="mt-4 flex flex-col items-start">
                  <button type="button" className="way" onClick={another}>
                    {c.another}
                  </button>
                  <button type="button" className="way is-side" onClick={() => smudge.current?.smear(true)}>
                    {c.forMe}
                  </button>
                </p>
              </>
            )}
          </div>
        </div>
        <div className="misread-notes">
          <p className="max-w-[40rem] text-[1.125rem] leading-relaxed text-ink-2">{c.honest}</p>
          <p className="flex flex-wrap gap-x-7">
            <Link href={c.post} className="way">
              How it works
            </Link>
            <a href={c.model} className="way is-side" target="_blank" rel="noreferrer">
              Hugging Face
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
