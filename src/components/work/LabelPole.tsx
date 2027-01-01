"use client";

import { useState } from "react";
import { topEnergy } from "@/content/work";

const copy = topEnergy.label;

/** Where each fault is in the drawing, in its own units: 520 by 620. */
const AT: Record<string, { x: number; y: number; w: number; h: number; under?: boolean }> = {
  arm: { x: 322, y: 128, w: 124, h: 62 },
  cap: { x: 66, y: 62, w: 62, h: 84 },
  brace: { x: 166, y: 176, w: 82, h: 84, under: true },
  foot: { x: 216, y: 506, w: 88, h: 78 },
};
const W = 520;
const H = 620;

/** A pole with four things wrong with it, to find the way the training images were labelled: by looking. */
export function LabelPole() {
  const [found, setFound] = useState<readonly string[]>([]);
  const done = found.length === copy.spots.length;
  const names = copy.spots.filter((s) => done || s.id === found.at(-1)).map((s) => s.name);

  return (
    <div className="over-line self-center">
      <div className="pole-photo" data-done={done || undefined}>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          {/* Wires, away over the hills. */}
          <g className="is-wire">
            <path d="M97 84C40 104 20 110 -10 112" />
            <path d="M202 86C120 128 50 142 -10 146" />
            <path d="M318 86C400 128 470 142 530 146" />
            <path d="M423 84C470 104 500 110 530 112" />
          </g>
          <path className="is-hill" d="M0 540C90 512 150 520 230 534S420 520 520 500V620H0Z" />
          {/* Pole, with grain. */}
          <path className="is-wood" d="M243 60L277 60L286 590L234 590Z" />
          <g className="is-grain">
            <path d="M252 70C250 220 249 380 246 500" />
            <path d="M262 64C263 200 260 330 263 496" />
            <path d="M270 90C272 240 272 360 276 500" />
            <path d="M257 300C254 340 256 372 258 400" />
          </g>
          {/* Crossarm, split at the right-hand end. */}
          <path className="is-wood" d="M70 142H350L372 148L352 153L380 156L450 142V166H388L352 161L366 168H70Z" />
          <path className="is-grain" d="M80 150H340M84 160H330M400 158H444" />
          <path className="is-split" d="M446 150L398 154L374 151L352 157L330 154" />
          {/* Braces: one sound, one rusted. */}
          <path className="is-steel" d="M350 168L274 250" />
          <path className="is-steel" d="M170 168L246 250" />
          <path className="is-rust" d="M182 181L238 241" />
          <path className="is-rust is-drip" d="M196 198v20M212 215v26M226 229v18" />
          {/* Insulators. The left one has lost its top. */}
          {[202, 318, 423].map((x) => (
            <g key={x} className="is-glass">
              <path className="is-pin" d={`M${x} 143V126`} />
              <path d={`M${x - 15} 128H${x + 15}L${x + 11} 117H${x - 11}Z`} />
              <path d={`M${x - 12} 115H${x + 12}L${x + 9} 104H${x - 9}Z`} />
              <path d={`M${x - 9} 102H${x + 9}L${x + 5} 86H${x - 5}Z`} />
            </g>
          ))}
          <g className="is-glass">
            <path className="is-pin" d="M97 143V126" />
            <path d="M82 128H112L108 117H86Z" />
            <path d="M85 115H109L104 108L99 111L95 101L90 106Z" />
            <path d="M112 104L118 98L121 105Z" />
          </g>
          {/* Rot where it meets the ground. */}
          <path className="is-rot is-damp" d="M236 530C244 506 252 516 258 500S274 512 284 532L286 590H234Z" />
          <path className="is-rot" d="M235 548C246 540 244 528 254 524S262 540 270 536S282 546 285 560L286 590H234Z" />
          <path className="is-split" d="M247 588C248 566 244 556 252 542M268 588C266 570 272 560 266 548" />
        </svg>
        {copy.spots.map((s) => {
          const a = AT[s.id];
          const on = found.includes(s.id);
          return (
            <button
              key={s.id}
              type="button"
              className="pole-spot"
              data-on={on || undefined}
              data-under={a.under || undefined}
              aria-label={on ? `Found: ${s.name}` : s.look}
              aria-disabled={on}
              style={{ left: `${(a.x / W) * 100}%`, top: `${(a.y / H) * 100}%`, width: `${(a.w / W) * 100}%`, height: `${(a.h / H) * 100}%` }}
              onClick={() => setFound((f) => (f.includes(s.id) ? f : [...f, s.id]))}
            >
              {on ? <span className="readout pole-tag">{s.name}</span> : null}
            </button>
          );
        })}
      </div>
      <div className="bg-bg pt-5">
        <p className="text-[1.25rem] leading-snug text-ink" role="status">
          {/* The picture shows what was found, so say it too. */}
          <span className="sr-only">{names.map((n) => `${n}. `)}</span>
          <span>{done ? copy.done : found.length ? copy.found(found.length) : copy.ask}</span>
        </p>
        <button
          type="button"
          className="link mt-1 inline-flex min-h-11 cursor-pointer items-center text-[1.0625rem]"
          onClick={() => setFound(done ? [] : copy.spots.map((s) => s.id))}
        >
          {done ? copy.again : copy.show}
        </button>
        <p className="readout text-ink-3">{copy.note}</p>
      </div>
    </div>
  );
}
