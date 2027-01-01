"use client";

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { site } from "@/content/site";
import { KINDS, type Answer, type Item } from "@/lib/untangle/answer";
import { outline, read, type Figure } from "@/lib/untangle/figure";
import { glyphsIn, Knot } from "@/lib/untangle/knot";
import type { Job } from "./Mess";

/** Long enough to see the knot form, even when the answer is already here. */
const SETTLE = 2200;
/** One off the page is a knot already, so it only has to grow. */
const GROW = 900;
/** Nobody has to find the loose end. It gives by itself in the end. */
const PATIENCE = 9000;
/** Sooner with a drawing, as that's something to watch until then. */
const LOOKED = 5500;

/** The lines of a reply, each as it arrives. */
async function* linesOf(body: ReadableStream<Uint8Array>) {
  const from = body.getReader();
  const text = new TextDecoder();
  let rest = "";
  for (;;) {
    const { done, value } = await from.read();
    rest += done ? text.decode() : text.decode(value, { stream: true });
    const lines = rest.split("\n");
    rest = done ? "" : lines.pop()!;
    for (const l of lines) if (l.trim()) yield JSON.parse(l) as unknown;
    if (done) return;
  }
}

type State = "tangle" | "ready" | "open" | "failed";

/** The mess, with the words behind each line of the answer marked. Pieces are cut wherever any mark starts or ends. */
function pieces(mess: string, items: readonly Item[]) {
  const cuts = [...new Set([0, mess.length, ...items.flatMap((i) => [i.from, i.to])])].sort((a, b) => a - b);
  return cuts.slice(0, -1).map((from, n) => ({ text: mess.slice(from, cuts[n + 1]), of: items.flatMap((i, at) => (i.from <= from && i.to >= cuts[n + 1] ? [at] : [])) }));
}

export function Untangle({ job, onShown, onClose }: { job: Job; onShown: () => void; onClose: () => void }) {
  const { mess: copy } = site.conduction;
  const [still] = useState(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  const [state, setState] = useState<State>("tangle");
  const [answer, setAnswer] = useState<Answer | null>(null);
  /** What Claude drew. Undefined until it's known whether there is one. */
  const [figure, setFigure] = useState<Figure | null>();
  /** The page opened before the drawing came, so its place is kept and nothing jumps. */
  const [held, setHeld] = useState(false);
  const known = useRef(false);
  const [why, setWhy] = useState("failed");
  const [picked, setPicked] = useState(0);
  const [copied, setCopied] = useState(false);
  const [wire, setWire] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const sheet = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const said = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const knot = useRef<Knot | null>(null);

  const shown = useRef(onShown);
  // The dialog, the knot, and the question, all at once.
  useEffect(() => {
    const d = dialog.current!;
    const root = document.documentElement;
    d.showModal();
    shown.current();
    // The page behind stops drawing while it fades: two at once is too much for a big screen. A beat first, so a knot taken off it is gone.
    const held = setTimeout(() => (root.dataset.held = ""), 60);
    const stop = new AbortController();
    const began = performance.now();
    let timer = 0;
    if (!still) {
      const style = getComputedStyle(d);
      const paper = getComputedStyle(sheet.current!);
      knot.current = new Knot(canvas.current!, job.from, getComputedStyle(said.current!).fontFamily, { light: style.getPropertyValue("--ink"), dark: paper.getPropertyValue("--ink"), thread: style.getPropertyValue("--signal") }, {
        frame(open, shape, end) {
          if (sheet.current) sheet.current.style.clipPath = shape;
          d.toggleAttribute("data-lit", open > 0.9);
          d.toggleAttribute("data-pulled", !!knot.current?.going);
          if (handle.current) handle.current.style.transform = `translate(${end.x}px, ${end.y}px)`;
        },
        straight() {
          // Not removed: until React catches up, the stylesheet still has it shut.
          if (sheet.current) sheet.current.style.clipPath = "none";
          setHeld(!known.current);
          setState("open");
        },
      }, job.hung);
    }
    const fail = (reason: string) => {
      if (stop.signal.aborted) return;
      setWhy(reason);
      setState("failed");
    };
    const got = (a: Answer) => {
      timer = window.setTimeout(
        () => {
          setAnswer(a);
          if (still) setHeld(!known.current);
          setState(still ? "open" : "ready");
        },
        still || job.hung?.hand ? 0 : Math.max(0, (job.hung ? GROW : SETTLE) - (performance.now() - began)),
      );
    };
    if (job.saved) {
      known.current = true;
      got(job.saved);
      setFigure(job.saved.figure ?? null);
    }
    else
      fetch("/api/untangle", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mess: job.mess }), signal: stop.signal })
        .then(async (r) => {
          if (!r.ok || !r.body) return fail((await r.json().catch(() => null))?.why ?? "failed");
          let answered = false;
          try {
            for await (const line of linesOf(r.body)) {
              if (answered) {
                known.current = true;
                setFigure(line as Figure | null);
              } else got(line as Answer);
              answered = true;
            }
          } catch {
            // Cut off after the answer: there's only no drawing.
            if (!answered) return fail("failed");
          }
          if (!answered) fail("failed");
          else if (!stop.signal.aborted) {
            known.current = true;
            setFigure((f) => f ?? null);
          }
        })
        .catch(() => fail("failed"));
    return () => {
      clearTimeout(held);
      clearTimeout(timer);
      stop.abort();
      knot.current?.dispose();
      knot.current = null;
      delete root.dataset.held;
    };
  }, [job, still]);

  const patience = useRef(0);
  const ready = useRef(0);
  const wait = useCallback(function again(ms = PATIENCE) {
    clearTimeout(patience.current);
    patience.current = window.setTimeout(() => {
      if (knot.current?.turning) again();
      else if (knot.current && !knot.current.held) knot.current.settle(true);
    }, ms);
  }, []);

  // The answer is laid out, unseen, so the knot knows where each word belongs.
  useLayoutEffect(() => {
    if (state !== "ready") return;
    const land = () => knot.current?.land(glyphsIn(said.current!, said.current!.getBoundingClientRect()));
    land();
    handle.current?.focus({ preventScroll: true });
    window.addEventListener("resize", land);
    return () => window.removeEventListener("resize", land);
  }, [state]);

  useLayoutEffect(() => {
    if (state !== "ready") return;
    if (figure) knot.current?.show(outline(figure));
    // No drawing after all: that's no reason to start counting again.
    ready.current ||= performance.now();
    wait(figure ? LOOKED : Math.max(0, PATIENCE - (performance.now() - ready.current)));
    return () => clearTimeout(patience.current);
  }, [state, figure, wait]);

  useEffect(() => {
    if (state === "open") heading.current?.focus({ preventScroll: true });
  }, [state]);

  // From the picked line back to the words it came from.
  const trace = useCallback(() => {
    const from = said.current?.querySelector(`[data-of~="${picked}"]`);
    const to = list.current?.querySelector(`[data-at="${picked}"]`);
    if (!from || !to || !body.current) return setWire("");
    const o = body.current.getBoundingClientRect();
    const s = said.current!.getBoundingClientRect();
    const rects = from.getClientRects();
    const a = rects[rects.length - 1];
    // Closing: the words have gone, and this was still to come.
    if (!a) return;
    const b = to.getBoundingClientRect();
    // Stacked, on a phone, there's no gap to cross.
    if (b.left < s.right || a.bottom < s.top || a.top > s.bottom) return setWire("");
    const x0 = a.right - o.left;
    const y0 = a.bottom - o.top + 1;
    const edge = s.right - o.left + 8;
    const x1 = b.left - o.left - 10;
    const y1 = b.top - o.top + parseFloat(getComputedStyle(to).lineHeight) / 2 + parseFloat(getComputedStyle(to).paddingTop);
    const mid = (edge + x1) / 2;
    setWire(`M${x0} ${y0}H${edge}C${mid} ${y0} ${mid} ${y1} ${x1} ${y1}`);
  }, [picked]);

  useEffect(() => {
    if (state !== "open") return;
    const box = said.current!;
    const mark = box.querySelector<HTMLElement>(`[data-of~="${picked}"]`);
    if (mark && box.scrollHeight > box.clientHeight) box.scrollTop = mark.offsetTop - box.clientHeight / 2;
    // The lines are still rising into place at first.
    const frame = requestAnimationFrame(trace);
    const later = setTimeout(trace, 900);
    window.addEventListener("resize", trace);
    box.addEventListener("scroll", trace, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(later);
      window.removeEventListener("resize", trace);
      box.removeEventListener("scroll", trace);
    };
  }, [state, picked, trace]);

  const grab = useRef<{ x: number; y: number; ex: number; ey: number; moved: number } | null>(null);
  const drop = () => {
    const g = grab.current;
    grab.current = null;
    if (!g || !knot.current) return;
    // A tap counts: it's a button too.
    const straight = g.moved < 6 || knot.current.asked > 0.22;
    knot.current.settle(straight);
    if (!straight) wait();
  };

  // Pulled straight off the page: the hand that took it still has hold of the end.
  useEffect(() => {
    const hand = job.hung?.hand;
    if (!hand || still) return;
    // A flick, over before this was here: it still pulled.
    if (hand.gone) return knot.current?.settle(true);
    let held = true;
    const move = (e: PointerEvent) => {
      if (!held || e.pointerId !== hand.id) return;
      // Let go outside the window.
      if (e.pointerType === "mouse" && !e.buttons) up(e);
      else knot.current?.draw(e.clientX, e.clientY);
    };
    const up = (e: PointerEvent) => {
      if (!held || e.pointerId !== hand.id) return;
      held = false;
      if (!knot.current) return;
      const straight = knot.current.asked > 0.22;
      knot.current.settle(straight);
      if (!straight) wait();
    };
    knot.current?.draw(hand.x, hand.y);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
    };
  }, [job, still, wait]);

  const groups = KINDS.map((kind) => ({ kind, items: (answer?.items ?? []).map((item, at) => ({ item, at })).filter((x) => x.item.kind === kind) })).filter((g) => g.items.length);

  const asText = () => [answer!.gist, ...groups.map((g) => [copy.kinds[g.kind], ...g.items.map((x) => `- ${x.item.text}`)].join("\n"))].join("\n\n");

  return createPortal(
    <dialog ref={dialog} className="untangle" data-state={state} aria-label={copy.dialog} onClose={onClose}>
      <div ref={sheet} className="untangle-sheet paper" inert={state !== "open"}>
        <div ref={body} className="untangle-body">
          <div className="untangle-from">
            <h3 className="untangle-kind">{copy.gave}</h3>
            <div ref={said} className="untangle-said" tabIndex={state === "open" ? 0 : -1} role="group" aria-label={copy.gave}>
              {pieces(job.mess, answer?.items ?? []).map((p, n) =>
                p.of.length ? (
                  <mark key={n} data-of={p.of.join(" ")} className={p.of.includes(picked) ? "is-on" : ""}>
                    {p.text}
                  </mark>
                ) : (
                  p.text
                ),
              )}
            </div>
            {figure || held ? (
              <figure className="untangle-figure">
                {/* Drawn from the points that were read, not from what came back. */}
                <svg viewBox="-4 -4 108 108" aria-hidden="true">
                  {figure?.strokes.map((s, n) => (
                    <polyline key={n} pathLength={1} points={(read(s) ?? []).map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ")} />
                  ))}
                </svg>
                <figcaption>{figure ? copy.drew(figure.thing) : figure === undefined ? copy.drawing : null}</figcaption>
              </figure>
            ) : null}
          </div>
          {answer ? (
            <div ref={list} className="untangle-answer">
              <h2 ref={heading} tabIndex={-1} className="untangle-gist display">
                {answer.gist}
              </h2>
              {groups.map((g) => (
                <section key={g.kind} aria-label={copy.kinds[g.kind]} className="untangle-group">
                  <h3 className="untangle-kind">{copy.kinds[g.kind]}</h3>
                  <ul>
                    {g.items.map(({ item, at }) => (
                      <li key={at}>
                        <button
                          type="button"
                          data-at={at}
                          className="untangle-item"
                          aria-pressed={picked === at}
                          onClick={() => setPicked(at)}
                          onFocus={() => setPicked(at)}
                          onPointerEnter={(e) => e.pointerType === "mouse" && setPicked(at)}
                        >
                          {item.text}
                          <span className="untangle-quote">
                            {copy.quote} “{job.mess.slice(item.from, item.to).replace(/\s+/g, " ")}”
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
              <p className="untangle-check">
                {answer.items.length ? copy.checked(answer.items.length, answer.dropped) : null} {job.saved ? copy.saved : null}
              </p>
              <div className="untangle-next">
                <a href="#contact" className="go" onClick={() => dialog.current?.close()}>
                  {copy.bigger}
                </a>
                <button type="button" className="way is-side" onClick={() => dialog.current?.close()}>
                  {copy.another}
                </button>
                {answer.items.length ? (
                  <button
                    type="button"
                    className="way is-side"
                    onClick={() =>
                      navigator.clipboard?.writeText(asText()).then(
                        () => setCopied(true),
                        () => {},
                      )
                    }
                  >
                    <span aria-live="polite">{copied ? copy.copied : copy.copy}</span>
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}
          <svg className="untangle-wire" aria-hidden="true">
            {wire ? <path key={wire} d={wire} pathLength={1} /> : null}
          </svg>
        </div>
      </div>
      {still ? null : <canvas ref={canvas} className="untangle-knot" aria-hidden="true" />}
      <p className="untangle-status" role="status">
        {state === "tangle" ? copy.working : state === "ready" && figure ? <span className="sr-only">{copy.drew(figure.thing)}</span> : state === "ready" && figure === undefined ? copy.drawing : state === "failed" ? copy.why[why as keyof typeof copy.why] ?? copy.why.failed : ""}
      </p>
      {state === "failed" ? (
        <button type="button" className="go untangle-back cursor-pointer" onClick={() => dialog.current?.close()}>
          {copy.back}
        </button>
      ) : null}
      {state === "ready" ? (
        <button
          ref={handle}
          type="button"
          className="untangle-end"
          onPointerDown={(e) => {
            if (!knot.current || e.button) return;
            e.currentTarget.setPointerCapture(e.pointerId);
            grab.current = { x: e.clientX, y: e.clientY, ex: knot.current.end.x, ey: knot.current.end.y, moved: 0 };
            knot.current.draw(knot.current.end.x, knot.current.end.y);
          }}
          onPointerMove={(e) => {
            const g = grab.current;
            if (!g || !knot.current) return;
            const dx = e.clientX - g.x;
            const dy = e.clientY - g.y;
            g.moved = Math.max(g.moved, Math.hypot(dx, dy));
            knot.current.draw(g.ex + dx, g.ey + dy);
          }}
          onPointerUp={drop}
          onPointerCancel={drop}
          // The keyboard and screen readers. A pointer has been dealt with by now.
          onClick={(e) => e.detail === 0 && knot.current?.settle(true)}
        >
          <span className="untangle-grip" aria-hidden="true" />
          <span>{copy.pull}</span>
        </button>
      ) : null}
      <button type="button" className="untangle-close cursor-pointer" onClick={() => dialog.current?.close()}>
        {copy.close}
      </button>
    </dialog>,
    document.body,
  );
}
