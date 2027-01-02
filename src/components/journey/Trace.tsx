"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { site } from "@/content/site";
import { KINDS } from "@/lib/untangle/answer";
import { quoteOf, useJourney, type Journey } from "./store";

/** The message cut wherever a source starts or ends. */
function pieces(mess: string, items: readonly { from: number; to: number }[]) {
  const cuts = [...new Set([0, mess.length, ...items.flatMap((i) => [i.from, i.to])])].sort((a, b) => a - b);
  return cuts.slice(0, -1).map((from, n) => ({ text: mess.slice(from, cuts[n + 1]), of: items.flatMap((i, at) => (i.from <= from && i.to >= cuts[n + 1] ? [at] : [])) }));
}

/** Each word on its own, so it can be moved. The spaces stay as they were. */
const words = (text: string) => text.split(/(\s+)/).map((part, n) => (n % 2 || !part ? part : <span key={n} className="w">{part}</span>));

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);
/** The size of the writing while it's on the line, and how strictly the rows take turns. */
const SMALL = 0.8;
const OVERLAP = 2.5;

export function Trace() {
  const j = useJourney();
  // A new message starts over.
  return j ? <Traced key={j.mess} j={j} /> : null;
}

/** The message comes off the line onto paper as you scroll to it, then each sorted line is drawn back to its words. */
function Traced({ j }: { j: Journey }) {
  const { journey: copy, mess: sorter } = site.conduction;
  const { items } = j.answer;
  const groups = useMemo(() => KINDS.map((kind) => ({ kind, items: items.map((item, at) => ({ item, at })).filter((x) => x.item.kind === kind) })).filter((g) => g.items.length), [items]);
  const order = useMemo(() => groups.flatMap((g) => g.items.map((x) => x.at)), [groups]);
  const [picked, setPicked] = useState(order[0] ?? 0);
  /** Whether someone has picked a line. Until then they take turns. */
  const [mine, setMine] = useState(false);
  const [landed, setLanded] = useState(false);
  const [wires, setWires] = useState<string[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  // The flight: where the scroll is, is where the words are. Backwards puts them back on the line.
  useEffect(() => {
    const sheet = said.current!;
    const rail = document.getElementById("line-ref");
    const all = [...sheet.querySelectorAll<HTMLElement>(".w")];
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const now = requestAnimationFrame(() => setLanded(true));
      return () => cancelAnimationFrame(now);
    }
    let frame = 0;
    // Where every word sits on the paper. Read once, as asking on every frame is slow on a weak machine.
    let words: { el: HTMLElement; row: number; x: number; y: number; start: number }[] = [];
    let rows = 1;
    let edge = { left: 0, top: 0 };
    const measure = () => {
      edge = { left: sheet.clientLeft, top: sheet.clientTop };
      const tops = [...new Set(all.map((w) => w.offsetTop))];
      const starts = tops.map((top) => Math.min(...all.filter((w) => w.offsetTop === top).map((w) => w.offsetLeft)));
      rows = tops.length;
      words = all.map((el) => {
        const row = tops.indexOf(el.offsetTop);
        return { el, row, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop + el.offsetHeight / 2, start: starts[row] };
      });
    };
    const move = () => {
      frame = 0;
      const H = window.innerHeight;
      const box = sheet.getBoundingClientRect();
      const p = clamp01((H * 0.92 - box.top) / (H * 0.57));
      setLanded(p === 1);
      if (p === 1 || box.bottom < 0 || box.top > H) {
        for (const w of all) {
          w.style.transform = w.style.color = "";
          w.style.opacity = p === 1 ? "" : "0";
        }
        return;
      }
      const line = rail?.getBoundingClientRect().left ?? window.innerWidth - 16;
      // A row of writing comes off the line at a time: upright on it, then swinging flat as one straight length into its place.
      const scrolled = sheet.scrollTop;
      for (const w of words) {
        const left = box.left + edge.left + w.start;
        const x = box.left + edge.left + w.x;
        const y = box.top + edge.top + w.y - scrolled;
        // Only a couple of rows are in the air at once, so they don't cross.
        const t = smooth(clamp01(p * (1 + OVERLAP) - (OVERLAP * w.row) / Math.max(1, rows - 1)));
        const size = SMALL + (1 - SMALL) * t;
        const turn = ((1 - t) * Math.PI) / 2;
        const out = (x - left) * size;
        const atX = line + (left - line) * t + out * Math.cos(turn);
        const atY = y + out * Math.sin(turn);
        w.el.style.opacity = String(clamp01(t * 6));
        // A row that hasn't started is unseen, so there's nothing else to set.
        if (!t) continue;
        w.el.style.color = t < 0.8 ? "var(--signal)" : "";
        w.el.style.transform = t === 1 ? "" : `translate(${atX - x}px, ${atY - y}px) rotate(${turn}rad) scale(${size})`;
      }
    };
    const ask = () => void (frame ||= requestAnimationFrame(move));
    const again = () => {
      measure();
      ask();
    };
    again();
    document.fonts.ready.then(again);
    window.addEventListener("scroll", ask, { passive: true });
    window.addEventListener("resize", again);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
      window.removeEventListener("resize", again);
    };
  }, []);

  // From the end of each line's words to the line.
  const draw = useCallback(() => {
    const box = root.current;
    if (!box || !said.current || !list.current) return;
    const o = box.getBoundingClientRect();
    const s = said.current.getBoundingClientRect();
    setWires(
      items.map((_, at) => {
        const marks = said.current!.querySelectorAll(`[data-of~="${at}"]`);
        const from = marks[marks.length - 1]?.getClientRects();
        const to = list.current!.querySelector(`[data-at="${at}"] .trace-line`);
        if (!from?.length || !to) return "";
        const a = from[from.length - 1];
        const b = to.getBoundingClientRect();
        if (b.left < s.right) return "";
        const x0 = a.right - o.left;
        const y0 = a.bottom - o.top - 1;
        const edge = s.right - o.left + 4;
        const x1 = b.left - o.left - 10;
        const y1 = b.top - o.top + b.height / 2;
        const mid = (edge + x1) / 2;
        return `M${x0} ${y0}H${edge}C${mid} ${y0} ${mid} ${y1} ${x1} ${y1}`;
      }),
    );
  }, [items]);

  useEffect(() => {
    if (!landed) return;
    const sizes = new ResizeObserver(draw);
    sizes.observe(root.current!);
    const later = setTimeout(draw, 500);
    return () => {
      sizes.disconnect();
      clearTimeout(later);
    };
  }, [landed, draw]);

  // Wide screens: the lines take turns until someone picks one.
  useEffect(() => {
    if (!landed || mine || window.matchMedia("(max-width: 899px), (prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      draw();
      setPicked((p) => order[(order.indexOf(p) + 1) % order.length]);
    }, 2200);
    return () => clearInterval(t);
  }, [landed, mine, order, draw]);

  // Phones: the message stays put, and the line being read marks its words in it.
  useEffect(() => {
    const phone = window.matchMedia("(max-width: 899px)");
    let frame = 0;
    const read = () => {
      frame = 0;
      if (!phone.matches || !list.current || !said.current) return;
      const under = said.current.getBoundingClientRect().bottom + 60;
      const rows = [...list.current.querySelectorAll<HTMLElement>("[data-at]")];
      if (!rows.length || rows[0].getBoundingClientRect().top > window.innerHeight) return;
      const row = rows.find((r) => r.getBoundingClientRect().bottom > under) ?? rows[rows.length - 1];
      setPicked(Number(row.dataset.at));
    };
    const ask = () => void (frame ||= requestAnimationFrame(read));
    window.addEventListener("scroll", ask, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", ask);
    };
  }, []);

  const pickLine = (at: number) => {
    setMine(true);
    setPicked(at);
    draw();
  };

  return (
    <div ref={root} className="trace" data-landed={landed ? "" : undefined}>
      <div className="trace-say">
        <h3 className="display">{j.saved ? copy.traceTitleSaved : copy.traceTitle}</h3>
        <p>{copy.traceBody}</p>
        <p className="trace-check">
          {sorter.checked(items.length, j.answer.dropped)} {j.saved ? sorter.saved : null}
        </p>
      </div>
      <div className="trace-from">
        <div ref={said} className="trace-sheet">
          {pieces(j.mess, items).map((p, n) =>
            p.of.length ? (
              <mark key={n} data-of={p.of.join(" ")} className={p.of.includes(picked) ? "is-on" : ""}>
                {words(p.text)}
              </mark>
            ) : (
              <span key={n}>{words(p.text)}</span>
            ),
          )}
        </div>
      </div>
      <div ref={list} className="trace-list">
        <p className="trace-gist">{j.answer.gist}</p>
        {groups.map((g) => (
          <section key={g.kind} aria-label={sorter.kinds[g.kind]}>
            <h4>{sorter.kinds[g.kind]}</h4>
            <ul>
              {g.items.map(({ item, at }) => (
                <li key={at}>
                  <button type="button" data-at={at} aria-pressed={picked === at} onClick={() => pickLine(at)} onFocus={() => pickLine(at)} onPointerEnter={(e) => e.pointerType === "mouse" && pickLine(at)}>
                    <span className="trace-line">{item.text}</span>
                    <span className="sr-only">
                      {sorter.quote} “{quoteOf(j.mess, item)}”
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <svg className="trace-wires" aria-hidden="true">
        {wires.map((d, at) => (d && at !== picked ? <path key={at} d={d} pathLength={1} style={{ transitionDelay: `${at * 90}ms` }} /> : null))}
        {wires[picked] ? <path key={`on${picked}`} d={wires[picked]} pathLength={1} className="is-on" /> : null}
      </svg>
    </div>
  );
}
