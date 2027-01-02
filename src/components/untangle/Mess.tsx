"use client";

import dynamic from "next/dynamic";
import { useCallback, useId, useRef, useState } from "react";
import { messes } from "@/content/messes";
import { site } from "@/content/site";
import { lettersOf, LIMITS, type Answer } from "@/lib/untangle/answer";
import type { Glyph, Hung } from "@/lib/untangle/knot";
import { Knots } from "./Knots";

const load = () => import("./Untangle");
const Untangle = dynamic(() => load().then((m) => m.Untangle), { ssr: false });

export type Job = { mess: string; from: Glyph[]; /** A ready-made one comes with its answer. */ saved: Answer | null; /** Taken off the page, rather than lifted out of the box. */ hung?: Hung };

/** Light sent down the line beside this, towards what it comes back as. */
function pulse(el: Element | null) {
  const r = el?.getBoundingClientRect();
  if (r) window.dispatchEvent(new CustomEvent("conduction:pulse", { detail: r.top + r.height / 2 }));
}

/** The offer, taken literally: three messes to pull straight, or an empty page for someone's own. */
export function Mess({ part }: { part: "knots" | "box" }) {
  const { mess: copy } = site.conduction;
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const taken = useRef(-1);
  const [text, setText] = useState("");
  const [note, setNote] = useState("");
  const [job, setJob] = useState<Job | null>(null);
  const [gone, setGone] = useState(-1);
  const answered = (mess: string) => messes.find((m) => m.mess === mess)?.answer ?? null;

  const take = useCallback((n: number, hung: Hung | null) => {
    const { mess, answer } = messes[n];
    taken.current = n;
    setJob({ mess, from: lettersOf(mess).map((l) => ({ ...l, x: 0, y: 0, w: 0, size: 1, shown: true })), saved: answer, hung: hung ?? undefined });
  }, []);

  const go = async () => {
    const mess = text.trim();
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
    taken.current = -1;
    setJob({ mess, from: glyphsInBox(area.current!), saved: answered(mess) });
  };

  return (
    <>
      {part === "knots" ? <Knots busy={gone} onTake={take} /> : null}
      {part === "box" ? (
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
          <div className="mess-end">
          <button type="submit" className={`go cursor-pointer ${text.trim() ? "" : "is-waiting"}`}>
            {copy.go}
          </button>
          <p id={`${id}-note`} className="mess-note" role="status">
            {note || (text && !answered(text.trim()) ? copy.privacy : "")}
          </p>
        </div>
        </div>
      </form>
      ) : null}
      {job ? (
        <Untangle
          job={job}
          onShown={() => setGone(taken.current)}
          onClose={() => {
            setJob(null);
            setGone(-1);
            pulse(area.current ?? document.getElementById("mess"));
          }}
        />
      ) : null}
    </>
  );
}
