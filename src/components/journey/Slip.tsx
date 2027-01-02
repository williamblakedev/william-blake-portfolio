"use client";

import { useEffect, useRef, useState } from "react";
import { messes } from "@/content/messes";
import { site } from "@/content/site";
import { LIMITS } from "@/lib/untangle/answer";
import { pick, send, useJourney } from "./store";
import { fly } from "./fly";

/** The first screen's piece of paper: the message everything below is done to. */
export function Slip() {
  const { journey: copy, mess: words } = site.conduction;
  const j = useJourney();
  const box = useRef<HTMLTextAreaElement>(null);
  const [draft, setDraft] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const [sent, setSent] = useState(false);
  const text = draft ?? j.mess;
  const own = draft !== null || !j.saved;

  // As tall as what's on it, up to the height the screen allows.
  useEffect(() => {
    const el = box.current!;
    const fit = () => {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    };
    fit();
    document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [text]);

  const go = async () => {
    const mess = text.trim();
    if (mess.length < LIMITS.min || mess.length > LIMITS.max) {
      setNote(mess.length > LIMITS.max ? words.long(mess.length) : mess ? words.short : words.empty);
      box.current?.focus();
      return;
    }
    setNote("");
    box.current?.blur();
    if (!(await send(mess))) return;
    setDraft(null);
    setSent(true);
    await fly(box.current!);
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    document.querySelector(".trace")?.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
  };

  const take = (n: number) => {
    setDraft(null);
    setSent(false);
    setNote("");
    pick(n);
  };

  const status = note || (j.status === "failed" ? words.why[j.why as keyof typeof words.why] ?? words.why.failed : j.status === "reading" ? words.working : own ? words.privacy : j.saved ? copy.madeUp : "");

  return (
    <form
      id="mess"
      className="slip enter"
      style={{ "--d": "900ms" } as React.CSSProperties}
      data-status={j.status}
      onSubmit={(e) => {
        e.preventDefault();
        void go();
      }}
    >
      <div className="slip-sheet">
        <label htmlFor="slip-box" className="slip-label">
          {own ? copy.yours : copy.label}
        </label>
        <textarea
          id="slip-box"
          ref={box}
          className="slip-box"
          rows={3}
          value={text}
          spellCheck={false}
          aria-describedby="slip-note"
          // A ready-made one is there to be typed over.
          onFocus={(e) => !own && e.currentTarget.select()}
          onChange={(e) => {
            setDraft(e.target.value);
            setSent(false);
            setNote("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void go();
            }
          }}
        />
      </div>
      <div className="slip-row">
        <button type="submit" className="go cursor-pointer" disabled={j.status === "reading"}>
          {sent && draft === null ? copy.again : copy.go}
        </button>
        <span className="slip-mine" role="group" aria-label={copy.pickLabel}>
          {messes.map((m, n) => (
            <button key={m.name} type="button" aria-pressed={j.saved && draft === null && j.mess === m.mess} onClick={() => take(n)}>
              {m.name[0].toUpperCase() + m.name.slice(1)}
            </button>
          ))}
        </span>
      </div>
      <p id="slip-note" className="slip-note" role="status">
        {status}
      </p>
    </form>
  );
}
