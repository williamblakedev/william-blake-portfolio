"use client";

import { createContext, useContext, useEffect, useRef, useState } from "react";
import type { Anchors } from "@/lib/conduction/figures";
import type { FrameInfo, StageHandle, StageKind } from "@/lib/conduction/engine";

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

    let engine: { start(): Promise<void>; dispose(): void } | null = null;
    let cancelled = false;
    const canvas = canvasRef.current;
    const line = lineRef.current;
    const onLost = (e: Event) => {
      e.preventDefault();
      engine?.dispose();
      engine = null;
      delete root.dataset.gl;
    };

    // No test context here: making one blocks the page. If WebGL fails, the engine throws and the CSS rail stays.
    if (canvas && line && "WebGL2RenderingContext" in window) {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      canvas.addEventListener("webglcontextlost", onLost);
      import("@/lib/conduction/engine")
        .then(async ({ Engine }) => {
          if (cancelled) return;
          const started = new Engine(canvas, handles, line, reduced);
          engine = started;
          await started.start();
          // Unmounted, or the context was lost, while the shaders compiled.
          if (engine !== started || cancelled) return;
          root.dataset.gl = "on";
        })
        .catch(() => {
          delete root.dataset.gl;
        });
    }

    return () => {
      cancelled = true;
      io.disconnect();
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
  options: { nodes?: readonly { id: string; slow?: boolean }[]; onFrame?: (f: FrameInfo) => void } = {},
) {
  const handles = useContext(StageContext);
  const elRef = useRef<HTMLDivElement>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const handleRef = useRef<StageHandle | null>(null);
  const frameRef = useRef(options.onFrame);
  const [layout, setLayout] = useState<StageLayout | null>(null);
  const { nodes } = options;

  useEffect(() => {
    frameRef.current = options.onFrame;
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
