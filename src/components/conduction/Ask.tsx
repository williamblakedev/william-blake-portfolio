"use client";

import { useState } from "react";
import { site } from "@/content/site";

/** Three calls to isncsci-mcp, and what it really sent back. */
export function Ask() {
  const { ask } = site.conduction.more;
  const [at, setAt] = useState(0);
  const call = ask.calls[at];
  return (
    <div className="toy" data-light="panel">
      <p className="label text-ink-2">{ask.title}</p>
      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label={ask.title}>
        {ask.calls.map((c, i) => (
          <button key={c.label} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="toy-pick">
            {c.label}
          </button>
        ))}
      </div>
      <div role="status" className="toy-say">
        <div key={at} className="toy-in">
          <p className={`display ${call.ok ? "text-ink" : "text-signal"} text-[clamp(1.8rem,1.3rem+1.6vw,2.9rem)]`}>{call.head}</p>
          <p className="readout mt-3 leading-relaxed text-ink-2">{call.reply}</p>
        </div>
      </div>
    </div>
  );
}
