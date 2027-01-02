"use client";

import { useEffect, useMemo, useRef } from "react";
import { turning, type Piece } from "@/lib/untangle/sculpture";

/** The wire piece, turning and doing what it does. Drag it to turn it yourself. */
export function Turning({ piece, label }: { piece: Piece; label: string }) {
  const svg = useRef<SVGSVGElement>(null);
  const view = useMemo(() => turning(piece), [piece]);
  const hand = useRef({ yaw: 0, x: null as number | null });
  const draw = useRef<(t: number) => void>(() => {});

  useEffect(() => {
    const el = svg.current!;
    const lines = [...el.querySelectorAll("polyline")];
    draw.current = (t) => view(t, hand.current.yaw).forEach((points, n) => lines[n]?.setAttribute("points", points));
    draw.current(0);
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let began = 0;
    const tick = (now: number) => {
      began ||= now;
      draw.current((now - began) / 1000);
      frame = requestAnimationFrame(tick);
    };
    // Only while it's on screen.
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(frame);
      if (e.isIntersecting) frame = requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [view]);

  const drop = () => void (hand.current.x = null);
  return (
    <svg
      ref={svg}
      viewBox="-56 -56 112 112"
      role="img"
      aria-label={label}
      onPointerDown={(e) => {
        hand.current.x = e.clientX;
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        if (hand.current.x === null) return;
        hand.current.yaw += (e.clientX - hand.current.x) * 0.012;
        hand.current.x = e.clientX;
        draw.current(0);
      }}
      onPointerUp={drop}
      onPointerCancel={drop}
    >
      {piece.wires.map((w, n) => (
        <polyline key={n} className={w.on.hot ? "is-hot" : undefined} />
      ))}
    </svg>
  );
}
