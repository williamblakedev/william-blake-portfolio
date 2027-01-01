// Someone's own words, on one thread. They lift out of the box, knot up while
// the answer is worked out, and lie down as lines of text when the end is pulled.

import { letters } from "./answer";

export type Glyph = { i: number; c: string; x: number; y: number; w: number; size: number; shown: boolean };

/** Where every letter in an element is on screen. `box` is what it can be seen through. */
export function glyphsIn(el: HTMLElement, box: DOMRect): Glyph[] {
  const out: Glyph[] = [];
  const range = document.createRange();
  const size = parseFloat(getComputedStyle(el).fontSize);
  const walk = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  let base = 0;
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const text = n.nodeValue!;
    for (const { c, i } of letters(text)) {
      if (!c.trim()) continue;
      range.setStart(n, i);
      range.setEnd(n, i + c.length);
      const r = range.getBoundingClientRect();
      out.push({ i: base + i, c, x: r.left + r.width / 2, y: r.top + r.height / 2, w: r.width, size, shown: r.bottom > box.top + 2 && r.top < box.bottom - 2 });
    }
    base += text.length;
  }
  return out;
}

/** The same for a text box, which won't say: a copy of it is laid out in the same place, and read. */
export function glyphsInBox(area: HTMLTextAreaElement): Glyph[] {
  const box = area.getBoundingClientRect();
  const style = getComputedStyle(area);
  const copy = document.createElement("div");
  for (const p of ["font", "letterSpacing", "lineHeight", "padding", "borderWidth", "boxSizing", "wordSpacing", "tabSize"] as const) copy.style[p] = style[p];
  Object.assign(copy.style, { position: "fixed", left: `${box.left}px`, top: `${box.top - area.scrollTop}px`, width: `${area.clientWidth}px`, whiteSpace: "pre-wrap", overflowWrap: "break-word", visibility: "hidden", borderStyle: "solid" });
  copy.textContent = area.value;
  document.body.append(copy);
  const out = glyphsIn(copy, box);
  copy.remove();
  return out;
}

const TURN = Math.PI * 2;
/** The most points the thread is drawn with. */
const MOST = 2400;
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

export type Tones = { light: string; dark: string; thread: string };

export class Knot {
  /** 0 is a knot, 1 is straight. */
  pull = 0;
  private to: number | null = null;
  private raf = 0;
  private born = performance.now();
  private last = this.born;
  private c: CanvasRenderingContext2D;
  private W = 0;
  private H = 0;
  private k = 1;
  private cells = new Map<string, number>();
  private atlas = document.createElement("canvas");
  private cell = 0;
  private offsets: number[] = [];
  private long = 1;
  private span = 0;
  private points = 400;
  /** How much bare thread is wound in with the words, for each length of them. A long mess is knot enough. */
  private bare = 2.4;
  private size = 15;
  private lie: Glyph[] | null = null;
  private px = new Float32Array(MOST);
  private py = new Float32Array(MOST);
  private pz = new Float32Array(MOST);
  private at = new Float32Array(MOST);
  private lean = { x: 0, to: 0 };
  /** The loose end, in px. Follows a hand that has hold of it. */
  end = { x: 0, y: 0 };
  held = false;

  constructor(
    private canvas: HTMLCanvasElement,
    private from: Glyph[],
    private font: string,
    private tones: Tones,
    private on: { frame(pull: number, end: { x: number; y: number }): void; straight(): void },
  ) {
    this.c = canvas.getContext("2d")!;
    this.measure();
    window.addEventListener("resize", this.measure);
    window.addEventListener("pointermove", this.move, { passive: true });
    this.raf = requestAnimationFrame(this.frame);
  }

  private move = (e: PointerEvent) => {
    if (e.pointerType === "mouse") this.lean.to = e.clientX / this.W - 0.5;
  };

  private measure = () => {
    const { canvas } = this;
    this.W = canvas.clientWidth;
    this.H = canvas.clientHeight;
    this.k = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(this.W * this.k);
    canvas.height = Math.round(this.H * this.k);
    this.size = this.W < 900 ? 15 : 20;
    this.end = this.rest();
    // Every letter once, light and dark: turning a picture costs far less than setting type at an angle.
    const all = [...new Set(this.from.map((g) => g.c))];
    this.cell = Math.ceil(this.size * 2 * this.k);
    this.atlas.width = this.cell * all.length || 1;
    this.atlas.height = this.cell * 2;
    const a = this.atlas.getContext("2d")!;
    a.font = `${this.size * this.k}px ${this.font}`;
    a.textAlign = "center";
    a.textBaseline = "middle";
    const wide = new Map<string, number>();
    all.forEach((l, i) => {
      this.cells.set(l, i);
      wide.set(l, a.measureText(l).width / this.k);
      a.fillStyle = this.tones.light;
      a.fillText(l, (i + 0.5) * this.cell, this.cell / 2);
      a.fillStyle = this.tones.dark;
      a.fillText(l, (i + 0.5) * this.cell, this.cell * 1.5);
    });
    let x = 0;
    this.offsets = this.from.map((g, n) => {
      const w = wide.get(g.c)!;
      if (n && g.i > this.from[n - 1].i + this.from[n - 1].c.length) x += this.size * 0.3;
      const mid = x + w / 2;
      x += w;
      return mid;
    });
    this.long = Math.max(1, x);
    // As many turns as it takes to hold all of it.
    this.bare = 0.4 + 2 * Math.min(1, 2600 / this.long);
    this.points = 400;
    this.span = 1;
    this.curve(0, this.reach(), 0);
    this.span = Math.max(0.35, (this.long * (1 + this.bare)) / this.at[this.points - 1]);
    this.points = Math.round(Math.min(MOST, Math.max(300, this.span * 90)));
  };

  private reach() {
    const room = Math.min(this.W * 0.42, this.H * 0.31);
    return room * Math.min(1, Math.max(0.6, Math.sqrt(this.long / 2200)));
  }

  private rest() {
    return { x: this.W / 2, y: this.H * 0.84 };
  }

  /** The lines the words will lie down in. */
  land(lines: Glyph[]) {
    this.lie = lines;
  }

  /** Let go. It carries on straight, or goes back in the knot. */
  settle(straight: boolean) {
    this.held = false;
    this.to = straight ? 1 : 0;
  }

  /** The path of the thread this frame, as points. */
  private curve(t: number, r: number, turn: number) {
    const { px, py, pz, at, span, points } = this;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const cx = this.W / 2;
    const cy = this.H * 0.43;
    for (let i = 0; i < points; i++) {
      const a = (i / (points - 1)) * span * TURN;
      // Wound like a ball of string: loop after loop, each tipped over a little from the last, and none quite round.
      const wide = 0.8 + 0.26 * Math.sin(a * 0.63 + 1.1) + 0.12 * Math.sin(a * 2.3 + 0.7 + t * 0.2);
      const u = Math.cos(a) * wide;
      const v = Math.sin(a) * wide;
      const tip = 0.95 * Math.sin(a * 0.31 + 0.5 + t * 0.05);
      const roll = a * 0.42 + 0.3;
      const v1 = v * Math.cos(tip);
      const z = v * Math.sin(tip);
      const x = u * Math.cos(roll) - v1 * Math.sin(roll) + 0.16 * Math.sin(a * 0.47 + 2);
      const y = u * Math.sin(roll) + v1 * Math.cos(roll) + 0.14 * Math.sin(a * 0.71 + 0.4);
      const rx = x * cos + z * sin;
      const rz = Math.max(-1, Math.min(1, z * cos - x * sin));
      const near = 1 + rz * 0.16;
      px[i] = cx + rx * r * near;
      py[i] = cy + y * r * near;
      pz[i] = rz;
      at[i] = i ? at[i - 1] + Math.sqrt((px[i] - px[i - 1]) ** 2 + (py[i] - py[i - 1]) ** 2) : 0;
    }
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.05, (now - this.last) / 1000);
    this.last = now;
    const t = (now - this.born) / 1000;
    if (this.to !== null && !this.held) {
      // A little faster as it gives.
      this.pull = this.to ? Math.min(1, this.pull + dt * (0.32 + 0.5 * this.pull)) : Math.max(0, this.pull - dt * 1.6);
      if (this.pull === 0) this.to = null;
    }
    if (!this.held) {
      const home = this.rest();
      const back = 1 - Math.exp(-dt * 7);
      this.end.x += (home.x - this.end.x) * back;
      this.end.y += (home.y - this.end.y) * back;
    }
    this.lean.x += (this.lean.to - this.lean.x) * (1 - Math.exp(-dt * 3));
    const { c, k, W, H, pull, points } = this;
    this.curve(t, this.reach() * (1 - 0.25 * pull), 0.45 * Math.sin(t * 0.35) + this.lean.x * 0.9 + pull * 0.8);
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);

    // The page opens out from the middle as the thread comes straight.
    const open = smooth(clamp01((pull - 0.3) / 0.6)) * (W / 2);
    const total = this.at[points - 1] / (1 + this.bare);
    const n = this.from.length;
    const lie = this.lie;
    let s = 1;
    let bx = 0;
    let by = 0;
    let first: { x: number; y: number } | null = null;
    const thread = new Path2D();
    const laid: number[] = [];
    for (let g = 0; g < n; g++) {
      const from = this.from[g];
      const want = (this.offsets[g] / this.long) * total;
      while (s < points - 1 && this.at[s] < want) s++;
      const f = clamp01((want - this.at[s - 1]) / (this.at[s] - this.at[s - 1] || 1));
      let x = mix(this.px[s - 1], this.px[s], f);
      let y = mix(this.py[s - 1], this.py[s], f);
      let turn = Math.atan2(this.py[s] - this.py[s - 1], this.px[s] - this.px[s - 1]);
      let size = 1 + this.pz[s] * 0.14;
      let light = 0.34 + 0.66 * smooth(clamp01((this.pz[s] + 0.8) / 1.3));
      // Letters can't follow a bend tighter than they are, so they thin out there.
      const e = Math.min(points - 1, s + 2);
      const d = Math.max(0, s - 3);
      const bend = Math.abs(Math.atan2(this.py[e] - this.py[s], this.px[e] - this.px[s]) - Math.atan2(this.py[s - 1] - this.py[d], this.px[s - 1] - this.px[d]));
      if (s > 3) light *= 1 - 0.85 * smooth(clamp01((Math.min(bend, TURN - bend) - 0.35) / 0.6));
      const part = g / n;
      // Out of the box, first words first.
      const up = smooth(clamp01((t - 0.1 - part * 0.6) / 1.15));
      if (up < 1) {
        x = mix(from.x, x, up);
        y = mix(from.y, y, up) - Math.sin(up * Math.PI) * 26;
        turn *= up;
        size = mix(from.size / this.size, size, up);
        light = mix(from.shown ? 0.9 : 0, light, up);
      }
      // And straight, first words first again: that's the end being pulled.
      const o = lie ? smooth(clamp01(pull * 1.75 - part * 0.75)) : 0;
      const goal = o > 0 ? lie![g] : undefined;
      if (goal) {
        x = mix(x, goal.x, o);
        y = mix(y, goal.y, o);
        turn *= 1 - o;
        size = mix(size, goal.size / this.size, o);
        light = mix(light, goal.shown ? 1 : 0, o);
      }
      first ??= { x, y };
      const under = this.size * 0.62 * size;
      const ux = x - Math.sin(turn) * under;
      const uy = y + Math.cos(turn) * under;
      if (up > 0.6) {
        if (g && Math.abs(ux - bx) + Math.abs(uy - by) < 70) thread.lineTo(ux, uy);
        else thread.moveTo(ux, uy);
      }
      bx = ux;
      by = uy;
      laid.push(x, y, turn, size, light);
    }

    c.setTransform(k, 0, 0, k, 0, 0);
    c.strokeStyle = this.tones.thread;
    c.lineWidth = 1;
    c.globalAlpha = 0.5 * clamp01((t - 0.8) / 0.8) * (1 - smooth(clamp01((pull - 0.72) / 0.28)));
    c.stroke(thread);
    // The rest of the thread, with nothing on it. It runs out as the words come straight.
    const gone = clamp01((t - 0.7) / 1.4);
    const upto = Math.floor(s + (points - 1 - s) * smooth(gone) * (1 - smooth(clamp01(pull * 1.6))));
    if (upto > s + 1) {
      c.globalAlpha = 0.34;
      c.beginPath();
      c.moveTo(this.px[s], this.py[s]);
      for (let i = s + 1; i <= upto; i++) c.lineTo(this.px[i], this.py[i]);
      c.stroke();
    }
    if (first && lie) {
      // The loose end, slack until someone takes it.
      const slack = (1 - pull) * 60;
      c.lineWidth = 1.5;
      c.globalAlpha = clamp01((t - 1) / 0.6) * (1 - smooth(clamp01((pull - 0.5) / 0.3)));
      c.beginPath();
      c.moveTo(first.x, first.y);
      c.bezierCurveTo(first.x - slack, mix(first.y, this.end.y, 0.4), this.end.x + slack, mix(first.y, this.end.y, 0.7), this.end.x, this.end.y);
      c.stroke();
    }
    const { cell } = this;
    for (let g = 0, i = 0; g < n; g++, i += 5) {
      const x = laid[i];
      const y = laid[i + 1];
      if (laid[i + 4] < 0.01 || y < -40 || y > H + 40) continue;
      const cos = Math.cos(laid[i + 2]) * laid[i + 3];
      const sin = Math.sin(laid[i + 2]) * laid[i + 3];
      c.globalAlpha = laid[i + 4];
      c.setTransform(cos, sin, -sin, cos, x * k, y * k);
      c.drawImage(this.atlas, this.cells.get(this.from[g].c)! * cell, Math.abs(x - W / 2) < open ? cell : 0, cell, cell, -cell / 2, -cell / 2, cell, cell);
    }
    this.on.frame(open / (W / 2), this.end);
    if (pull >= 1) {
      cancelAnimationFrame(this.raf);
      this.on.straight();
    }
  };

  dispose() {
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.measure);
    window.removeEventListener("pointermove", this.move);
  }
}
