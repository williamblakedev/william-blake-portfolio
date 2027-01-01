// node --test scripts/figure.test.mjs : what's let through of a drawing, and which way round it goes
import assert from "node:assert/strict";
import test from "node:test";
import { checkFigure, outline, read } from "../src/lib/untangle/figure.ts";

const box = "M 10 10 L 90 10 L 90 90 L 10 90 Z";
test("reads lines and curves", () => {
  assert.equal(read(box).length, 5);
  assert.deepEqual(read("M0 0Q50 100 100 0").at(-1), { x: 100, y: 0 });
  assert.deepEqual(read("M0,0 C0,50 100,50 100,0 L 50 50").at(-1), { x: 50, y: 50 });
  assert.equal(read("M0 0 10 10 20 0").length, 3);
  assert.deepEqual(read("M.5-3L9 9")[0], { x: 0.5, y: -3 });
});
for (const [name, d] of Object.entries({
  "a relative path": "m 0 0 l 10 10",
  "an arc": "M0 0 A 5 5 0 0 1 10 10",
  markup: 'M0 0 L9 9"/><script>',
  "a url": "url(#a)",
  "half a curve": "M0 0 C 1 2 3",
  "two pen strokes in one": "M0 0 L9 9 M3 3 L4 4",
  "points far outside": "M0 0 L 900 9",
  "a dot": "M5 5 L5 5",
  nothing: "",
  "no first point": "M L 3 3",
  "more after it closes": "M0 0 L9 9 Z L 3 3",
  "too many points": `M0 0${" L 1 2 L 9 9".repeat(80)}`,
}))
  test(`turns away ${name}`, () => assert.equal(read(d), null));
test("a figure keeps its good strokes", () => assert.deepEqual(checkFigure({ thing: " a  pump ", strokes: [box, "nope"] }), { thing: "a pump", strokes: [box] }));
test("two lines in one stroke are two strokes", () => assert.deepEqual(checkFigure({ thing: "pump", strokes: [`${box} M 20 20 L 40 40`] }).strokes, [box, "M 20 20 L 40 40"]));
test("no figure from nothing, a speck, or a name that isn't one", () => {
  assert.equal(checkFigure({ thing: "pump", strokes: [] }), null);
  assert.equal(checkFigure({ thing: "pump", strokes: ["M 1 1 L 9 9"] }), null);
  assert.equal(checkFigure({ thing: "<b>pump</b>", strokes: [box] }), null);
  assert.equal(checkFigure(null), null);
  assert.equal(checkFigure({ thing: "scribble", strokes: [`M 0 0${" L 100 50 L 0 50".repeat(40)}`] }), null);
});
test("closed shapes run clockwise and open ones left to right, whichever way they came", () => {
  for (const d of [box, "M 10 10 L 10 90 L 90 90 L 90 10 Z"]) {
    const [l] = outline({ thing: "x", strokes: [d] }).lines;
    assert.ok(l.reduce((s, p, i) => s + (i ? l[i - 1].x * p.y - p.x * l[i - 1].y : 0), 0) > 0);
  }
  const [l] = outline({ thing: "x", strokes: ["M 90 0 L 0 30"] }).lines;
  assert.ok(l[0].x < l[1].x);
});
test("the saved ones all have a drawing that reads", async () => {
  const { default: messes } = await import("../src/content/messes.json", { with: { type: "json" } });
  for (const m of messes) assert.deepEqual(checkFigure(m.answer.figure), m.answer.figure, m.name);
});
