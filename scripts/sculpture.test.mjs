import assert from "node:assert/strict";
import fs from "node:fs";
import test from "node:test";
import { checkLabel, checkWire, flat, Sculpture, soFar } from "../src/lib/untangle/sculpture.ts";

const group = { part: "body", move: "shake", pivot: [0, 0, 0], axis: "y", strength: 0.5 };
const path = { kind: "path", points: [[0, 0, 0], [10, 0, 0], [10, 10, 5]], smooth: false, closed: true };
const ring = { kind: "ring", centre: [0, 0, 0], radius: 12, axis: "x" };
const reply = JSON.stringify({ thing: "kettle", idea: "It leaks, \"badly\" [so] {far}.", title: "Kettle, leaking again", groups: [{ ...group, wires: [path, ring] }, { ...group, move: "drip", wires: [path] }] });

test("a good wire comes through with how it moves", () => {
  const w = checkWire(group, path);
  assert.equal(w.kind, "path");
  assert.equal(w.on.move, "shake");
  assert.equal(w.on.hot, false);
  assert.equal(checkWire({ ...group, trouble: true }, path).on.hot, true);
  assert.equal(checkWire(group, ring).radius, 12);
});

test("what isn't a wire is left out", () => {
  for (const bad of [null, 3, {}, { kind: "text" }, { ...path, points: [] }, { ...path, points: [[1, 1, 1]] }, { ...path, points: [[1, 1, 1], [1, 1, 1]] }, { ...path, points: [["a", 0, 0], [NaN, 0, 0]] }, { ...ring, radius: 0 }, { ...ring, radius: 1e9 }, { ...ring, centre: [0, 0] }]) assert.equal(checkWire(group, bad), null);
  assert.equal(checkWire(null, path), null);
});

test("nothing reaches outside the space it's made in, and an unknown movement holds still", () => {
  const w = checkWire({ ...group, move: "explode", strength: 99 }, { ...path, points: [[-1e6, 0, 0], [1e6, 0, 0]] });
  assert.deepEqual(w.points, [[-70, 0, 0], [70, 0, 0]]);
  assert.equal(w.on.move, "still");
  assert.equal(w.on.strength, 1);
});

test("a label is short, plain words", () => {
  assert.deepEqual(checkLabel({ thing: " kettle ", title: "Kettle, leaking again" }), { thing: "kettle", title: "Kettle, leaking again" });
  assert.deepEqual(checkLabel({ thing: "やかん", title: "<b>x</b>" }), { thing: "やかん", title: "やかん" });
  assert.ok(checkLabel({ thing: "ماشین\u200cلباسشویی" }));
  for (const bad of [null, {}, { thing: "" }, { thing: "<script>" }, { thing: "a".repeat(41) }]) assert.equal(checkLabel(bad), null);
});

test("read at every point it could have got to, only whole wires come out, in order, and none is taken back", () => {
  const all = soFar(reply).wires;
  assert.equal(all.length, 3);
  let n = 0;
  for (let i = 0; i <= reply.length; i++) {
    const { label, wires } = soFar(reply.slice(0, i));
    assert.ok(wires.length >= n, `lost one at ${i}`);
    n = wires.length;
    assert.deepEqual(wires, all.slice(0, n));
    if (n) assert.equal(label.title, "Kettle, leaking again");
  }
  assert.equal(n, 3);
});

test("rubbish makes nothing", () => {
  for (const bad of ["", "{", "}", "]]]", '{"groups":{}}', '{"groups":[3]}', "null"]) assert.deepEqual(soFar(bad).wires, []);
});

test("flat lines fit the box", () => {
  const lines = flat({ thing: "k", title: "k", wires: soFar(reply).wires });
  assert.equal(lines.length, 3);
  for (const n of lines.join(" ").split(/[ ,]/).map(Number)) assert.ok(Math.abs(n) <= 50.1);
});

test("every saved piece gets made, finishes, and stays in numbers", () => {
  const knot = { px: new Float32Array(400), py: new Float32Array(400), pz: new Float32Array(400), points: 400 };
  for (const { name, answer } of JSON.parse(fs.readFileSync(new URL("../src/content/messes.json", import.meta.url), "utf8"))) {
    const { piece } = answer;
    assert.ok(checkLabel(piece), name);
    for (const w of piece.wires) assert.deepEqual(checkWire({ ...w.on, trouble: w.on.hot }, w), w, name);
    const s = new Sculpture();
    s.add(...piece.wires);
    s.end();
    let t = 0;
    for (; t < 8 && !s.done(t); t += 1 / 60) s.place(t, 1 / 60, knot, 399 * (1 - s.used(t)), { yaw: 0.5, pitch: 0.2, x: 500, y: 400, w: 800, h: 600 });
    assert.ok(s.done(t), `${name} never finished`);
    assert.equal(s.used(t), 1);
    assert.ok(s.points > 200 && s.points < 8000, `${name}: ${s.points} points`);
    for (let i = 0; i < s.points; i++) assert.ok(Number.isFinite(s.px[i] + s.py[i] + s.pz[i] + s.at[i]), name);
  }
});

test("the knot doesn't jump when the last wire turns out to be the last", () => {
  const knot = { px: new Float32Array(400), py: new Float32Array(400), pz: new Float32Array(400), points: 400 };
  for (const many of [3, 8, 16, 30]) {
    const s = new Sculpture();
    let [sent, was, most, t] = [0, 0, 0, 0];
    for (; t < many * 0.6 + 6; t += 1 / 60) {
      if (sent < many && t >= sent * 0.6) {
        s.add(checkWire(group, path));
        if (++sent === many) s.end();
      }
      s.place(t, 1 / 60, knot, 300, { yaw: 0.5, pitch: 0.2, x: 500, y: 400, w: 800, h: 600 });
      most = Math.max(most, Math.abs(s.used(t) - was));
      was = s.used(t);
    }
    assert.ok(most < 0.06, `${many} wires: jumped ${most}`);
    assert.ok(s.done(t) && s.used(t) === 1, `${many} wires: never finished`);
  }
});

test("a part far from what it turns about stays in sight", () => {
  const knot = { px: new Float32Array(400), py: new Float32Array(400), pz: new Float32Array(400), points: 400 };
  const s = new Sculpture();
  s.add(checkWire({ ...group, move: "spin", pivot: [70, 0, 70] }, { ...path, points: [[-70, 0, -70], [-60, 5, -70]] }));
  s.end();
  for (let t = 0; t < 12; t += 1 / 30) {
    s.place(t, 1 / 30, knot, 300, { yaw: 0.5, pitch: 0.2, x: 0, y: 0, w: 800, h: 600 });
    for (let i = 0; i < s.points; i++) assert.ok(Math.abs(s.px[i]) < 5000);
  }
});
