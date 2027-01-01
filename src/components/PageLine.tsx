"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

/** The signal rests at this height on screen, as on the home page (HEAD_AT in engine.ts). */
const HEAD_AT = 0.6;
/** How far above a row its branch leaves the line. */
const BEND = 46;
const ARRIVE_MS = 1300;

type Branch = { d: string; from: number; x0: number; x1: number; frayed?: boolean };
type Shape = { path: string; end: number; stops: boolean; branches: Branch[] };

/** Off the line above a row, round the bend and out along it. */
function reach(lx: number, y: number, to: number): string {
  const from = y - BEND;
  const bend = Math.max(to, lx - BEND);
  return `M${lx} ${from}C${lx} ${y - BEND * 0.35} ${lx - (lx - bend) * 0.35} ${y} ${bend} ${y}H${to}`;
}

/** The loose end on the 404 page: the line comes apart into its strands. */
function fray(lx: number, y: number, left: number, room: number): Branch[] {
  return [-1, -0.62, -0.3, -0.06, 0.2, 0.5, 0.86].map((k, i) => {
    const x = lx + (k < 0 ? k * left : k * Math.min(62, room));
    const drop = 58 + ((i * 37) % 44);
    return { d: `M${lx} ${y}C${lx} ${y + drop * 0.45} ${lx + (x - lx) * 0.35} ${y + drop * 0.6} ${x} ${y + drop}`, from: y, x0: lx, x1: x, frayed: true };
  });
}

/** Where the line runs on this page, and what it reaches out to. All px from the top of `box`. */
function shapeOf(box: HTMLElement, lx: number): Omit<Shape, "path"> {
  const o = box.getBoundingClientRect();
  const place = (el: Element) => {
    const r = el.getBoundingClientRect();
    return { top: r.top - o.top, mid: (r.top + r.bottom) / 2 - o.top, right: r.right - o.left, left: r.left - o.left, bottom: r.bottom - o.top };
  };
  const branches: Branch[] = [...box.querySelectorAll<HTMLElement>("[data-line]")].map((el) => {
    const p = place(el);
    // A photo is met at its edge. A row's rule is followed along its length.
    const [y, to] = el.dataset.line === "edge" ? [p.mid, p.right] : [p.top + 0.5, p.left];
    return { d: reach(lx, y, to), from: y - BEND, x0: lx, x1: to };
  });
  const last = box.querySelector<HTMLElement>("[data-line-end]");
  if (!last) return { end: o.height, stops: false, branches };
  const p = place(last);
  if (last.dataset.lineEnd === "fray") return { end: p.top, stops: true, branches: [...branches, ...fray(lx, p.top, o.width < 900 ? 26 : 62, o.width - lx - 4)] };
  return { end: p.mid - BEND, stops: true, branches: [...branches, { d: reach(lx, p.mid, p.right), from: p.mid - BEND, x0: lx, x1: p.right }] };
}

// Only the first page of a visit has the signal run in. After that the line is already lit.
let arrived = false;
let started = 0;

/** Height of the lit part before scaling, so it doesn't depend on the page's length. */
const LIT = 1000;

/**
 * The home page's line, for every other page: plain CSS and SVG, so pages people
 * come to read stay light. It lives in the layout, so it holds still between pages.
 */
export function PageLine() {
  const pathname = usePathname();
  const ref = useRef<HTMLDivElement>(null);
  const litRef = useRef<HTMLDivElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const [measured, setShape] = useState<Shape | null>(null);
  const home = pathname === "/";
  // Effects wait for a title's transition to finish, so for a moment this can still be the last page's.
  // The line itself holds still; its branches go until the new ones are measured.
  const shape = measured?.path === pathname ? measured : null;

  useEffect(() => {
    if (home) {
      arrived = true;
      return;
    }
    const box = ref.current?.parentElement;
    if (!box) return;
    // It can still be called once more as the page changes.
    const measure = () => ref.current && setShape({ path: pathname, ...shapeOf(box, ref.current.offsetLeft) });
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(box);
    // Opening one question closes another, which can move rows and leave the page the same height.
    for (const row of box.querySelectorAll("[data-line]")) ro.observe(row);
    // Late fonts can move rows without changing the page's height.
    document.fonts.addEventListener("loadingdone", measure);
    return () => {
      ro.disconnect();
      document.fonts.removeEventListener("loadingdone", measure);
    };
  }, [home, pathname]);

  useEffect(() => {
    const line = ref.current;
    if (!shape || !line) return;
    const { end, path } = shape;
    const run = !arrived && !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Set once, so measuring again doesn't start the run over.
    if (run && !started) started = performance.now();
    let raf = 0;

    const draw = () => {
      raf = 0;
      const H = window.innerHeight;
      const max = Math.max(0, document.documentElement.scrollHeight - H);
      const k = max > 0 ? Math.min(1, window.scrollY / max) : 1;
      // The page stops scrolling before the line ends, so the signal gathers speed to get there in time.
      const rest = Math.max(0, window.scrollY) + H * HEAD_AT;
      let head = Math.min(end, rest + k * k * Math.max(0, end - (max + H * HEAD_AT)));
      const t = run ? Math.min(1, (performance.now() - started) / ARRIVE_MS) : 1;
      head *= 1 - (1 - t) ** 3;
      if (litRef.current) litRef.current.style.transform = `scaleY(${(head / LIT).toFixed(4)})`;
      if (headRef.current) {
        headRef.current.style.transform = `translate3d(0, ${Math.round(head)}px, 0)`;
        headRef.current.style.opacity = head >= end - 1 ? "0" : "1";
      }
      if (window.location.pathname !== path) return;
      for (const g of line.querySelectorAll<SVGGElement>("[data-from]")) {
        g.dataset.lit = head >= Number(g.dataset.from) - 1 ? "1" : "0";
      }
      const last = line.parentElement?.querySelector<HTMLElement>("[data-line-end]");
      if (last) last.dataset.lit = head >= end - 1 ? "1" : "0";
      if (t < 1) raf = requestAnimationFrame(draw);
      else arrived = true;
    };
    const queue = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    draw();
    window.addEventListener("scroll", queue, { passive: true });
    window.addEventListener("resize", queue);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", queue);
      window.removeEventListener("resize", queue);
    };
  }, [shape]);

  if (home) return null;
  return (
    <div ref={ref} className="page-line" aria-hidden="true" style={shape ? { height: shape.end } : undefined}>
      <div className="page-line-base" />
      <div ref={litRef} className="page-line-lit" />
      <div ref={headRef} className="page-line-head" />
      <div className="page-line-start" />
      {shape ? (
        <svg className="page-line-reach" width="1" height="1">
          <defs>
            {shape.branches.map((b, i) => (
              // Thins out to nothing along its length, like the home page's branches.
              <linearGradient key={i} id={`reach-${i}`} gradientUnits="userSpaceOnUse" x1={b.x0} x2={b.x1 === b.x0 ? b.x0 + 1 : b.x1} y1="0" y2="0">
                <stop stopColor="var(--signal)" />
                <stop offset="1" stopColor="var(--signal)" stopOpacity={b.frayed || b.x0 - b.x1 < 120 ? 0.9 : 0} />
              </linearGradient>
            ))}
          </defs>
          <g style={{ transform: "translateX(calc(-1 * var(--line-x)))" }}>
            {shape.branches.map((b, i) => (
              <g key={i} data-from={b.from} data-lit="0" className={b.frayed ? "is-frayed" : undefined}>
                <path d={b.d} pathLength={1} className="is-off" />
                <path d={b.d} pathLength={1} className="is-lit" stroke={`url(#reach-${i})`} style={b.frayed ? { animationDelay: `${(i * 0.73) % 2.6}s` } : undefined} />
              </g>
            ))}
          </g>
        </svg>
      ) : null}
    </div>
  );
}
