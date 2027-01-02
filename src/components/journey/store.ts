"use client";

// The one message the home page carries from the first screen to the last.
// Held in memory only: it survives moving between pages, and a reload forgets it.

import { useSyncExternalStore } from "react";
import { messes } from "@/content/messes";
import type { Answer, Item } from "@/lib/untangle/answer";
import type { Line } from "@/lib/untangle/ask";
import type { Label, Piece, Wire } from "@/lib/untangle/sculpture";

export type Choice = "yes" | "no";

export type Journey = {
  mess: string;
  answer: Answer;
  /** One of the ready-made ones, with its saved answer. */
  saved: boolean;
  piece: Piece | null;
  status: "ready" | "reading" | "failed";
  why: string;
  /** The visitor's answer about their own to-do. */
  choice: Choice | null;
};

const from = (n: number): Journey => ({ mess: messes[n].mess, answer: messes[n].answer, saved: true, piece: messes[n].answer.piece ?? null, status: "ready", why: "", choice: null });

const first = from(0);
let state = first;
const listeners = new Set<() => void>();
let asking: AbortController | null = null;

function set(next: Partial<Journey>) {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useJourney = () => useSyncExternalStore(subscribe, () => state, () => first);

export const choose = (choice: Choice | null) => set({ choice });

export function pick(n: number) {
  asking?.abort();
  set(from(n));
}

/** The to-do the site asks about. With none, the first thing in the list. */
export function askedAbout(answer: Answer): Item | null {
  return answer.items.find((i) => i.kind === "do") ?? answer.items[0] ?? null;
}

export const quoteOf = (mess: string, i: Item) => mess.slice(i.from, i.to).replace(/\s+/g, " ");

async function* linesOf(body: ReadableStream<Uint8Array>) {
  const reader = body.getReader();
  const text = new TextDecoder();
  let rest = "";
  for (;;) {
    const { done, value } = await reader.read();
    rest += done ? text.decode() : text.decode(value, { stream: true });
    const lines = rest.split("\n");
    rest = done ? "" : lines.pop()!;
    for (const l of lines) if (l.trim()) yield JSON.parse(l) as Line;
    if (done) return;
  }
}

/** Someone's own words. True once there's an answer to carry down the page. */
export async function send(mess: string): Promise<boolean> {
  const known = messes.findIndex((m) => m.mess.trim() === mess);
  if (known >= 0) {
    pick(known);
    return true;
  }
  asking?.abort();
  const stop = (asking = new AbortController());
  set({ status: "reading", why: "" });
  const fail = (why: string) => {
    if (!stop.signal.aborted) set({ status: "failed", why });
    return false;
  };
  try {
    const r = await fetch("/api/untangle", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ mess }), signal: stop.signal });
    if (!r.ok || !r.body) return fail((await r.json().catch(() => null))?.why ?? "failed");
    return await new Promise<boolean>((answered) => {
      let got = false;
      let label: Label | null = null;
      const wires: Wire[] = [];
      void (async () => {
        try {
          for await (const line of linesOf(r.body!)) {
            if (stop.signal.aborted) break;
            if ("answer" in line) {
              got = true;
              set({ mess, answer: line.answer, saved: false, piece: null, status: "ready", choice: null });
              answered(true);
            } else if ("label" in line) label = line.label;
            else if ("wire" in line) {
              wires.push(line.wire);
              if (got && label) set({ piece: { ...label, wires: [...wires] } });
            } else if (!line.end) set({ piece: null });
          }
        } catch {
          // Cut off. With an answer in hand, only the wire piece is lost.
        }
        if (!got) answered(fail("failed"));
      })();
    });
  } catch {
    return fail("failed");
  }
}
