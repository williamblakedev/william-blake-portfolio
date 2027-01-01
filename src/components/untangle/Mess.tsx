"use client";

import dynamic from "next/dynamic";
import { useId, useRef, useState } from "react";
import { messes } from "@/content/messes";
import { site } from "@/content/site";
import { LIMITS, type Answer } from "@/lib/untangle/answer";
import type { Glyph } from "@/lib/untangle/knot";

const load = () => import("./Untangle");
const Untangle = dynamic(() => load().then((m) => m.Untangle), { ssr: false });

export type Job = { mess: string; from: Glyph[]; /** A ready-made one comes with its answer. */ saved: Answer | null };

/** The offer, taken literally: a box with a mess already in it. */
export function Mess() {
  const { mess: copy } = site.conduction;
  const id = useId();
  const area = useRef<HTMLTextAreaElement>(null);
  const [text, setText] = useState(messes[0].mess);
  const [note, setNote] = useState("");
  const [job, setJob] = useState<Job | null>(null);
  const ready = messes.find((m) => m.mess === text);

  const put = (next: string) => {
    setText(next);
    setNote("");
    if (area.current) area.current.scrollTop = 0;
  };

  const go = async () => {
    const mess = text.trim();
    const long = mess.length > LIMITS.max;
    if (!ready && (long || mess.length < LIMITS.min)) {
      setNote(long ? copy.long(mess.length) : copy.short);
      area.current?.focus();
      return;
    }
    const { glyphsInBox } = await import("@/lib/untangle/knot");
    // Read where the letters are before anything moves.
    if (area.current && area.current.value !== mess) area.current.value = mess;
    setText(mess);
    setJob({ mess, from: glyphsInBox(area.current!), saved: ready?.answer ?? null });
  };

  return (
    <form
      className="mess"
      onSubmit={(e) => {
        e.preventDefault();
        void go();
      }}
      onPointerEnter={() => void load()}
      onFocus={() => void load()}
    >
      <label htmlFor={id} className="mess-label">
        {copy.label}
      </label>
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
        // With an example in it, whatever is pasted takes its place.
        onFocus={(e) => ready && e.target.select()}
        onKeyDown={(e) => {
          if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
            e.preventDefault();
            void go();
          }
        }}
      />
      <div className="mess-picks" role="group" aria-label={copy.picks}>
        {messes.map((m) => (
          <button key={m.name} type="button" className="mess-pick" aria-pressed={ready === m} onClick={() => put(m.mess)}>
            {m.name}
          </button>
        ))}
        <button
          type="button"
          className="mess-pick"
          aria-pressed={!ready}
          onClick={() => {
            if (ready) put("");
            area.current?.focus();
          }}
        >
          {copy.own}
        </button>
      </div>
      <div className="mess-end">
        <button type="submit" className="go cursor-pointer">
          {copy.go}
        </button>
        <p id={`${id}-note`} className="mess-note" role="status">
          {note || (ready ? "" : copy.privacy)}
        </p>
      </div>
      {job ? <Untangle job={job} onClose={() => setJob(null)} /> : null}
    </form>
  );
}
