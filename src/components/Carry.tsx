"use client";

import { usePathname, useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef } from "react";
import { fetchEngine } from "@/lib/conduction/canvas";
import { handoff, OPENS, ready, type Flight } from "@/lib/handoff";

/** Where the signal rests on screen, as in PageLine.tsx and engine.ts. */
const HEAD_AT = 0.6;
/** At the top of the home page the cable comes in from the side, and its words are where the line would be. So the light stops above them. */
const HOME_AT = 0.15;
/** The bend from a link onto the line. */
const BEND = 46;
/** Length of the light, the same as the tip it turns into. */
const TAIL = 180;
/** Demos with their own code (Demo.tsx), until they've been fetched ahead. */
const DEMOS = new Set(["/clinx", "/isncsci"]);
/** Stop waiting for a page that never comes. */
const GIVE_UP = 8000;

/** Along under the link, round the bend, then up or down the line to where the signal rests. */
function route(link: DOMRect, lx: number, rest: number) {
  const y = link.bottom - 8;
  const side = link.left + link.width / 2 < lx ? -1 : 1;
  const start = side < 0 ? link.left : link.right;
  const turn = Math.min(BEND, Math.abs(lx - start));
  const way = rest >= y ? 1 : -1;
  const drop = Math.min(BEND, Math.abs(rest - y));
  return `M${start} ${y}H${lx + side * turn}C${lx + side * turn * 0.35} ${y} ${lx} ${y + way * drop * 0.35} ${lx} ${y + way * drop}V${rest}`;
}

/** The page a click is about to open here, if it opens one here. `path` is this page's for a link within it. */
function target(e: MouseEvent): { link: Element; path: string; rest: number } | null {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return null;
  const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
  if (!link || link.hasAttribute("download") || (link.target && link.target !== "_self")) return null;
  const url = new URL(link.href);
  if (url.origin !== location.origin || /\.\w+$/.test(url.pathname)) return null;
  return { link, path: url.pathname, rest: window.innerHeight * (url.pathname === "/" && !url.hash ? HOME_AT : HEAD_AT) };
}

/**
 * Between pages, light runs from the link you chose onto the line and carries
 * on down it as the new page comes up. It never holds the page back: the click
 * goes straight through, and if the page is slow the light waits on the line.
 */
export function Carry() {
  const pathname = usePathname();
  const router = useRouter();
  const ref = useRef<SVGSVGElement>(null);
  const handRef = useRef<HTMLCanvasElement>(null);
  const trip = useRef<{ path: string; run: Promise<unknown>; flight?: Flight | null; back?: boolean } | null>(null);
  const shown = useRef(pathname);

  useEffect(() => {
    const svg = ref.current!;
    const hand = handRef.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce), (forced-colors: active)");
    let giveUp = 0;
    const clear = () => {
      clearTimeout(giveUp);
      trip.current?.flight?.stop();
      trip.current = null;
      delete svg.dataset.on;
      for (const a of svg.getAnimations({ subtree: true })) a.cancel();
    };
    const onClick = (e: MouseEvent) => {
      const to = target(e);
      if (!to) return;
      // This also calls off any page that was still on its way.
      clear();
      const { hash, href } = to.link as HTMLAnchorElement;
      if (to.path === location.pathname) {
        // Already here. The router would stay where it is, so this goes to the place again.
        const place = hash ? document.getElementById(decodeURIComponent(hash.slice(1))) : document.documentElement;
        if (hash ? hash === location.hash : true) place?.scrollIntoView({ block: "start" });
        return;
      }
      // Links in a post are plain HTML, and would reload everything.
      if (to.link.closest(".post")) {
        e.preventDefault();
        router.push(href.slice(location.origin.length));
      }
      if (still.matches) return;
      const line = document.querySelector(".page-line") ?? document.getElementById("line-ref");
      if (!line) return;
      const flight = handoff(hand, location.pathname, to.path, to.link);
      // The flight is the light this time. Two at once would be a tangle.
      if (flight && flight.kind !== "title") {
        const mine = { path: to.path, run: Promise.resolve(), flight };
        trip.current = mine;
        giveUp = window.setTimeout(() => trip.current === mine && clear(), GIVE_UP);
        return;
      }
      // Shown first: a hidden path has no length to measure.
      svg.dataset.on = "run";
      const paths = [...svg.querySelectorAll("path")];
      const d = route(to.link.getBoundingClientRect(), line.getBoundingClientRect().left, to.rest);
      for (const p of paths) p.setAttribute("d", d);
      const length = paths[0].getTotalLength();
      const duration = Math.min(700, Math.max(380, length * 0.62));
      const runs = paths.map((p) => {
        p.style.strokeDasharray = `${TAIL} ${length + TAIL}`;
        return p.animate([{ strokeDashoffset: TAIL }, { strokeDashoffset: TAIL - length }], { duration, easing: "cubic-bezier(0.25, 0.45, 0.25, 1)", fill: "forwards" }).finished;
      });
      const mine = { path: to.path, flight, run: Promise.all(runs).then(() => svg.dataset.on === "run" && (svg.dataset.on = "wait")).catch(() => {}) };
      trip.current = mine;
      giveUp = window.setTimeout(() => trip.current === mine && clear(), GIVE_UP);
    };
    // Before the link's own handler, which cancels the click to change the page itself.
    window.addEventListener("click", onClick, true);
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const link = (e.target as Element).closest?.<HTMLAnchorElement>("a[href]");
      if (!link || link.origin !== location.origin || link.pathname === location.pathname) return;
      if (link.pathname === "/") fetchEngine();
      if (DEMOS.has(link.pathname)) {
        DEMOS.delete(link.pathname);
        // Chrome can open a prefetched page straight away. Safari ignores the link and the security policy stops Firefox's, so they just warm their cache.
        if (HTMLScriptElement.supports?.("speculationrules")) {
          const ahead = document.createElement("link");
          Object.assign(ahead, { rel: "prefetch", href: link.pathname });
          document.head.append(ahead);
        } else void fetch(link.pathname, { priority: "low" }).catch(() => {});
      }
    };
    window.addEventListener("pointerover", onOver, { passive: true });
    // Back from a page outside the app, such as Clinx: the browser may bring this one back as it was left.
    const onShow = (e: PageTransitionEvent) => e.persisted && clear();
    window.addEventListener("pageshow", onShow);
    // Back and Forward: the page is put back as it was, where it was. Smooth scrolling would fly past everything above it.
    const onPop = () => {
      clear();
      const root = document.documentElement;
      root.dataset.back = "";
      clearTimeout(backTimer);
      backTimer = window.setTimeout(() => delete root.dataset.back, 1200);
      if (location.pathname === shown.current) return;
      const flight = still.matches ? null : handoff(hand, shown.current, location.pathname);
      const mine = { path: location.pathname, run: Promise.resolve(), flight, back: true };
      trip.current = mine;
      giveUp = window.setTimeout(() => trip.current === mine && clear(), GIVE_UP);
    };
    let backTimer = 0;
    window.addEventListener("popstate", onPop);
    return () => {
      window.removeEventListener("click", onClick, true);
      window.removeEventListener("pointerover", onOver);
      window.removeEventListener("pageshow", onShow);
      window.removeEventListener("popstate", onPop);
      clearTimeout(backTimer);
      clear();
    };
  }, [router]);

  // In the same frame as the new page, so it never shows at full brightness first.
  useLayoutEffect(() => {
    if (shown.current === pathname) return;
    shown.current = pathname;
    const going = trip.current;
    if (!going || going.path !== pathname) return;
    const root = document.documentElement;
    const { flight, back } = going;
    root.dataset.arrive = flight && flight.kind !== "title" && pathname !== "/" ? flight.kind : back || (flight && flight.kind !== "title") ? "back" : flight?.kind === "title" ? "title" : pathname === "/" ? "home" : "page";
    if (flight && flight.kind !== "title") root.dataset.unfold = flight.kind;
    flight?.land(!!back);
    const leave = () => {
      delete root.dataset.arrive;
      delete root.dataset.unfold;
    };
    // Not before the home page's opening would have ended at its usual pace, or its last lines would start again.
    const done = window.setTimeout(leave, 2400);
    let gone = false;
    going.run.then(async () => {
      // The home page draws its own line once its engine is up. Until then this light holds the place.
      for (let i = 0; i < 20 && pathname === "/" && !root.dataset.gl; i++) await new Promise((r) => setTimeout(r, 100));
      const svg = ref.current;
      if (gone || trip.current !== going || !svg || !svg.dataset.on) return;
      // Its tail runs on into the tip, which is where the page's own light is resting.
      svg.dataset.on = "off";
      for (const p of svg.querySelectorAll("path")) {
        const length = p.getTotalLength();
        p.animate(
          [
            { strokeDasharray: `${TAIL} ${length + TAIL}`, strokeDashoffset: TAIL - length },
            { strokeDasharray: `0 ${length + TAIL}`, strokeDashoffset: -length },
          ],
          { duration: 320, easing: "ease-out", fill: "forwards" },
        );
      }
    });
    return () => {
      gone = true;
      clearTimeout(done);
      leave();
    };
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/" && !OPENS[pathname]) return;
    // Once the page has settled: it's only needed for leaving.
    const timer = window.setTimeout(ready, 1200);
    return () => clearTimeout(timer);
  }, [pathname]);

  return (
    <>
      <svg ref={ref} className="carry" aria-hidden="true">
        <path className="is-glow" />
        <path className="is-warm" />
        <path className="is-core" />
      </svg>
      <canvas ref={handRef} className="carry" width={1} height={1} aria-hidden="true" />
    </>
  );
}
