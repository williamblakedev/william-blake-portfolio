// Shapes for threads to take (weave.ts). Everything is in the px of the box they're drawn in, y down.

import { LETTERS } from "./letters";

/** One guide thread. The fibres that follow it are drawn round it by the graphics card. */
export type Thread = {
  /** x0, y0, x1, y1, ... */
  pts: number[];
  /** How bright each point is, 0 to 1. Left out, all of it. 0 is the pen lifted. */
  ink?: number[];
  /** How orange each point is, 0 to 1: where it needs a person. */
  heat?: number[];
  /** How far its fibres spread round it at each point, in px. */
  spread: number | number[];
};

/** Repeatable noise, 0 to 1. */
export const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** A thread being drawn, one move at a time. */
export class Pen {
  pts: number[] = [];
  ink: number[] = [];
  heat: number[] = [];
  spread: number[] = [];
  /** Brightness, colour and spread of what's drawn next. */
  on = 1;
  hot = 0;

  constructor(
    x: number,
    y: number,
    public wide: number,
  ) {
    this.to(x, y);
  }

  get x() {
    return this.pts[this.pts.length - 2];
  }

  get y() {
    return this.pts[this.pts.length - 1];
  }

  to(x: number, y: number) {
    this.pts.push(x, y);
    this.ink.push(this.on);
    this.heat.push(this.hot);
    this.spread.push(this.wide);
    return this;
  }

  line(x: number, y: number) {
    const [x0, y0] = [this.x, this.y];
    const n = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0) / 8));
    for (let i = 1; i <= n; i++) this.to(x0 + ((x - x0) * i) / n, y0 + ((y - y0) * i) / n);
    return this;
  }

  /** `wide` changes smoothly along the curve. */
  curve(ax: number, ay: number, bx: number, by: number, x: number, y: number, wide = this.wide) {
    const [x0, y0, from] = [this.x, this.y, this.wide];
    const n = Math.max(6, Math.ceil((Math.hypot(ax - x0, ay - y0) + Math.hypot(bx - ax, by - ay) + Math.hypot(x - bx, y - by)) / 8));
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const s = 1 - t;
      this.wide = from + (wide - from) * t * t * (3 - 2 * t);
      this.to(s * s * s * x0 + 3 * s * s * t * ax + 3 * s * t * t * bx + t * t * t * x, s * s * s * y0 + 3 * s * s * t * ay + 3 * s * t * t * by + t * t * t * y);
    }
    return this;
  }

  /** Somewhere else, with nothing drawn on the way. */
  lift(x: number, y: number) {
    const on = this.on;
    this.on = 0;
    this.to(this.x, this.y).to(x, y);
    this.on = on;
    return this.to(x, y);
  }

  get thread(): Thread {
    return { pts: this.pts, ink: this.ink, heat: this.heat, spread: this.spread };
  }
}

/** A smooth curve through all of these, as points about `step` apart. */
function through(p: number[], step: number) {
  const n = p.length / 2;
  const at = (i: number) => Math.min(n - 1, Math.max(0, i)) * 2;
  const out = [p[0], p[1]];
  for (let i = 0; i < n - 1; i++) {
    const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    const k = Math.max(1, Math.ceil(Math.hypot(p[c] - p[b], p[c + 1] - p[b + 1]) / step));
    for (let s = 1; s <= k; s++) {
      const t = s / k;
      for (const o of [0, 1]) {
        out.push(0.5 * (2 * p[b + o] + (p[c + o] - p[a + o]) * t + (2 * p[a + o] - 5 * p[b + o] + 4 * p[c + o] - p[d + o]) * t * t + (3 * p[b + o] - p[a + o] - 3 * p[c + o] + p[d + o]) * t * t * t));
      }
    }
  }
  return out;
}

/** How wide these words are at 1 px to the em. */
export const widthOf = (text: string, lean = 0) => [...text].reduce((n, c) => n + LETTERS[c][0] * snug(c, lean), 0) / 500;

/** Digits are from a wider face than the letters, so beside them they close up. */
const snug = (c: string, lean: number) => (lean && /\d/.test(c) ? 0.8 : 1);

/** The strokes of some words, with their left end at x and the bottom of their letters at y. Digits lean to match the letters if `lean` is set. */
export function strokes(text: string, x: number, y: number, em: number, lean = 0): number[][] {
  const k = em / 500;
  const out: number[][] = [];
  for (const c of text) {
    const [w, d] = LETTERS[c];
    const tilt = /[\d%]/.test(c) ? lean : 0;
    const own = w * snug(c, lean);
    x -= ((w - own) / 2) * k;
    for (const s of d.split("|")) {
      const v = s.split(" ").map(Number);
      out.push(through(v.map((n, i) => (i % 2 ? y - n * k : x + (n + v[i + 1] * tilt) * k)), Math.max(2, em / 42)));
    }
    x += ((w + own) / 2) * k;
  }
  return out;
}

/** Writes them, lifting only where the next stroke starts somewhere else. */
export function write(pen: Pen, all: number[][], join: number) {
  for (const s of all) {
    if (Math.hypot(s[0] - pen.x, s[1] - pen.y) > join) pen.lift(s[0], s[1]);
    for (let i = 0; i < s.length; i += 2) pen.to(s[i], s[i + 1]);
  }
  return pen;
}

/** A loose tangle round (cx, cy): `n` tells one thread's wander from another's. Starts where the pen is. */
export function wander(pen: Pen, cx: number, cy: number, rx: number, ry: number, n: number, turns: number) {
  const [a, b, c] = [chance(n + 1), chance(n + 2), chance(n + 3)];
  const at = (t: number): [number, number] => {
    const th = a * 6.28 + t * turns * 6.28;
    const r = 0.42 + 0.34 * Math.sin(th * (0.37 + b * 0.5) + c * 6) + 0.2 * Math.sin(th * 2.3 + b * 9);
    return [cx + Math.cos(th) * rx * r + rx * 0.3 * Math.sin(th * 0.31 + c * 8), cy + Math.sin(th * (0.86 + 0.25 * c)) * ry * r + ry * 0.3 * Math.cos(th * 0.43 + a * 7)];
  };
  const [x, y] = at(0);
  const dx = pen.x - x;
  pen.curve(pen.x, pen.y + Math.abs(dx) * 0.2, x + dx * 0.35, y, x, y);
  const k = Math.ceil(turns * 80);
  for (let i = 1; i <= k; i++) pen.to(...at(i / k));
  return pen;
}

/** The same thread as exactly `n` evenly spaced points, each [x, y, ink, heat, spread]. */
export function even(t: Thread, n: number, out: Float32Array, from: number) {
  const { pts, ink, heat, spread } = t;
  const m = pts.length / 2;
  const at = new Float32Array(m);
  const lifted = (i: number) => !!ink && ink[i] + ink[i - 1] === 0;
  const long = (i: number) => Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  let drawn = 0;
  let lifts = 0;
  for (let i = 1; i < m; i++) {
    if (lifted(i)) lifts++;
    else drawn += long(i);
  }
  // Each lift gets a few points of its own, whatever its length, so there's always one dark at either end of it.
  const pause = (drawn / Math.max(1, n - 1 - lifts * 3)) * 3;
  for (let i = 1; i < m; i++) at[i] = at[i - 1] + (lifted(i) ? pause : long(i));
  const total = at[m - 1] || 1;
  let j = 0;
  for (let i = 0; i < n; i++) {
    const want = (total * i) / (n - 1);
    while (j < m - 2 && at[j + 1] < want) j++;
    let k = Math.min(1, Math.max(0, (want - at[j]) / (at[j + 1] - at[j] || 1)));
    // It waits at one end, then at the other, and is never caught half way.
    if (lifted(j + 1)) k = k < 0.5 ? 0 : 1;
    const mix = (a: number, b: number) => a + (b - a) * k;
    const o = from + i * 5;
    out[o] = mix(pts[j * 2], pts[j * 2 + 2]);
    out[o + 1] = mix(pts[j * 2 + 1], pts[j * 2 + 3]);
    // Off for the whole of a lift, so nothing is seen crossing it.
    out[o + 2] = ink ? Math.min(ink[j], ink[j + 1]) : 1;
    out[o + 3] = heat ? mix(heat[j], heat[j + 1]) : 0;
    out[o + 4] = typeof spread === "number" ? spread : mix(spread[j], spread[j + 1]);
  }
}
