"use client";

import { useEffect, useRef, useState } from "react";
import { messes } from "@/content/messes";
import { site } from "@/content/site";
import type { Hang } from "@/lib/untangle/hang";
import type { Hung } from "@/lib/untangle/knot";

/** Further than a click wobbles: from here on it's a pull. */
const PULL = 8;

/** Three ready-made messes, hanging as knots of their own words. Press one, or pull it, and it comes undone. */
export function Knots({ busy, onTake }: { /** The one being untangled, or -1. */ busy: number; onTake: (n: number, hung: Hung | null) => void }) {
  const { mess: copy } = site.conduction;
  const canvas = useRef<HTMLCanvasElement>(null);
  const spots = useRef<(HTMLButtonElement | null)[]>([]);
  const hang = useRef<Hang | null>(null);
  const from = useRef<{ n: number; x: number; y: number; id: number } | null>(null);
  /** The hand on the one just taken, in case it lets go before the big one is there. */
  const hand = useRef<Hung["hand"]>(undefined);
  /** The click that ends a pull isn't another press. */
  const pulled = useRef(false);
  const [drawn, setDrawn] = useState(false);

  // Nothing is fetched or wound until the section is close.
  useEffect(() => {
    let gone = false;
    const el = canvas.current!;
    const close = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        close.disconnect();
        const style = getComputedStyle(el);
        void import("./Untangle");
        void Promise.all([import("@/lib/untangle/hang"), document.fonts.load(`20px ${style.fontFamily}`, "a").catch(() => {})]).then(async ([{ Hang }]) => {
          if (gone) return;
          const light = style.getPropertyValue("--ink");
          const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
          const made = await Hang.make(el, spots.current as HTMLElement[], messes.map((m) => m.mess), { light, dark: light, thread: style.getPropertyValue("--signal") }, still, () => gone);
          if (!made) return;
          hang.current = made;
          setDrawn(true);
        }, () => {});
      },
      { rootMargin: "60%" },
    );
    close.observe(el);
    return () => {
      gone = true;
      close.disconnect();
      hang.current?.dispose();
      hang.current = null;
    };
  }, []);

  useEffect(() => {
    hang.current?.hide(busy);
  }, [busy]);

  // On the window, so a quick pull still counts once it has left the knot.
  useEffect(() => {
    const move = (e: PointerEvent) => {
      const f = from.current;
      if (!f || e.pointerId !== f.id) return;
      const dx = Math.abs(e.clientX - f.x);
      const dy = Math.abs(e.clientY - f.y);
      if (Math.hypot(dx, dy) < PULL) return;
      // A finger going up or down is scrolling the page.
      if (e.pointerType !== "mouse" && dy >= dx) {
        from.current = null;
        return;
      }
      from.current = null;
      pulled.current = true;
      const hung = hang.current?.take(f.n) ?? null;
      onTake(f.n, hung && { ...hung, hand: (hand.current = { x: e.clientX, y: e.clientY, id: e.pointerId }) });
    };
    const up = () => {
      from.current = null;
      if (hand.current) hand.current.gone = true;
      hand.current = undefined;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [onTake]);

  return (
    <div className="knots" data-drawn={drawn || undefined}>
      <h2 className="knots-say display" data-light="text">
        {copy.knots}
      </h2>
      <p className="knots-about">
        {copy.knotsSay}{" "}
        <a href="#yours" className="link">
          {copy.yours}
        </a>
      </p>
      <ul className="knots-row">
        {messes.map((m, n) => (
          <li key={m.name}>
            <button
              ref={(el) => {
                spots.current[n] = el;
              }}
              type="button"
              className="knots-one"
              onPointerDown={(e) => {
                pulled.current = false;
                if (!e.button) from.current = { n, x: e.clientX, y: e.clientY, id: e.pointerId };
              }}
              onClick={(e) => {
                // Keys and screen readers have no pointer down to clear it.
                if (pulled.current && e.detail) return;
                onTake(n, hang.current?.take(n) ?? null);
              }}
              onPointerEnter={() => hang.current?.look(n)}
              onPointerLeave={() => hang.current?.look(-1)}
              onFocus={() => hang.current?.look(n)}
              onBlur={() => hang.current?.look(-1)}
            >
              <span className="sr-only">{copy.go}: </span>
              <span className="knots-name">{m.name}</span>
            </button>
          </li>
        ))}
      </ul>
      <canvas ref={canvas} className="knots-canvas" aria-hidden="true" />
    </div>
  );
}
