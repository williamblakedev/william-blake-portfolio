"use client";

import { useState } from "react";
import { site } from "@/content/site";

/** Three calls to isncsci-mcp, and what it really sent back. */
export function Ask() {
  const { ask } = site.conduction.more;
  const [at, setAt] = useState(0);
  const call = ask.calls[at];
  return (
    <div className="toy">
      <p className="label text-ink">{ask.title}</p>
      <div className="mt-3 flex flex-wrap gap-x-7 gap-y-1" role="group" aria-label={ask.title}>
        {ask.calls.map((c, i) => (
          <button key={c.label} type="button" aria-pressed={i === at} onClick={() => setAt(i)} className="pick">
            {c.label}
          </button>
        ))}
      </div>
      <div role="status" className="toy-say">
        <div key={at} className="toy-in">
          <p className={`display ${call.ok ? "text-ink" : "text-signal"} text-[clamp(1.8rem,1.3rem+1.6vw,2.9rem)]`}>{call.head}</p>
          <p className="code mt-3 leading-relaxed text-ink-2">{call.reply}</p>
        </div>
      </div>
    </div>
  );
}
