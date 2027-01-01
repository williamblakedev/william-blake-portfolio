// What this visitor has broken on the home page. The end of the page reads it back to them.
// It stays in their browser, for this tab only.

export type Broken = {
  /** Still out, or mended. */
  line?: "out" | "mended";
  /** Which row of the Clinx reading, by test name. */
  reading?: string;
  /** The level the cord was cut below. */
  cord?: string;
  /** Which pole, counting from 1. */
  pole?: number;
  /** What the misread model made of a smudged number, and how sure it was. */
  misread?: { page: string; text: string; sure: string };
};

const KEY = "broken";
const NONE: Broken = {};
let now: Broken | null = null;
const watchers = new Set<() => void>();

function load(): Broken {
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) ?? "{}");
    return {
      // It's always whole when the page starts.
      ...(saved.line && { line: "mended" as const }),
      ...(typeof saved.reading === "string" && { reading: saved.reading }),
      ...(typeof saved.cord === "string" && { cord: saved.cord }),
      ...(Number.isInteger(saved.pole) && { pole: saved.pole }),
      ...(typeof saved.misread?.text === "string" && { misread: saved.misread }),
    };
  } catch {
    // Storage can be blocked. Then it only lasts until the page is closed.
    return NONE;
  }
}

export const getBroken = () => (now ??= load());
export const getBrokenOnServer = () => NONE;

export function noteBroken(what: Broken) {
  now = { ...getBroken(), ...what };
  try {
    sessionStorage.setItem(KEY, JSON.stringify(now));
  } catch {}
  watchers.forEach((tell) => tell());
}

export function watchBroken(tell: () => void) {
  watchers.add(tell);
  return () => void watchers.delete(tell);
}
