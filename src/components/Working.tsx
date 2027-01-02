"use client";

import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { formatChecked, workingById, workingNo } from "@/content/working";

let openId: string | null = null;
let pendingScroll = false;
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

/** If a card unmounts while open (route change), leave the next page closed. */
function release(id: string) {
  if (openId === id) {
    openId = null;
    pendingScroll = false;
  }
}

const closedOnServer = () => false;
const useSafeLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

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
      onClick={(e) => {
        if (open) {
          setOpen(null);
        } else {
          pendingScroll = e.detail > 0;
          setOpen(id);
        }
      }}
    >
      {n}
    </button>
  );
}

export function WorkingCard({ id }: { id: string }) {
  const w = workingById(id);
  const open = useSyncExternalStore(subscribe, () => openId === id, closedOnServer);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => () => release(id), [id]);

  useSafeLayoutEffect(() => {
    if (!open || !pendingScroll) return;
    pendingScroll = false;
    // A pointer opened it, so bring the card into view if it is below the fold.
    // Keyboard focus stays on the mark; Tab then scrolls to the links in the card.
    const r = cardRef.current?.getBoundingClientRect();
    if (r && r.bottom > window.innerHeight - 16) {
      const top = r.height > window.innerHeight - 32 ? r.top - 16 : r.bottom - (window.innerHeight - 16);
      window.scrollBy({ top, left: 0, behavior: "instant" });
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      const active = document.activeElement;
      if (active && cardRef.current?.contains(active)) {
        document.getElementById(`wk-mark-${id}`)?.focus();
      }
      setOpen(null);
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
