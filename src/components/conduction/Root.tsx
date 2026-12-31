"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Anchors } from "@/lib/conduction/figures";
import type { FrameInfo, StageHandle, StageKind } from "@/lib/conduction/engine";

/** Resolves once the page has painted, or straight away if it already has. */
function painted() {
  return new Promise<void>((done) => {
    if (performance.getEntriesByName("first-contentful-paint").length) return done();
    // Hidden tabs never paint, and some browsers never report it.
    const timer = setTimeout(finish, 1500);
    const seen = new PerformanceObserver((list) => {
      if (list.getEntriesByName("first-contentful-paint").length) finish();
    });
    function finish() {
      clearTimeout(timer);
      seen.disconnect();
      done();
    }
    seen.observe({ type: "paint", buffered: true });
  });
}

const StageContext = createContext<Set<StageHandle> | null>(null);

/**
 * Owns the single fixed canvas the line is drawn on. Stages anywhere below
 * register themselves; the engine reads their DOM rects every frame.
 */
export function ConductionRoot({ children }: { children: React.ReactNode }) {
  const [handles] = useState(() => new Set<StageHandle>());
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const lineRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;

    // Reveal-on-scroll for anything marked .rise.
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    document.querySelectorAll(".rise").forEach((el) => io.observe(el));

    // Phones: what the signal picks out as it passes. The line is where the signal rests on screen (HEAD_AT in engine.ts).
    const reach = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting && e.boundingClientRect.top > 0) continue;
          (e.target as HTMLElement).dataset.reach = "done";
          reach.unobserve(e.target);
        }
      },
      { rootMargin: "0px 0px -40% 0px" },
    );
    document.querySelectorAll("[data-reach]").forEach((el) => reach.observe(el));

    let engine: { start(): Promise<void>; dispose(): void } | null = null;
    let light: { dispose(): void } | null = null;
    let cancelled = false;
    const canvas = canvasRef.current;
    const line = lineRef.current;
    const onLost = (e: Event) => {
      e.preventDefault();
      engine?.dispose();
      engine = null;
      // Not "off": that closes up the figures' space, which would move the page under the reader.
      root.dataset.gl = "lost";
    };

    // No test context here: making one blocks the page. If WebGL fails, the engine throws and the CSS rail stays.
    if (canvas && line && "WebGL2RenderingContext" in window) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      canvas.addEventListener("webglcontextlost", onLost);
      // Fetch the engine now, but let the words appear first: opening WebGL can hold up the page.
      Promise.all([import("@/lib/conduction/engine"), import("@/lib/conduction/light"), painted()])
        .then(async ([{ Engine }, { Light }]) => {
          if (cancelled) return;
          const lit = reduced ? null : new Light();
          light = lit;
          const started = new Engine(canvas, handles, line, reduced, lit);
          engine = started;
          await started.start();
          // Unmounted, or the context was lost, while the shaders compiled.
          if (engine !== started || cancelled) return;
          root.dataset.gl = "on";
        })
        .catch(() => {
          light?.dispose();
          if (!cancelled) root.dataset.gl = window.scrollY < window.innerHeight ? "off" : "lost";
        });
    } else {
      root.dataset.gl = "off";
    }

    return () => {
      cancelled = true;
      io.disconnect();
      reach.disconnect();
      canvas?.removeEventListener("webglcontextlost", onLost);
      engine?.dispose();
      delete root.dataset.gl;
    };
  }, [handles]);

  return (
    <StageContext.Provider value={handles}>
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 h-full w-full"
      />
      <div id="line-ref" ref={lineRef} aria-hidden="true" />
      <div className="relative z-10">{children}</div>
    </StageContext.Provider>
  );
}

export type StageLayout = { anchors: Anchors; w: number; h: number };

/**
 * Register a DOM element as a figure. `section` (optional) is the tall
 * element whose scroll drives a sticky figure on desktop.
 */
export function useStage(
  kind: StageKind,
  options: { nodes?: readonly { id: string; slow?: boolean }[]; onFrame?: (f: FrameInfo) => void; onBreak?: StageHandle["onBreak"] } = {},
) {
  const handles = useContext(StageContext);
  const elRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const handleRef = useRef<StageHandle | null>(null);
  const frameRef = useRef(options.onFrame);
  const breakRef = useRef(options.onBreak);
  const [layout, setLayout] = useState<StageLayout | null>(null);
  const { nodes } = options;

  useEffect(() => {
    frameRef.current = options.onFrame;
    breakRef.current = options.onBreak;
  });

  useEffect(() => {
    if (!handles) return;
    const handle: StageHandle = {
      kind,
      el: elRef.current,
      section: sectionRef.current,
      params: { cut: 1 },
      nodes,
      onLayout: (anchors, size) => setLayout({ anchors, ...size }),
      onFrame: (f) => frameRef.current?.(f),
      onBreak: (state) => breakRef.current?.(state),
    };
    handleRef.current = handle;
    handles.add(handle);
    return () => {
      handles.delete(handle);
      handleRef.current = null;
    };
  }, [handles, kind, nodes]);

  return { elRef, sectionRef, handleRef, layout };
}
