"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { site } from "@/content/site";
import { KINDS } from "@/lib/untangle/answer";
import { quoteOf, useJourney } from "./store";

/** The message cut wherever a source starts or ends. */
function pieces(mess: string, items: readonly { from: number; to: number }[]) {
  const cuts = [...new Set([0, mess.length, ...items.flatMap((i) => [i.from, i.to])])].sort((a, b) => a - b);
  return cuts.slice(0, -1).map((from, n) => ({ text: mess.slice(from, cuts[n + 1]), of: items.flatMap((i, at) => (i.from <= from && i.to >= cuts[n + 1] ? [at] : [])) }));
}

/** The sorted lines, each drawn back to the words it came from. On paper, under Clinx: the same rule, on your message. */
export function Trace() {
  const { journey: copy, mess: words } = site.conduction;
  const j = useJourney();
  const { items } = j.answer;
  const [picked, setPicked] = useState(0);
  /** Whether someone has picked a line. Until then they take turns. */
  const [mine, setMine] = useState(false);
  const [seen, setSeen] = useState(false);
  const [wires, setWires] = useState<string[]>([]);
  const root = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => KINDS.map((kind) => ({ kind, items: items.map((item, at) => ({ item, at })).filter((x) => x.item.kind === kind) })).filter((g) => g.items.length), [items]);
  const order = useMemo(() => groups.flatMap((g) => g.items.map((x) => x.at)), [groups]);

  const [was, setWas] = useState(j.mess);
  if (was !== j.mess) {
    setWas(j.mess);
    setPicked(order[0] ?? 0);
    setMine(false);
  }

  // From each line's left edge to the end of its words.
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
    const box = root.current!;
    const sizes = new ResizeObserver(() => draw());
    sizes.observe(box);
    document.fonts.ready.then(draw);
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { rootMargin: "0px 0px -30% 0px" });
    io.observe(box);
    const later = setTimeout(draw, 1200);
    return () => {
      sizes.disconnect();
      io.disconnect();
      clearTimeout(later);
    };
  }, [draw]);

  // Wide screens: the lines take turns until someone picks one.
  useEffect(() => {
    if (!seen || mine || !order.length || window.matchMedia("(max-width: 899px), (prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => {
      draw();
      setPicked((p) => order[(order.indexOf(p) + 1) % order.length]);
    }, 2200);
    return () => clearInterval(t);
  }, [seen, mine, order, draw]);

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
    <div ref={root} className="trace" data-seen={seen ? "" : undefined}>
      <div className="trace-say">
        <h3 className="display">{copy.traceTitle}</h3>
        <p>{copy.traceBody}</p>
        <p className="trace-check">
          {items.length ? words.checked(items.length, j.answer.dropped) : null} {j.saved ? words.saved : null}
        </p>
      </div>
      <div className="trace-from">
        <div ref={said} className="trace-sheet">
          {pieces(j.mess, items).map((p, n) =>
            p.of.length ? (
              <mark key={n} data-of={p.of.join(" ")} className={p.of.includes(picked) ? "is-on" : ""}>
                {p.text}
              </mark>
            ) : (
              p.text
            ),
          )}
        </div>
      </div>
      <div ref={list} className="trace-list">
        <p className="trace-gist">{j.answer.gist}</p>
        {groups.map((g) => (
          <section key={g.kind} aria-label={words.kinds[g.kind]}>
            <h4>{words.kinds[g.kind]}</h4>
            <ul>
              {g.items.map(({ item, at }) => (
                <li key={`${j.mess}${at}`}>
                  <button type="button" data-at={at} aria-pressed={picked === at} onClick={() => pickLine(at)} onFocus={() => pickLine(at)} onPointerEnter={(e) => e.pointerType === "mouse" && pickLine(at)}>
                    <span className="trace-line">{item.text}</span>
                    <span className="sr-only">
                      {words.quote} “{quoteOf(j.mess, item)}”
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
      <svg className="trace-wires" aria-hidden="true">
        {wires.map((d, at) => (d && at !== picked ? <path key={`${j.mess}${at}`} d={d} pathLength={1} style={{ transitionDelay: `${at * 110}ms` }} /> : null))}
        {wires[picked] ? <path key={`on${j.mess}${picked}`} d={wires[picked]} pathLength={1} className="is-on" /> : null}
      </svg>
    </div>
  );
}
