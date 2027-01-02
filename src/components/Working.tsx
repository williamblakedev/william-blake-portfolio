"use client";

import Link from "next/link";
import { useEffect, useRef, useSyncExternalStore } from "react";
import { formatChecked, workingById, workingNo } from "@/content/working";

let openId: string | null = null;
let stopHolding = () => {};
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function emit() {
  for (const listener of listeners) listener();
}

function setOpen(id: string | null) {
  if (openId === id) return;
  openId = id;
  emit();
}

/** A little longer than .wk-fold takes to open. */
const FOLDING = 520;

/**
 * Open or close a card without the words beside it jumping. A card closing further up, or a sticky column growing, moves
 * the page under the reader, so this keeps `id`'s card at one height on screen until the folds have settled.
 * `reveal` puts all of the card on screen first. Anything the reader does to scroll takes over.
 */
function turn(id: string, next: string | null, reveal = false) {
  stopHolding();
  const card = document.getElementById(`wk-${id}`);
  if (!card) return setOpen(next);
  const { top, height } = card.getBoundingClientRect();
  const room = window.innerHeight - 16;
  const at = reveal && top + height > room ? Math.max(16, room - height) : top;
  setOpen(next);

  const until = performance.now() + FOLDING;
  let frame = 0;
  let held = false;
  const takeOver = ["wheel", "touchmove", "pointerdown", "keydown"] as const;
  const stop = () => {
    cancelAnimationFrame(frame);
    for (const e of takeOver) window.removeEventListener(e, stop);
  };
  const hold = () => {
    // Gone to another page: that one's scroll isn't ours to move.
    if (!card.isConnected) return stop();
    const off = card.getBoundingClientRect().top - at;
    // A frame that comes too late mustn't undo a scroll made since, unless it's the first and nothing has been held yet.
    const late = held && performance.now() >= until;
    held = true;
    if (!late && Math.abs(off) >= 1) window.scrollBy({ top: off, left: 0, behavior: "instant" });
    if (performance.now() < until) frame = requestAnimationFrame(hold);
    else stop();
  };
  for (const e of takeOver) window.addEventListener(e, stop, { passive: true });
  frame = requestAnimationFrame(hold);
  stopHolding = stop;
}

/** If a card unmounts while open (route change), leave the next page closed. */
function release(id: string) {
  stopHolding();
  if (openId === id) openId = null;
}

const closedOnServer = () => false;

function WorkingLink({ href, children }: { href: string; children: React.ReactNode }) {
  if (href.startsWith("/") && !href.startsWith("//")) {
    return (
      <Link href={href} className="wk-link">
        {children}
      </Link>
    );
  }
  const external = href.startsWith("http");
  return (
    <a href={href} className="wk-link" {...(external ? { target: "_blank", rel: "noreferrer" } : {})}>
      {children}
    </a>
  );
}

export function WorkingMark({ id }: { id: string }) {
  const w = workingById(id);
  const n = workingNo(id);
  const open = useSyncExternalStore(subscribe, () => openId === id, closedOnServer);
  return (
    <button
      type="button"
      id={`wk-mark-${id}`}
      className="wk-mark"
      aria-expanded={open}
      aria-controls={`wk-${id}`}
      aria-label={`${open ? "Hide" : "Show"} the working for ${w.claim} — working ${n}`}
      // A pointer opened it: show the whole card. From the keyboard the mark stays put, and Tab scrolls to the card's links.
      onClick={(e) => turn(id, open ? null : id, !open && e.detail > 0)}
    >
      {n}
    </button>
  );
}

/**
 * A paragraph's words, with the mark straight after the claim in them. `lead` is any start of the claim that's set apart from `text`.
 * Throws if the claim isn't there, so a page can't drift from its working.
 */
export function Claim({ id, text, lead = "" }: { id: string; text: string; lead?: string }) {
  const { claim } = workingById(id);
  const at = (lead + text).indexOf(claim);
  if (at < 0) throw new Error(`The claim for "${id}" isn't in: ${lead}${text}`);
  const end = at + claim.length - lead.length;
  // The last word keeps the mark with it, so the number never starts a line alone.
  const word = text.lastIndexOf(" ", end - 1) + 1;
  return (
    <>
      {text.slice(0, word)}
      <span className="whitespace-nowrap">
        {text.slice(word, end)}
        <WorkingMark id={id} />
      </span>
      {text.slice(end)}
    </>
  );
}

export function WorkingCard({ id }: { id: string }) {
  const w = workingById(id);
  const open = useSyncExternalStore(subscribe, () => openId === id, closedOnServer);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => release(id), [id]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const active = document.activeElement;
      if (active && cardRef.current?.contains(active)) {
        const mark = document.getElementById(`wk-mark-${id}`);
        mark?.focus({ preventScroll: true });
        // Under the nav, or off the screen: bring it back at once, since a smooth scroll would be cut short by turn().
        const top = mark?.getBoundingClientRect().top ?? 0;
        if (top < 80 || top > window.innerHeight - 40) mark?.scrollIntoView({ block: "center", behavior: "instant" });
      }
      turn(id, null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, id]);

  const nn = String(workingNo(id)).padStart(2, "0");

  return (
    <div className="wk-fold" data-open={open}>
      <div>
        <div
          ref={cardRef}
          id={`wk-${id}`}
          className="wk-card"
          role="region"
          aria-labelledby={`wk-mark-${id}`}
          inert={!open}
        >
          <p className="wk-kicker">
            <span>The working</span>
            <span>
              {nn} · {w.where}
            </span>
          </p>
          <p className="wk-claim">{w.claim}</p>
          <dl className="wk-rows">
            <div className="wk-row">
              <dt>From</dt>
              <dd>
                {w.from}
                {w.links.length ? (
                  <span className="wk-links">
                    {w.links.map((l) => (
                      <span key={l.href}>
                        <WorkingLink href={l.href}>{l.label}</WorkingLink>
                      </span>
                    ))}
                  </span>
                ) : null}
              </dd>
            </div>
            <div className="wk-row">
              <dt>How</dt>
              <dd>{w.how}</dd>
            </div>
            <div className="wk-row">
              <dt>Doesn’t cover</dt>
              <dd>{w.limit}</dd>
            </div>
          </dl>
          <p className="wk-foot">Checked {formatChecked(w.checked)}</p>
        </div>
      </div>
    </div>
  );
}
