// What comes back when someone hands over a mess, and the check it has to pass.

import type { Figure } from "./figure";

export const LIMITS = { min: 40, max: 1500 };

export const KINDS = ["do", "when", "know", "ask"] as const;
export type Kind = (typeof KINDS)[number];

export type Item = { kind: Kind; text: string; /** The words it came from: where they start and end in the mess. */ from: number; to: number };
export type Answer = { gist: string; items: Item[]; /** Lines the check threw out. */ dropped: number; /** The thing it's about, drawn. */ figure?: Figure | null };
export type Draft = { gist: string; items: { kind: Kind; text: string; quote: string }[] };

/** Letters as people see them: an accent or a skin tone stays with what it's on. */
export const letters = (s: string) =>
  "Segmenter" in Intl ? [...new Intl.Segmenter(undefined, { granularity: "grapheme" }).segment(s)].map((g) => ({ c: g.segment, i: g.index })) : Array.from(s).reduce<{ c: string; i: number }[]>((all, c) => [...all, { c, i: all.length ? all[all.length - 1].i + all[all.length - 1].c.length : 0 }], []);

/** Only the letters that show. */
export const lettersOf = (s: string) => letters(s).filter((l) => l.c.trim());

/** Quotes may come back with tidier spaces, quote marks, accents or capitals. Nothing else may differ. */
const plain = (c: string) =>
  /^\s/.test(c)
    ? " "
    : c
        .normalize("NFC")
        .replace(/\uFE0F/g, "")
        .replace(/[‘’`]/g, "'")
        .replace(/[“”]/g, '"')
        .replace(/[–—]/g, "-")
        .replace(/…/g, "...")
        .toLowerCase();

/** The text with those differences gone, and where the letter behind each of its characters starts and ends. */
function flat(s: string) {
  let text = "";
  const from: number[] = [];
  const to: number[] = [];
  for (const { c, i } of letters(s)) {
    const p = plain(c);
    if (p === " " && (text === "" || text.endsWith(" "))) continue;
    text += p;
    for (let n = 0; n < p.length; n++) {
      from.push(i);
      to.push(i + c.length);
    }
  }
  return { text, from, to };
}

const WORD = /[\p{L}\p{N}]/u;

/** Where the quote is, as whole words if it can be: "ok" isn't the middle of "broken". */
function find(text: string, want: string) {
  const first = text.indexOf(want);
  for (let at = first; at >= 0; at = text.indexOf(want, at + 1)) {
    const end = at + want.length;
    if (!(WORD.test(text[at - 1] ?? "") && WORD.test(want[0])) && !(WORD.test(text[end] ?? "") && WORD.test(want[want.length - 1]))) return at;
  }
  // Some languages don't put spaces between words.
  return /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}\p{Script=Thai}\p{Script=Lao}\p{Script=Khmer}\p{Script=Myanmar}]/u.test(want) ? first : -1;
}

/** The model has to show where each line came from. This finds those words in the mess, and any line without them is dropped. */
export function check(mess: string, draft: Draft): Answer {
  const { text, from, to } = flat(mess);
  const items: Item[] = [];
  let dropped = 0;
  for (const { kind, text: said, quote } of draft.items) {
    const want = flat(quote).text.trim();
    const at = want.length > 1 ? find(text, want) : -1;
    if (at < 0 || !said.trim()) {
      dropped++;
      continue;
    }
    items.push({ kind, text: said.trim(), from: from[at], to: to[at + want.length - 1] });
  }
  return { gist: draft.gist.trim(), items, dropped };
}
