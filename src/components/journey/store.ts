"use client";

// The message a visitor untangled, carried on down the home page.
// Nothing until they take one. Held in memory only: a reload forgets it.

import { useSyncExternalStore } from "react";
import type { Answer, Item } from "@/lib/untangle/answer";
import type { Piece } from "@/lib/untangle/sculpture";

export type Choice = "yes" | "no";

export type Journey = {
  mess: string;
  answer: Answer;
  /** One of the ready-made ones, with its saved answer. */
  saved: boolean;
  piece: Piece | null;
  /** The visitor's answer about the to-do taken from it. */
  choice: Choice | null;
};

let state: Journey | null = null;
const listeners = new Set<() => void>();

function set(next: Journey) {
  state = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};

export const useJourney = () => useSyncExternalStore(subscribe, () => state, () => null);

/** An answer with nothing in it isn't worth carrying. The same message again keeps the choice. */
export function carry(mess: string, answer: Answer, saved: boolean, piece: Piece | null) {
  if (answer.items.length) set({ mess, answer, saved, piece, choice: state?.mess === mess ? state.choice : null });
}

export const choose = (choice: Choice | null) => state && set({ ...state, choice });

/** The to-do the site asks about. With none, the first thing in the list. */
export const askedAbout = (answer: Answer): Item => answer.items.find((i) => i.kind === "do") ?? answer.items[0];

export const quoteOf = (mess: string, i: Item) => mess.slice(i.from, i.to).replace(/\s+/g, " ");
