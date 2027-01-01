"use client";

import dynamic from "next/dynamic";
import { useEffect, useId, useRef, useState } from "react";
import { messes } from "@/content/messes";
import { site } from "@/content/site";
import { LIMITS, type Answer } from "@/lib/untangle/answer";
import type { Glyph } from "@/lib/untangle/knot";

const load = () => import("./Untangle");
const Untangle = dynamic(() => load().then((m) => m.Untangle), { ssr: false });

export type Job = { mess: string; from: Glyph[]; /** A ready-made one comes with its answer. */ saved: Answer | null };

/** Light sent down the line beside this, towards what it comes back as. */
function pulse(el: Element | null) {
  const r = el?.getBoundingClientRect();
  if (r) window.dispatchEvent(new CustomEvent("conduction:pulse", { detail: r.top + r.height / 2 }));
}

/** The offer, taken literally: an empty page, and someone's own mess to put on it. */
export function Mess() {
  const { mess: copy } = site.conduction;
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const pouring = useRef(0);
  /** All of the example that's on its way in. */
  const coming = useRef("");
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [job, setJob] = useState<Job | null>(null);
  const answered = (mess: string) => messes.find((m) => m.mess === mess)?.answer ?? null;

  useEffect(() => () => cancelAnimationFrame(pouring.current), []);

  /** A borrowed mess pours in a few words at a time. Typing, or asking for the answer, cuts it short. */
  const pour = (mess: string) => {
    cancelAnimationFrame(pouring.current);
    setNote("");
    void load();
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return setText(mess);
    pulse(area.current);
    coming.current = mess;
    let began = 0;
    const step = (now: number) => {
      began ||= now;
      const part = Math.min(1, (now - began) / 900);
      const upto = mess.indexOf(" ", Math.floor(mess.length * (1 - (1 - part) ** 2)));
      setText(part < 1 && upto > 0 ? mess.slice(0, upto) : mess);
      if (part < 1) pouring.current = requestAnimationFrame(step);
      else coming.current = "";
    };
    pouring.current = requestAnimationFrame(step);
  };

  const go = async () => {
    cancelAnimationFrame(pouring.current);
    // Asked for before it's all in, the example still counts as all there.
    const mess = (coming.current || text).trim();
    coming.current = "";
    const long = mess.length > LIMITS.max;
    if (long || mess.length < LIMITS.min) {
      setNote(long ? copy.long(mess.length) : mess ? copy.short : copy.empty);
      area.current?.focus();
      return;
    }
    const { glyphsInBox } = await import("@/lib/untangle/knot");
    // Read where the letters are before anything moves.
    if (area.current && area.current.value !== mess) area.current.value = mess;
    setText(mess);
    pulse(area.current);
    setJob({ mess, from: glyphsInBox(area.current!), saved: answered(mess) });
  };

  return (
    <form
      className="mess"
      onSubmit={(e) => {
        e.preventDefault();
        void go();
      }}
      onFocus={() => void load()}
    >
      <label htmlFor={id} className="mess-label">
        {copy.label}
      </label>
      <div className="mess-page">
        <textarea
          ref={area}
          id={id}
          className="mess-box"
          value={text}
          spellCheck={false}
          aria-describedby={`${id}-note`}
          onChange={(e) => {
            cancelAnimationFrame(pouring.current);
            coming.current = "";
            setText(e.target.value);
            setNote("");
          }}
          onPaste={(e) => pulse(e.currentTarget)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void go();
            }
          }}
        />
        {/* A cursor, waiting. */}
        {text ? null : <span className="mess-caret" aria-hidden="true" />}
      </div>
      <div className="mess-side">
      <p className="mess-borrow">
        {copy.borrow}{" "}
        {messes.map((m, n) => (
          <span key={m.name} className={n === messes.length - 1 ? "whitespace-nowrap" : ""}>
            {n === 0 ? "" : n === messes.length - 1 ? " or " : ", "}
            <button type="button" className="link cursor-pointer" onClick={() => pour(m.mess)}>
              {m.name}
            </button>
            {n === messes.length - 1 ? "." : ""}
          </span>
        ))}
      </p>
      <div className="mess-end">
        <button type="submit" className={`go cursor-pointer ${text.trim() ? "" : "is-waiting"}`}>
          {copy.go}
        </button>
        <p id={`${id}-note`} className="mess-note" role="status">
          {note || (text && !answered(text.trim()) && !messes.some((m) => m.mess.startsWith(text)) ? copy.privacy : "")}
        </p>
      </div>
      </div>
      {job ? (
        <Untangle
          job={job}
          onClose={() => {
            setJob(null);
            pulse(area.current);
          }}
        />
      ) : null}
    </form>
  );
}
