"use client";

import { useState } from "react";
import { site } from "@/content/site";
import { Chapter } from "./Chapter";
import { useStage } from "./Root";

const NODES = site.conduction.systems.nodes;

export function Systems() {
  const c = site.conduction.systems;
  const { elRef, sectionRef, layout } = useStage("systems", { nodes: NODES });
  const [active, setActive] = useState<string | null>(null);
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
          // Narrow stages: label sits centred under its node so it can't clip.
          const narrow = w < 560;
          const labelStyle = narrow
            ? { left: Math.min(Math.max(n.x, 56), w - 56), top: n.y + 26 }
            : { left: right ? n.x + 20 : n.x - 20, top: n.y };
          // Keep the detail card inside the stage.
          const cardLeft = right ? Math.min(n.x - 120, w - 250) : Math.max(n.x - 120, 0);
          return (
            <li key={n.id}>
              <button
                type="button"
                aria-expanded={open}
                aria-describedby={open ? `node-${n.id}` : undefined}
                onPointerEnter={() => setActive(n.id)}
                onPointerLeave={() => setActive((a) => (a === n.id ? null : a))}
                onFocus={() => setActive(n.id)}
                onBlur={() => setActive((a) => (a === n.id ? null : a))}
                onKeyDown={(e) => {
                  if (e.key === "Escape") setActive(null);
                }}
                className={`readout absolute -translate-y-1/2 rounded-sm px-1.5 py-1 whitespace-nowrap transition-colors ${
                  narrow ? "-translate-x-1/2" : right ? "" : "-translate-x-full"
                } ${open ? "text-signal" : "text-ink-2 hover:text-ink"}`}
                style={labelStyle}
              >
                {data.name}
              </button>
              {open ? (
                <p
                  id={`node-${n.id}`}
                  role="tooltip"
                  className="pointer-events-none absolute w-[240px] border-l border-signal bg-bg/90 py-2 pr-2 pl-3 text-[0.95rem] leading-snug text-ink"
                  style={{ left: narrow ? Math.max(0, Math.min(n.x - 120, w - 240)) : cardLeft, top: n.y + (narrow ? 44 : 22) }}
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
      id="interface"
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
    >
      <p className="rise gl-only mt-10 max-w-[34rem] border-l border-signal pl-5 text-base leading-relaxed text-ink">
        {c.hint}
      </p>
      <p className="mt-8">
        <a href={c.href} className="link text-base" target="_blank" rel="noreferrer">
          homelab-mcp on GitHub
        </a>
      </p>
    </Chapter>
  );
}
