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
/** Math.hypot is many times slower, and this runs a few thousand times a frame. */
const length = (x: number, y: number) => Math.sqrt(x * x + y * y);

/** Where each line of letters starts, then where the last one ends. */
function rowsOf(glyphs: readonly Glyph[]) {
  const rows = [0];
  for (let i = 1; i < glyphs.length; i++) if (Math.abs(glyphs[i].y - glyphs[i - 1].y) > glyphs[i].size * 0.7) rows.push(i);
  return [...rows, glyphs.length];
}

export type Tones = { light: string; dark: string; thread: string };

/** Where the pointer is, and how much the thread minds it. */
export type Near = { x: number; y: number; on: number };

/** Words wound up like a ball of string: how much thread it takes, and where each letter sits on it. */
export class Ball {
  readonly n: number;
  /** Each letter this frame: where, which way up, how big, how bright. */
  gx: Float32Array;
  gy: Float32Array;
  ga: Float32Array;
  gs: Float32Array;
  gl: Float32Array;
  px = new Float32Array(MOST);
  py = new Float32Array(MOST);
  pz = new Float32Array(MOST);
  at = new Float32Array(MOST);
  points = 400;
  size = 15;
  /** The radius it's wound to at full size. */
  reach = 1;
  /** The last point with a letter on it. */
  end = 1;
  private cells = new Map<string, number>();
  private atlas = document.createElement("canvas");
  private cell = 0;
  private offsets: number[] = [];
  private long = 1;
  private span = 0;
  /** How much bare thread is wound in with the words, for each length of them. A long mess is knot enough. */
  private bare = 2.4;

  constructor(
    private text: readonly { i: number; c: string }[],
    private font: string,
    private tones: Tones,
    /** Where in the winding it starts, so no two look alike. */
    private seed = 0,
  ) {
    this.n = text.length;
    [this.gx, this.gy, this.ga, this.gs, this.gl] = Array.from({ length: 5 }, () => new Float32Array(this.n));
  }

  /** Wind it for a window this size, with letters drawn at `scale` of full size. */
  measure(W: number, H: number, k: number, scale = 1) {
    // A short mess is set larger, so it still makes a proper knot.
    const room = Math.min(W * 0.42, H * 0.31);
    this.size = (W < 900 ? 15 : 20 * Math.max(1, room / 279)) * Math.min(1.5, Math.max(1, Math.sqrt(900 / this.n)));
    // Every letter once, light and dark: turning a picture costs far less than setting type at an angle.
    const all = [...new Set(this.text.map((g) => g.c))];
    const fine = this.size * k * scale;
    this.cell = Math.ceil(fine * 2);
    this.atlas.width = this.cell * all.length || 1;
    this.atlas.height = this.cell * 2;
    const a = this.atlas.getContext("2d")!;
    a.font = `${fine}px ${this.font}`;
    a.textAlign = "center";
    a.textBaseline = "middle";
    const wide = new Map<string, number>();
    all.forEach((l, i) => {
      this.cells.set(l, i);
      wide.set(l, a.measureText(l).width / (k * scale));
      a.fillStyle = this.tones.light;
      a.fillText(l, (i + 0.5) * this.cell, this.cell / 2);
      a.fillStyle = this.tones.dark;
      a.fillText(l, (i + 0.5) * this.cell, this.cell * 1.5);
    });
    let x = 0;
    this.offsets = this.text.map((g, n) => {
      const w = wide.get(g.c)!;
      if (n && g.i > this.text[n - 1].i + this.text[n - 1].c.length) x += this.size * 0.3;
      const mid = x + w / 2;
      x += w;
      return mid;
    });
    this.long = Math.max(1, x);
    this.reach = room * Math.min(1, Math.max(0.6, Math.sqrt(this.long / 2200)));
    // As many turns as it takes to hold all of it.
    this.bare = 0.4 + 0.8 * Math.min(1, 2600 / this.long);
    this.points = 400;
    this.span = 1;
    this.curve(0, this.reach, 0, 0, 0, 0);
    this.span = Math.max(0.35, (this.long * (1 + this.bare)) / this.at[this.points - 1]);
    this.points = Math.round(Math.min(MOST, Math.max(300, this.span * 90)));
  }

  /** The path of the thread this frame, as points. */
  curve(t: number, r: number, turn: number, tilt: number, cx: number, cy: number) {
    const { px, py, pz, at, span, points, seed } = this;
    const cos = Math.cos(turn);
    const sin = Math.sin(turn);
    const ct = Math.cos(tilt);
    const st = Math.sin(tilt);
    for (let i = 0; i < points; i++) {
      const a = (i / (points - 1)) * span * TURN + seed;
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
      const ry = y * ct - rz * st;
      const rd = Math.max(-1.2, Math.min(1.2, rz * ct + y * st));
      const near = 1 + rd * 0.16;
      px[i] = cx + rx * r * near;
      py[i] = cy + ry * r * near;
      pz[i] = rd;
      at[i] = i ? at[i - 1] + Math.sqrt((px[i] - px[i - 1]) ** 2 + (py[i] - py[i - 1]) ** 2) : 0;
    }
  }

  /** Put the letters on it. `scale` is how big they are next to full size. */
  place(near: Near, scale: number) {
    const { n, points, gx, gy, ga, gs, gl } = this;
    const total = this.at[points - 1] / (1 + this.bare);
    let s = 1;
    const wide = 65 + 65 * scale;
    for (let g = 0; g < n; g++) {
      const want = (this.offsets[g] / this.long) * total;
      while (s < points - 1 && this.at[s] < want) s++;
      const f = clamp01((want - this.at[s - 1]) / (this.at[s] - this.at[s - 1] || 1));
      let x = mix(this.px[s - 1], this.px[s], f);
      let y = mix(this.py[s - 1], this.py[s], f);
      // The thread parts round the pointer.
      if (near.on > 0.01) {
        const dx = x - near.x;
        const dy = y - near.y;
        const d = length(dx, dy);
        if (d < wide) {
          const push = (26 * near.on * smooth(1 - d / wide)) / (d + 12);
          x += dx * push;
          y += dy * push;
        }
      }
      gx[g] = x;
      gy[g] = y;
      ga[g] = Math.atan2(this.py[s] - this.py[s - 1], this.px[s] - this.px[s - 1]);
      gs[g] = (1 + this.pz[s] * 0.14) * scale;
      let light = 0.34 + 0.66 * smooth(clamp01((this.pz[s] + 0.8) / 1.3));
      // Letters can't follow a bend tighter than they are, so they thin out there.
      if (s > 3) {
        const e = Math.min(points - 1, s + 2);
        const d = s - 3;
        const turn = Math.abs(Math.atan2(this.py[e] - this.py[s], this.px[e] - this.px[s]) - Math.atan2(this.py[s - 1] - this.py[d], this.px[s - 1] - this.px[d]));
        light *= 1 - 0.85 * smooth(clamp01((Math.min(turn, TURN - turn) - 0.35) / 0.6));
      }
      gl[g] = light;
    }
    this.end = s;
  }

  /** One letter, where it is now. */
  stamp(c: CanvasRenderingContext2D, g: number, k: number, dark: boolean, scale = 1) {
    const { cell } = this;
    const z = this.gs[g] / scale;
    const cos = Math.cos(this.ga[g]) * z;
    const sin = Math.sin(this.ga[g]) * z;
    c.setTransform(cos, sin, -sin, cos, this.gx[g] * k, this.gy[g] * k);
    c.drawImage(this.atlas, this.cells.get(this.text[g].c)! * cell, dark ? cell : 0, cell, cell, -cell / 2, -cell / 2, cell, cell);
  }

  /** The thread under the letters. */
  line() {
    const { gx, gy, ga, gs, n } = this;
    const thread = new Path2D();
    let bx = 0;
    let by = 0;
    for (let g = 0; g < n; g++) {
      const under = this.size * 0.62 * gs[g];
      const x = gx[g] - Math.sin(ga[g]) * under;
      const y = gy[g] + Math.cos(ga[g]) * under;
      if (!g) thread.moveTo(x, y);
      else if (Math.abs(x - bx) + Math.abs(y - by) < 60) thread.lineTo(x, y);
      // From the end of one line round to the start of the next.
      else thread.bezierCurveTo(bx + 50 * Math.cos(ga[g - 1]), by + 50 * Math.sin(ga[g - 1]), x - 50 * Math.cos(ga[g]), y - 50 * Math.sin(ga[g]), x, y);
      bx = x;
      by = y;
    }
    return thread;
  }
}

/** A knot already on the page, for the big one to grow out of. */
export type Hung = { x: number; y: number; r: number; t: number; turn: number; tilt: number; seed: number; /** Still held, by this pointer. */ hand?: { x: number; y: number; id: number; /** It let go before the big one was there to take over. */ gone?: boolean } };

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
  private ball: Ball;
  /** Where the loose end hangs, if it was taken from somewhere else. */
  private home: { x: number; y: number } | null = null;
  private lie: Glyph[] | null = null;
  private bend: Float32Array;
  private rows: number[];
  private lieRows: number[] = [];
  /** How fast it's being pulled. Letting go keeps the speed it had. */
  private speed = 0;
  private hand: { x: number; y: number } | null = null;
  private want = 0;
  /** How far the whole knot has given towards whoever is pulling. Eased, since where the end hangs from can change. */
  private lean = { x: 0, y: 0 };
  /** Turned by a drag, it keeps going for a bit. */
  private spin = { x: 0, y: 0, vx: 0, vy: 0, on: null as null | { x: number; y: number } };
  private near = { x: 0, y: 0, tx: 0, ty: 0, on: 0, to: 0 };
  /** The loose end, in px. Follows a hand that has hold of it. */
  end = { x: 0, y: 0 };

  constructor(
    private canvas: HTMLCanvasElement,
    private from: Glyph[],
    font: string,
    private tones: Tones,
    private on: { frame(open: number, sheet: string, end: { x: number; y: number }): void; straight(): void },
    private hung?: Hung,
  ) {
    this.c = canvas.getContext("2d")!;
    this.ball = new Ball(from, font, tones, hung?.seed);
    this.bend = new Float32Array(from.length);
    if (hung?.hand) this.home = { x: hung.hand.x, y: hung.hand.y };
    this.rows = rowsOf(from);
    this.measure();
    window.addEventListener("resize", this.measure);
    window.addEventListener("pointermove", this.move, { passive: true });
    window.addEventListener("pointerup", this.drop);
    window.addEventListener("pointercancel", this.drop);
    document.documentElement.addEventListener("pointerleave", this.leave);
    canvas.addEventListener("pointerdown", this.take);
    this.raf = requestAnimationFrame(this.frame);
  }

  private take = (e: PointerEvent) => {
    if (e.button) return;
    this.spin.on = { x: e.clientX, y: e.clientY };
    Object.assign(this.near, { tx: e.clientX, ty: e.clientY });
  };

  private move = (e: PointerEvent) => {
    const { near, spin } = this;
    if (!near.to) Object.assign(near, { x: e.clientX, y: e.clientY });
    Object.assign(near, { tx: e.clientX, ty: e.clientY, to: e.pointerType === "mouse" && !this.hand ? 1 : 0 });
    if (!spin.on) return;
    spin.vx = 0.55 * spin.vx + 0.45 * (e.clientX - spin.on.x) * 0.42;
    spin.vy = 0.55 * spin.vy + 0.45 * (e.clientY - spin.on.y) * 0.42;
    spin.on = { x: e.clientX, y: e.clientY };
  };

  private drop = () => {
    this.spin.on = null;
  };

  private leave = () => {
    this.near.to = 0;
  };

  private measure = () => {
    const { canvas } = this;
    this.W = canvas.clientWidth;
    this.H = canvas.clientHeight;
    // Redrawn whole every frame, so a big sharp screen gets it a little softer, not slower. The words it ends as are real text.
    this.k = Math.min(2, window.devicePixelRatio || 1, Math.max(1, Math.sqrt(4.2e6 / (this.W * this.H || 1))));
    canvas.width = Math.round(this.W * this.k);
    canvas.height = Math.round(this.H * this.k);
    this.end = this.rest();
    this.ball.measure(this.W, this.H, this.k);
  };

  private rest() {
    return this.home ? { ...this.home } : { x: this.W / 2, y: this.H * 0.84 };
  }

  /** The lines the words will lie down in. */
  land(lines: Glyph[]) {
    this.lie = lines;
    this.lieRows = rowsOf(lines);
  }

  get held() {
    return this.hand !== null;
  }

  /** Someone is turning the knot over. */
  get turning() {
    return this.spin.on !== null;
  }

  /** How far it's been pulled, or is about to be: in a quick flick the thread is still catching up with the hand. */
  get asked() {
    return Math.max(this.pull, this.hand ? this.want : 0);
  }

  /** A hand has the loose end, this far from where it hung. The further it goes, the more it takes. */
  draw(x: number, y: number) {
    this.hand = { x, y };
    this.to = null;
    const home = this.rest();
    const far = Math.sqrt((x - home.x) ** 2 + (y - home.y) ** 2) / (Math.min(this.W, this.H) * 0.5);
    this.want = 0.9 * (1 - Math.exp(-1.25 * far));
  }

  /** Let go. It carries on straight, or goes back in the knot. */
  settle(straight: boolean) {
    this.hand = null;
    if (!straight) this.home = null;
    this.to = straight ? 1 : 0;
  }

  /** How far the sheet has opened each side of the middle, at this height. It gives first, and most, level with the hand. */
  private half(y: number, open: number) {
    const from = (y - this.end.y) / (this.H * 0.42);
    return (this.W / 2) * Math.min(1, open * (open + 1.5 * (1 - open) * Math.exp(-from * from)));
  }

  /**
   * Lay rows of letters out towards where they belong. A row isn't slid there letter by letter: it unbends,
   * keeping its length, the way thread does, so letters never run into each other.
   */
  private unbend(goal: readonly Glyph[], rows: readonly number[], along: (row: number) => number) {
    const { bend } = this;
    const { gx, gy, ga, gs, gl, size } = this.ball;
    for (let r = 0; r < rows.length - 1; r++) {
      const o = along(r);
      if (o <= 0) continue;
      const a = rows[r];
      const b = rows[r + 1];
      const mid = (a + b) >> 1;
      const keep = 1 - o;
      // Which way the thread runs between each letter and the next, without jumps from one full turn to another.
      for (let i = a; i < b - 1; i++) {
        let w = Math.atan2(gy[i + 1] - gy[i], gx[i + 1] - gx[i]);
        if (i > a) w += TURN * Math.round((bend[i - 1] - w) / TURN);
        bend[i] = w;
      }
      const whole = b - a > 1 ? TURN * Math.round(bend[Math.min(mid, b - 2)] / TURN) : 0;
      const settle = smooth(clamp01((o - 0.7) / 0.3));
      let x = mix(gx[mid], goal[mid].x, o);
      let y = mix(gy[mid], goal[mid].y, o);
      const place = (i: number, way: number) => {
        const near = way + TURN * Math.round((ga[i] - way) / TURN);
        ga[i] = (way + (ga[i] - near)) * keep;
        gs[i] = mix(gs[i], goal[i].size / size, o);
        gl[i] = mix(gl[i], goal[i].shown ? 1 : 0, o);
      };
      const mx = x;
      const my = y;
      let ox = gx[mid];
      let oy = gy[mid];
      for (let i = mid + 1; i < b; i++) {
        const way = bend[i - 1] - whole;
        const long = mix(length(gx[i] - ox, gy[i] - oy), length(goal[i].x - goal[i - 1].x, goal[i].y - goal[i - 1].y), o);
        ox = gx[i];
        oy = gy[i];
        x += long * Math.cos(way * keep);
        y += long * Math.sin(way * keep);
        gx[i] = mix(x, goal[i].x, settle);
        gy[i] = mix(y, goal[i].y, settle);
        place(i, way);
      }
      x = mx;
      y = my;
      ox = gx[mid];
      oy = gy[mid];
      for (let i = mid - 1; i >= a; i--) {
        const way = bend[i] - whole;
        const long = mix(length(gx[i] - ox, gy[i] - oy), length(goal[i + 1].x - goal[i].x, goal[i + 1].y - goal[i].y), o);
        ox = gx[i];
        oy = gy[i];
        x -= long * Math.cos(way * keep);
        y -= long * Math.sin(way * keep);
        gx[i] = mix(x, goal[i].x, settle);
        gy[i] = mix(y, goal[i].y, settle);
        place(i, way);
      }
      gx[mid] = mix(mx, goal[mid].x, settle);
      gy[mid] = mix(my, goal[mid].y, settle);
      place(mid, b - a > 1 ? bend[Math.min(mid, b - 2)] - whole : 0);
    }
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.15, (now - this.last) / 1000);
    this.last = now;
    const t = (now - this.born) / 1000;
    const { hand, spin, near } = this;
    // A spring all the way, so nothing starts, stops or changes hands with a jolt.
    if (hand || this.to !== null) {
      const [stiff, drag] = hand ? [90, 17] : this.to ? [5.5, 4.3] : [26, 9];
      // In small steps, so a slow device drops frames but still takes the same time.
      const steps = Math.ceil(dt / 0.012);
      const d = dt / (steps || 1);
      for (let i = 0; i < steps; i++) {
        this.speed += ((hand ? this.want : this.to!) - this.pull) * stiff * d - this.speed * drag * d;
        this.pull = clamp01(this.pull + this.speed * d);
      }
      if (this.to === 1 && this.pull > 0.997) this.pull = 1;
      if (this.to === 0 && this.pull < 0.002 && Math.abs(this.speed) < 0.02) {
        this.pull = this.speed = 0;
        this.to = null;
      }
    }
    const goal = hand ?? this.rest();
    const catchUp = 1 - Math.exp(-dt * (hand ? 26 : 6));
    this.end.x += (goal.x - this.end.x) * catchUp;
    this.end.y += (goal.y - this.end.y) * catchUp;
    spin.x += spin.vx * dt;
    spin.y += spin.vy * dt;
    const slow = Math.exp(-dt * (spin.on ? 9 : 1.7));
    spin.vx *= slow;
    spin.vy *= slow;
    near.on += (near.to * (1 - clamp01(this.pull * 3)) - near.on) * (1 - Math.exp(-dt * 7));
    near.x += (near.tx - near.x) * (1 - Math.exp(-dt * 14));
    near.y += (near.ty - near.y) * (1 - Math.exp(-dt * 14));

    const { c, k, W, H, pull, ball, hung } = this;
    const { gx, gy, ga, gl, points, n } = ball;
    // One off the page starts where it hung, and grows.
    const grown = hung ? smooth(clamp01(t / 1.1)) : 1;
    const small = hung ? hung.r / ball.reach : 1;
    const home = this.rest();
    const r = ball.reach * (1 - 0.2 * pull);
    // The whole knot gives a little towards whoever is pulling.
    const give = 1 - Math.exp(-dt * 9);
    this.lean.x += ((this.end.x - home.x) * 0.12 - this.lean.x) * give;
    this.lean.y += ((this.end.y - home.y) * 0.12 - this.lean.y) * give;
    const cx = W / 2 + this.lean.x;
    const cy = H * 0.43 + this.lean.y;
    ball.curve(
      t + (hung?.t ?? 0),
      hung ? mix(hung.r, r, grown) : r,
      0.45 * Math.sin(t * 0.35) + spin.x + pull * 0.5 + (hung?.turn ?? 0),
      0.12 * Math.sin(t * 0.27) + spin.y + (hung?.tilt ?? 0),
      hung ? mix(hung.x, cx, grown) : cx,
      hung ? mix(hung.y, cy, grown) : cy,
    );
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);

    ball.place(near, mix(small, 1, grown));
    const s = ball.end;
    // Out of the box, first line first. Then straight, first line first again: that's the end being pulled.
    const up = this.rows.length - 1;
    if (!hung && t < 2.2) this.unbend(this.from, this.rows, (r) => 1 - smooth(clamp01((t - 0.08 - 0.55 * (r / up)) / 1.4)));
    const down = this.lieRows.length - 1;
    if (this.lie && pull > 0) this.unbend(this.lie, this.lieRows, (r) => smooth(clamp01(pull * 1.6 - 0.6 * (r / down))));

    const thread = ball.line();
    c.setTransform(k, 0, 0, k, 0, 0);
    c.strokeStyle = this.tones.thread;
    c.lineWidth = 1;
    c.globalAlpha = 0.5 * (hung ? 1 : clamp01((t - 0.5) / 0.9)) * (1 - smooth(clamp01((pull - 0.6) / 0.35)));
    c.stroke(thread);
    // The rest of the thread, with nothing on it. It runs out as the words come straight.
    const upto = Math.floor(s + (points - 1 - s) * (hung ? 1 : smooth(clamp01((t - 0.7) / 1.4))) * (1 - smooth(clamp01(pull * 1.5))));
    if (upto > s + 1) {
      c.globalAlpha = 0.34;
      c.beginPath();
      c.moveTo(ball.px[s], ball.py[s]);
      for (let i = s + 1; i <= upto; i++) c.lineTo(ball.px[i], ball.py[i]);
      c.stroke();
    }
    if (this.lie) {
      // The loose end: slack until someone takes it, and out along the thread where it leaves the words.
      const taut = 1 - clamp01(pull * 2.2);
      const sway = Math.sin(t * 1.3) * 10 * taut;
      const reach = 40 + 70 * taut;
      c.lineWidth = 1.5;
      c.globalAlpha = clamp01((t - (hung ? 0.15 : 1)) / 0.6) * (1 - smooth(clamp01((pull - 0.5) / 0.35)));
      c.beginPath();
      c.moveTo(gx[0], gy[0]);
      c.bezierCurveTo(gx[0] - Math.cos(ga[0]) * reach, gy[0] - Math.sin(ga[0]) * reach, this.end.x + sway, mix(this.end.y, gy[0], 0.35), this.end.x, this.end.y);
      c.stroke();
    }

    const open = smooth(clamp01((pull - 0.34) / 0.6));
    for (let g = 0; g < n; g++) {
      if (gl[g] < 0.01 || gy[g] < -40 || gy[g] > H + 40) continue;
      c.globalAlpha = gl[g];
      ball.stamp(c, g, k, open > 0 && Math.abs(gx[g] - W / 2) < this.half(gy[g], open));
    }
    let sheet = "";
    if (open > 0) {
      const left: string[] = [];
      const right: string[] = [];
      for (let i = 0; i <= 24; i++) {
        const y = (i / 24) * H;
        const half = this.half(y, open);
        left.unshift(`${(W / 2 - half).toFixed(1)}px ${y.toFixed(1)}px`);
        right.push(`${(W / 2 + half).toFixed(1)}px ${y.toFixed(1)}px`);
      }
      sheet = `polygon(${[...right, ...left].join()})`;
    }
    this.on.frame(open, sheet, this.end);
    if (pull >= 1) {
      cancelAnimationFrame(this.raf);
      this.on.straight();
    }
  };

  dispose() {
    window.removeEventListener("pointerup", this.drop);
    window.removeEventListener("pointercancel", this.drop);
    document.documentElement.removeEventListener("pointerleave", this.leave);
    this.canvas.removeEventListener("pointerdown", this.take);
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.measure);
    window.removeEventListener("pointermove", this.move);
  }
}
