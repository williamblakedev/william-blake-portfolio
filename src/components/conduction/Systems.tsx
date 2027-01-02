"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { Approval, type Outcome } from "./Approval";
import { Chapter } from "./Chapter";
import { useStage } from "./Root";

const NODES = site.conduction.systems.nodes;

// Where a request waits: the allowlist check nearest the hub.
const GATE = 0.14;
/** How long a rewind takes, and how many times faster than life the figure runs back. */
const REWIND = 1.15;
const BACK = 5;
const ease = (k: number) => 1 - (1 - k) ** 3;

const smoothEnd = (k: number) => Math.max(0, (k - 0.85) / 0.15) ** 2;

export function Systems() {
  const c = site.conduction.systems;
  const trip = useRef<{ id: number; outcome: Outcome; since: number }>({ id: -1, outcome: "waiting", since: 0 });
  const stage = useRef<ReturnType<typeof useStage>["handleRef"]["current"]>(null);

  /** Seconds the figure's clock had been turned back before this rewind. */
  const wound = useRef(0);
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
      // Off as the panel's flash leaves the top of it, and it lands hard.
      const k = still ? 1 : Math.min(1, Math.max(0, s - 0.14) / 0.5);
      f.at = GATE + (1 - GATE) * ease(k);
      f.light = k < 1 ? 2.4 : 0;
      f.glow = k < 1 ? 0 : still ? 0.6 : 0.5 + 3.4 * Math.exp(-(s - 0.64) * 2.4);
    } else if (outcome === "undone") {
      // The same trip, played backwards, and everything else in the figure with it.
      const k = still ? 1 : Math.min(1, s / REWIND);
      f.at = 1 - (1 - GATE) * k * k * (3 - 2 * k) - GATE * smoothEnd(k);
      f.light = k < 1 ? 2.6 : 0;
      f.glow = 2.2 * Math.max(0, 1 - k * 5);
      h.params.back = wound.current + BACK * REWIND * k;
    } else {
      // A no flares at the gate, then goes back where it came from. A blocked one dies there.
      const k = still ? 1 : Math.min(1, Math.max(0, s - 0.08) / 0.42);
      f.at = outcome === "blocked" ? GATE : GATE * (1 - k * k);
      f.light = 2.6 * (1 - k);
    }
  }, []);
  const { elRef, sectionRef, handleRef, layout } = useStage("systems", { nodes: NODES, onFrame });

  // After useStage's own effect, so the first request shows before anyone clicks.
  useEffect(() => {
    stage.current = handleRef.current;
  });

  const onChange = useCallback((node: string, outcome: Outcome) => {
    wound.current = stage.current?.params.back ?? 0;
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
                // Always there, if hidden: a description that only arrives with the focus isn't read out.
                aria-describedby={`node-${n.id}`}
                // A tap opens it and it stays open. iPhones don't focus a tapped button, so focus alone isn't enough.
                onClick={() => setActive(n.id)}
                onPointerEnter={(e) => e.pointerType !== "touch" && setActive(n.id)}
                onPointerLeave={(e) => e.pointerType !== "touch" && setActive((a) => (a === n.id ? null : a))}
                onFocus={() => setActive(n.id)}
                onBlur={() => setActive((a) => (a === n.id ? null : a))}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setActive(null);
                }}
                className={`code absolute -translate-y-1/2 px-1.5 py-1 whitespace-nowrap transition-colors ${
                  !beside ? "-translate-x-1/2" : right ? "" : "-translate-x-full"
                } ${open ? "text-signal" : "text-ink-2 hover:text-ink"}`}
                style={labelStyle}
              >
                {data.name}
              </button>
              <p
                id={`node-${n.id}`}
                role="tooltip"
                hidden={!open}
                className="pointer-events-none absolute z-[2] w-[240px] bg-bg p-2 text-[0.95rem] leading-snug text-ink"
                style={{ left: narrow ? Math.max(0, Math.min(n.x - 120, w - 240)) : cardLeft, top: up ? n.y - 16 : n.y + (narrow ? 44 : 22), transform: up ? "translateY(-100%)" : undefined }}
              >
                {data.detail}
              </p>
            </li>
          );
        })}
      </ul>
    </div>
  ) : null;

  return (
    <Chapter
      id="work"
      org={c.org}
      role={c.role}
      dates={c.dates}
      title={c.title}
      body={c.body}
      working="dimension-approval"
      sectionRef={sectionRef}
      elRef={elRef}
      overlay={overlay}
      pin
      wordsFirst
      dock={<Approval id="ask" onChange={onChange} />}
    >
      <p className="rise prose-body mt-5 max-w-[36rem]">
        {c.homelab}{" "}
        <span className="gl-only">
          <span className="[@media(hover:none)]:hidden">{c.hint.pointer}</span>
          <span className="hidden [@media(hover:none)]:inline">{c.hint.touch}</span>
        </span>
      </p>
      <p className="mt-6">
        <a href={c.href} className="way" target="_blank" rel="noreferrer">
          homelab-mcp on GitHub
        </a>
      </p>
    </Chapter>
  );
}
