"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { Approval, type Outcome } from "./Approval";
import { Chapter } from "./Chapter";
import { useStage } from "./Root";

const NODES = site.conduction.systems.nodes;

// Where a request waits: the allowlist check nearest the hub.
const GATE = 0.14;
const ease = (k: number) => 1 - (1 - k) ** 3;

export function Systems() {
  const c = site.conduction.systems;
  const trip = useRef<{ id: number; outcome: Outcome; since: number }>({ id: -1, outcome: "waiting", since: 0 });
  const stage = useRef<ReturnType<typeof useStage>["handleRef"]["current"]>(null);

  const calm = useRef<MediaQueryList | null>(null);

  // Move the request along its link: hover at the gate, then go, turn back or die there.
  const onFrame = useCallback(() => {
    const h = stage.current;
    if (!h) return;
    const { id, outcome, since } = trip.current;
    const s = (performance.now() - since) / 1000;
    const still = (calm.current ??= window.matchMedia("(prefers-reduced-motion: reduce)")).matches;
    const f = (h.params.flight ??= { id: -1, at: 0, light: 0, glow: 0 });
    f.id = id;
    f.glow = 0;
    if (outcome === "waiting") {
      f.at = GATE * (still ? 1 : ease(Math.min(1, s / 0.6)));
      f.light = still ? 1 : 0.85 + 0.35 * Math.sin(s * 5);
    } else if (outcome === "approved") {
      const k = still ? 1 : Math.min(1, s / 0.9);
      f.at = GATE + (1 - GATE) * ease(k);
      f.light = k < 1 ? 1.5 : 0;
      f.glow = k < 1 ? 0 : still ? 0.6 : 0.5 + 1.6 * Math.exp(-(s - 0.9) * 1.6);
    } else {
      const k = still ? 1 : Math.min(1, s / 0.7);
      f.at = outcome === "blocked" ? GATE : GATE * (1 - k);
      f.light = outcome === "blocked" ? 2.2 * (1 - k) : 1 - k;
    }
  }, []);
  const { elRef, sectionRef, handleRef, layout } = useStage("systems", { nodes: NODES, onFrame });

  // After useStage's own effect, so the first request shows before anyone clicks.
  useEffect(() => {
    stage.current = handleRef.current;
  });

  const onChange = useCallback((node: string, outcome: Outcome) => {
    trip.current = { id: NODES.findIndex((n) => n.id === node), outcome, since: performance.now() };
  }, []);
  const [active, setActive] = useState<string | null>(null);
  useEffect(() => {
    if (!active) return;
    const away = (e: PointerEvent) => {
      if (e.pointerType === "touch" && !(e.target as Element).closest("[data-server]")) setActive(null);
    };
    window.addEventListener("pointerdown", away);
    return () => window.removeEventListener("pointerdown", away);
  }, [active]);
  const hub = layout?.anchors.hub;
  const nodes = layout?.anchors.nodes ?? [];
  const w = layout?.w ?? 0;

  const overlay = hub ? (
    <div className="gl-only absolute inset-0">
      <span
        className="label pointer-events-none absolute -translate-y-1/2 text-ink"
        style={{ left: hub.x + 30, top: hub.y }}
        aria-hidden="true"
      >
        {c.hub}
      </span>
      <ul aria-label="homelab-mcp servers">
        {nodes.map((n) => {
          const data = NODES.find((d) => d.id === n.id);
          if (!data) return null;
          const open = active === n.id;
          const right = n.side > 0;
          // Narrow stages: labels sit centred, above the upper nodes and below the
          // rest, clear of the links. The lowest goes beside its node, since the
          // main line runs down underneath it.
          const narrow = w < 560;
          const lowest = narrow && n.y === Math.max(...nodes.map((m) => m.y));
          const beside = !narrow || lowest;
          const labelStyle = beside
            ? { left: right ? (narrow ? Math.min(n.x + 20, w - 114) : n.x + 20) : n.x - 20, top: n.y }
            : { left: Math.min(Math.max(n.x, 56), w - 56), top: n.y < hub.y ? n.y - 26 : n.y + 26 };
          // Keep the detail card inside the stage.
          const cardLeft = right ? Math.min(n.x - 120, w - 250) : Math.max(n.x - 120, 0);
          // The lowest servers open upwards, clear of the approval panel.
          const up = n.y > hub.y + 40;
          return (
            <li key={n.id}>
              <button
                type="button"
                data-server
                aria-expanded={open}
                aria-describedby={open ? `node-${n.id}` : undefined}
                // A tap opens it and it stays open. iPhones don't focus a tapped button, so focus alone isn't enough.
                onClick={() => setActive(n.id)}
                onPointerEnter={(e) => e.pointerType !== "touch" && setActive(n.id)}
                onPointerLeave={(e) => e.pointerType !== "touch" && setActive((a) => (a === n.id ? null : a))}
                onFocus={() => setActive(n.id)}
                onBlur={() => setActive((a) => (a === n.id ? null : a))}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setActive(null);
                }}
                className={`readout absolute -translate-y-1/2 rounded-sm px-1.5 py-1 whitespace-nowrap transition-colors ${
                  !beside ? "-translate-x-1/2" : right ? "" : "-translate-x-full"
                } ${open ? "text-signal" : "text-ink-2 hover:text-ink"}`}
                style={labelStyle}
              >
                {data.name}
              </button>
              {open ? (
                <p
                  id={`node-${n.id}`}
                  role="tooltip"
                  className="pointer-events-none absolute z-[2] w-[240px] border-l border-signal bg-bg/90 py-2 pr-2 pl-3 text-[0.95rem] leading-snug text-ink"
                  style={{ left: narrow ? Math.max(0, Math.min(n.x - 120, w - 240)) : cardLeft, top: up ? n.y - 16 : n.y + (narrow ? 44 : 22), transform: up ? "translateY(-100%)" : undefined }}
                >
                  {data.detail}
                </p>
              ) : null}
            </li>
          );
        })}
      </ul>
    </div>
  ) : null;

  return (
    <Chapter
      id="work"
      index={c.index}
      name={c.name}
      org={c.org}
      role={c.role}
      dates={c.dates}
      title={c.title}
      body={c.body}
      sectionRef={sectionRef}
      elRef={elRef}
      overlay={overlay}
      pin
      dock={<Approval onChange={onChange} />}
    >
      <p className="rise gl-only mt-10 max-w-[34rem] border-l border-signal pl-5 text-base leading-relaxed text-ink">
        <span className="[@media(hover:none)]:hidden">{c.hint.pointer}</span>
        <span className="hidden [@media(hover:none)]:inline">{c.hint.touch}</span> {c.hint.rest}
      </p>
      <p className="rise mt-6 max-w-[34rem] text-base leading-relaxed text-ink-2">{c.demo.note}</p>
      <p className="mt-8">
        <a href={c.href} className="link text-base" target="_blank" rel="noreferrer">
          homelab-mcp on GitHub
        </a>
      </p>
    </Chapter>
  );
}
