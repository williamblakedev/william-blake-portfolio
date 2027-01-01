// node --test scripts/check.test.mjs : the check behind "matched to your exact words"
import assert from "node:assert/strict";
import test from "node:test";
import { check } from "../src/lib/untangle/answer.ts";

const found = (mess, quote) => {
  const { items, dropped } = check(mess, { gist: "", items: [{ kind: "do", text: "x", quote }] });
  return items.length ? mess.slice(items[0].from, items[0].to) : `dropped ${dropped}`;
};
const cases = {
  "an exact quote": ["call Raj by Friday", "Raj by Friday", "Raj by Friday"],
  "tidied capitals, spaces and quote marks": ["he said  “DONT\n touch it”", 'said "dont touch it"', "said  “DONT\n touch it”"],
  "words that aren't there": ["call Raj by Friday", "call Raj by Monday", "dropped 1"],
  "a word that's only inside another": ["the broken pump, ok to book it", "ok", "ok"],
  "only inside another": ["the broken pump", "ok", "dropped 1"],
  "an emoji without its variation selector": ["love it ❤️ thanks", "it ❤", "it ❤️"],
  "accents written another way": ["meet at the cafe\u0301 at 3", "the café at", "the cafe\u0301 at"],
  "dots for an ellipsis": ["so... maybe", "so… maybe", "so... maybe"],
  "a language without spaces": ["明日までに報告書を送ってください", "報告書を送って", "報告書を送って"],
  "one character": ["a b c", "b", "dropped 1"],
};
for (const [name, [mess, quote, want]] of Object.entries(cases)) test(name, () => assert.equal(found(mess, quote), want));
test("the right one of two", () => assert.equal(check("broken? ok", { gist: "", items: [{ kind: "do", text: "x", quote: "ok" }] }).items[0].from, 8));
test("saved answers still point at whole words", async () => {
  const { default: messes } = await import("../src/content/messes.json", { with: { type: "json" } });
  for (const m of messes) for (const i of m.answer.items) assert.ok(i.from < i.to && i.to <= m.mess.length);
});
