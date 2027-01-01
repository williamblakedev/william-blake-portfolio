// Someone's own words, on one thread. They lift out of the box, knot up while
// the answer is worked out, and lie down as lines of text when the end is pulled.

import { letters } from "./answer";
import { Cord, Fibres } from "./fibres";
import type { Outline } from "./figure";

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
/** The smallest the words along a drawing are set, in px, and what marks the ones with no room. */
const READ = 15;
/** How far off the thread the words of a drawing sit, in px. */
const CLEAR = 3;
const OUT = 2;
/** How level a line has to be to carry words: the cosine of its slope. */
const UPRIGHT = 0.4;
/** How long a drawing holds before it goes on by itself, in ms, and how long the thread takes to make it, in s. */
const LOOK = 1900;
const MAKE = 2.1;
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
  /** How far each point, and each letter, has gone from the knot to the drawing. */
  pe = new Float32Array(MOST);
  ge: Float32Array;
  gap = new Uint8Array(MOST);
  points = 400;
  size = 15;
  /** The radius it's wound to at full size. */
  reach = 1;
  /** The last point with a letter on it. */
  end = 1;
  private cells = new Map<string, number>();
  readonly cellOf: Uint16Array;
  atlas = document.createElement("canvas");
  cell = 0;
  cols = 1;
  /** Half as thick as the thread is along a drawing, in px. */
  thick = 5;
  /** Goes up each time the letters are drawn afresh. */
  inked = 0;
  /** The drawing, if there is one: evenly spaced points along its strokes, and where each letter sits on them. */
  private form: { x: Float32Array; y: Float32Array; stroke: Uint16Array; n: number; spots: Float32Array; way: Float32Array; size: number } | null = null;
  private offsets: number[] = [];
  /** Where the word each letter is in starts. */
  private starts: number[] = [];
  private long = 1;
  private span = 0;
  /** How much bare thread is wound in with the words, for each length of them. A long mess is knot enough. */
  private bare = 2.4;

  constructor(
    private text: readonly { i: number; c: string }[],
    private font: string,
    private tones: Tones,
    /** Where in the winding it starts, so no two look alike. */
    readonly seed = 0,
  ) {
    this.n = text.length;
    [this.gx, this.gy, this.ga, this.gs, this.gl, this.ge] = Array.from({ length: 6 }, () => new Float32Array(this.n));
    this.cellOf = new Uint16Array(this.n);
  }

  /** Wind it for a window this size, with letters drawn at `scale` of full size. */
  measure(W: number, H: number, k: number, scale = 1) {
    this.thick = W < 900 ? 3.5 : 5;
    // A short mess is set larger, so it still makes a proper knot.
    const room = Math.min(W * 0.42, H * 0.31);
    this.size = (W < 900 ? 15 : 20 * Math.max(1, room / 279)) * Math.min(1.5, Math.max(1, Math.sqrt(900 / this.n)));
    // Every letter once, light and dark: turning a picture costs far less than setting type at an angle.
    const all = [...new Set(this.text.map((g) => g.c))];
    const fine = this.size * k * scale;
    this.cell = Math.ceil(fine * 2);
    // In a square, as one long row is wider than some phones can hold. Light ones above, dark below.
    this.cols = Math.max(1, Math.ceil(Math.sqrt(all.length * 2)));
    const rows = Math.ceil(all.length / this.cols);
    this.atlas.width = this.cell * this.cols;
    this.atlas.height = this.cell * rows * 2 || 1;
    this.inked++;
    const a = this.atlas.getContext("2d")!;
    a.font = `${fine}px ${this.font}`;
    a.textAlign = "center";
    a.textBaseline = "middle";
    const wide = new Map<string, number>();
    all.forEach((l, i) => {
      this.cells.set(l, i);
      wide.set(l, a.measureText(l).width / (k * scale));
      a.fillStyle = this.tones.light;
      const x = ((i % this.cols) + 0.5) * this.cell;
      const y = (Math.floor(i / this.cols) + 0.5) * this.cell;
      a.fillText(l, x, y);
      a.fillStyle = this.tones.dark;
      a.fillText(l, x, y + this.cell * rows);
    });
    this.text.forEach((g, n) => (this.cellOf[n] = this.cells.get(g.c)!));
    this.starts = [];
    let x = 0;
    this.offsets = this.text.map((g, n) => {
      const w = wide.get(g.c)!;
      if (n && g.i > this.text[n - 1].i + this.text[n - 1].c.length) x += this.size * 0.3;
      this.starts.push(n && g.i === this.text[n - 1].i + this.text[n - 1].c.length ? this.starts[n - 1] : x);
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

  /** Take on a drawing, this many px across. The words are set along it once. */
  draw({ lines }: Outline, px: number) {
    this.points = Math.max(this.points, 1800);
    const ends = lines.map((line) => line.reduce((sum, p, i) => sum + (i ? Math.hypot(p.x - line[i - 1].x, p.y - line[i - 1].y) : 0), 0));
    const total = ends.reduce((a, b) => a + b, 0);
    const n = Math.ceil(total * px * 0.7);
    const form = { x: new Float32Array(n), y: new Float32Array(n), stroke: new Uint16Array(n), n, spots: new Float32Array(this.n), way: new Float32Array(n), size: 1 };
    let i = 0;
    let before = 0;
    lines.forEach((line, k) => {
      let at = 0;
      for (let j = 1; j < line.length; j++) {
        const a = line[j - 1];
        const b = line[j];
        const d = Math.hypot(b.x - a.x, b.y - a.y);
        for (; i < n && (i / (n - 1)) * total <= before + at + d + 1e-9; i++) {
          const f = clamp01(((i / (n - 1)) * total - before - at) / (d || 1));
          form.x[i] = mix(a.x, b.x, f) * px;
          form.y[i] = mix(a.y, b.y, f) * px;
          form.stroke[i] = k;
        }
        at += d;
      }
      before += ends[k];
    });
    form.n = i;
    this.set(form, total * px);
    this.form = form;
  }

  /**
   * Set the words along the strokes, whole, as large and then as evenly spread as they'll go. Never too small to read:
   * what there's no room for sits this one out, and comes back as the words straighten.
   */
  private set(form: NonNullable<Ball["form"]>, long: number) {
    const { n, starts, offsets, size } = this;
    const step = long / (form.n - 1);
    // The way the line runs at each point, and how far on it next breaks off or turns a corner.
    const { way } = form;
    for (let i = 0; i < form.n; i++) {
      const b = i + 1 < form.n && form.stroke[i + 1] === form.stroke[i] ? i + 1 : i;
      const a = b === i ? i - 1 : i;
      way[i] = Math.atan2(form.y[b] - form.y[a], form.x[b] - form.x[a]);
    }
    const clear = new Float32Array(form.n);
    for (let i = form.n - 2; i >= 0; i--) {
      const turn = Math.abs(way[i + 1] - way[i]) % TURN;
      clear[i] = form.stroke[i + 1] !== form.stroke[i] || Math.min(turn, TURN - turn) > 0.5 ? 0 : clear[i + 1] + step;
    }
    // Words only go where they read the right way up, and where no other part of the drawing runs through them.
    const box = 24;
    const cells = new Map<number, number[]>();
    const cellOf = (x: number, y: number) => Math.round(x / box) * 4096 + Math.round(y / box);
    for (let i = 0; i < form.n; i += 3) {
      const k = cellOf(form.x[i], form.y[i]);
      const there = cells.get(k);
      if (there) there.push(i);
      else cells.set(k, [i]);
    }
    const crossed = (x: number, y: number, k: number, room: number) => {
      for (let u = -1; u < 2; u++)
        for (let v = -1; v < 2; v++)
          for (const i of cells.get(cellOf(x + u * box, y + v * box)) ?? [])
            if ((form.stroke[i] !== form.stroke[k] || Math.abs(i - k) * step > room * 4) && length(form.x[i] - x, form.y[i] - y) < room) return true;
      return false;
    };
    // Whole words, but a link, or a language without spaces, in pieces that can turn a corner.
    const words: { from: number; to: number; left: number; w: number }[] = [];
    for (let a = 0, b = 0; a < n; a = b) {
      while (b < n && starts[b] === starts[a]) b++;
      const end = offsets[b - 1] * 2 - (b - a > 1 ? (offsets[b - 2] + offsets[b - 1]) / 2 : starts[a]);
      const whole = end - starts[a] < size * 7;
      let left = starts[a];
      for (let from = a, g = a + 1; g <= b; g++) {
        const edge = g < b ? (offsets[g - 1] + offsets[g]) / 2 : end;
        if (g < b && (whole || edge - left < size * 2.5)) continue;
        words.push({ from, to: g, left, w: edge - left });
        from = g;
        left = edge;
      }
    }
    const spots = new Float32Array(n);
    // `some`: leave out the odd word that fits nowhere, where otherwise one is enough to try a smaller size.
    const lay = (big: number, gap: number, some = false) => {
      const near = size * big * 0.72;
      const taken = new Map<number, number[]>();
      const key = (x: number, y: number) => Math.round(x / near) * 4096 + Math.round(y / near);
      let at = 0;
      let missed = 0;
      spots.fill(OUT);
      for (const { from, to, left, w } of words) {
        const began = at;
        let set = false;
        while (!set) {
          const i = Math.round(at / step);
          if (i >= form.n) break;
          let ok = clear[i] >= Math.max(0, w) * big && Math.cos(way[i]) > UPRIGHT;
          const mine: [number, number][] = [];
          for (let g = from; ok && g < to; g++) {
            const spot = at + (offsets[g] - left) * big;
            const k = Math.min(form.n - 1, Math.round(spot / step));
            const off = size * big * 0.5 + this.thick + CLEAR;
            const x = form.x[k] + Math.sin(way[k]) * off;
            const y = form.y[k] - Math.cos(way[k]) * off;
            ok = Math.cos(way[k]) > UPRIGHT && !crossed(x, y, k, size * big * 0.4 + this.thick);
            for (let u = -1; ok && u < 2; u++)
              for (let v = -1; ok && v < 2; v++) {
                const there = taken.get(key(x + u * near, y + v * near));
                for (let m = 0; ok && there && m < there.length; m += 2) ok = length(there[m] - x, there[m + 1] - y) > near;
              }
            mine.push([x, y]);
            if (ok) spots[g] = spot / long;
          }
          if (ok) {
            for (const [x, y] of mine) {
              const k = key(x, y);
              const there = taken.get(k);
              if (there) there.push(x, y);
              else taken.set(k, [x, y]);
            }
            set = true;
            break;
          }
          spots.fill(OUT, from, to);
          // Past whatever is in the way: the end of the stroke if that's what it is.
          at += Math.max(step, clear[i] < w * big ? clear[i] + step : size * big * 0.3);
        }
        if (set) at += (w + size * 0.3 * gap) * big;
        else if (!some || ++missed > 8) return false;
        else at = began;
      }
      return true;
    };
    const least = Math.min(1, READ / size);
    let big = Math.max(least, Math.min(1.25, (long / this.long) * 1.02));
    while (!lay(big, 1)) {
      if (big <= least) {
        lay(big, 1, true);
        form.size = big;
        form.spots.set(spots);
        return;
      }
      big = Math.max(least, big * 0.94);
    }
    form.size = big;
    // Then open the gaps between words until they only just fit, so they go all the way round.
    let [low, high] = [1, 12];
    for (let i = 0; i < 6; i++) {
      const gap = (low + high) / 2;
      if (lay(big, gap)) low = gap;
      else high = gap;
    }
    lay(big, low);
    form.spots.set(spots);
  }

  /** Bend the thread, and the letters on it, towards the drawing. 0 is the knot and 1 the drawing, first words first. */
  shape(way: number, cx: number, cy: number, scale: number) {
    const { form, points, n, px, py, pz, at, pe, gap, gx, gy, ga, gs, gl, ge } = this;
    if (!form || way <= 0) {
      if (pe[0] || ge[0]) {
        pe.fill(0);
        ge.fill(0);
        gap.fill(0);
      }
      return;
    }
    // Only the part with words on it makes the drawing. The bare rest has been drawn in by then.
    const worded = at[points - 1] / (1 + this.bare);
    const come = (f: number) => smooth(clamp01(way * 1.7 - 0.7 * f));
    let before = 0;
    for (let i = 0; i < points; i++) {
      const f = Math.min(1, at[i] / worded);
      const e = come(f);
      const j = Math.min(form.n - 1, Math.round(f * (form.n - 1)));
      const x = mix(px[i], cx + form.x[j], e);
      const y = mix(py[i], cy + form.y[j], e);
      gap[i] = i && e > 0.25 && form.stroke[j] !== before ? 1 : 0;
      before = form.stroke[j];
      pe[i] = e;
      pz[i] = mix(pz[i], 0.1, e);
      px[i] = x;
      py[i] = y;
    }
    for (let g = 0; g < n; g++) {
      const f = Math.min(1, form.spots[g]);
      const e = come(f);
      ge[g] = e;
      if (e <= 0) continue;
      if (form.spots[g] === OUT) gl[g] *= 1 - Math.min(1, e * 2);
      const mid = Math.min(form.n - 1, Math.round(f * (form.n - 1)));
      const angle = form.way[mid];
      // Sitting on the line, as on a ruled page.
      const up = this.size * form.size * 0.5 + this.thick + CLEAR;
      gx[g] = mix(gx[g], cx + form.x[mid] + Math.sin(angle) * up, e);
      gy[g] = mix(gy[g], cy + form.y[mid] - Math.cos(angle) * up, e);
      ga[g] = mix(ga[g], angle + TURN * Math.round((ga[g] - angle) / TURN), e);
      gs[g] = mix(gs[g], form.size * scale, e);
      if (form.spots[g] !== OUT) gl[g] = mix(gl[g], 1, e);
    }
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
    const at = this.cellOf[g];
    c.drawImage(this.atlas, (at % this.cols) * cell, Math.floor(at / this.cols) * cell + (dark ? this.atlas.height / 2 : 0), cell, cell, -cell / 2, -cell / 2, cell, cell);
  }

  /** The thread under the letters, as points. */
  beneath(cord: Cord) {
    const { gx, gy, ga, gs, n } = this;
    cord.clear();
    for (let g = 0; g < n; g++) {
      const under = this.size * 0.62 * gs[g];
      const x = gx[g] - Math.sin(ga[g]) * under;
      const y = gy[g] + Math.cos(ga[g]) * under;
      const i = cord.points - 1;
      cord.to(x, y, 0.8, 1, i >= 0 && Math.abs(x - cord.px[i]) + Math.abs(y - cord.py[i]) > 60);
    }
    return cord;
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
  /** The fibres, or a flat canvas where there's no WebGL2. */
  private fib: Fibres | null;
  private c: CanvasRenderingContext2D | null;
  private loose = new Cord(64);
  private under = new Cord(MOST);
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
  /** The same, before the drawing holds it back. */
  private will = 0;
  /** How far the whole knot has given towards whoever is pulling. Eased, since where the end hangs from can change. */
  private lean = { x: 0, y: 0 };
  /** Turned by a drag, it keeps going for a bit. */
  private spin = { x: 0, y: 0, vx: 0, vy: 0, on: null as null | { x: number; y: number } };
  /** What Claude drew, and how far the thread has gone into it. */
  private drawing: Outline | null = null;
  private drawn = 0;
  /** When it was all there, and whether it's to go on straight after a look. */
  private seen = 0;
  private after = false;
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
    this.fib = Fibres.on(canvas, tones);
    this.c = this.fib ? null : canvas.getContext("2d");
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
    this.fit();
  };

  private fit() {
    const { drawing: d, W, H } = this;
    if (d) this.ball.draw(d, Math.min((W * (W < 900 ? 0.9 : 0.68)) / d.w, (H * (W < 900 ? 0.54 : 0.66)) / d.h));
  }

  /** The thread turns into this before it comes straight. */
  show(drawing: Outline) {
    // Too late, if the words are on their way to the page.
    if (this.pull > 0.2) return;
    this.drawing = drawing;
    this.fit();
    // A flick can be over before this gets here.
    if (this.to === 1) {
      this.to = 0;
      this.after = true;
      this.home = null;
    }
  }

  /** It's been pulled, and needs no more of it. */
  get going() {
    return this.after || this.pull > 0.05;
  }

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
    return Math.max(this.pull, this.hand ? this.will : 0);
  }

  /** A hand has the loose end, this far from where it hung. The further it goes, the more it takes. */
  draw(x: number, y: number) {
    this.hand = { x, y };
    this.to = null;
    this.after = false;
    const home = this.rest();
    const far = Math.sqrt((x - home.x) ** 2 + (y - home.y) ** 2) / (Math.min(this.W, this.H) * 0.5);
    this.want = this.will = 0.9 * (1 - Math.exp(-1.25 * far));
    // It gives a little, but the drawing comes first.
    if (this.drawing && this.drawn < 1) this.want = Math.min(this.want, 0.06);
    else if (this.drawing) this.seen = -1e9;
  }

  /** Let go. It carries on straight, or goes back in the knot. */
  settle(straight: boolean) {
    this.hand = null;
    if (!straight) this.home = null;
    // Let go of before the drawing is there: it makes that, waits for a look, and goes on by itself.
    this.after = straight && !!this.drawing && (this.drawn < 1 || performance.now() - this.seen < LOOK);
    this.to = straight && !this.after ? 1 : 0;
    // The end hangs clear of the drawing meanwhile.
    if (this.after) this.home = null;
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

  /** The lowest point of the drawing, nearest the middle. */
  private foot() {
    const { px, py, points, pe } = this.ball;
    let best = { x: this.W / 2, y: this.H * 0.6, s: -1e9 };
    if (pe[0]) for (let i = 0; i < points; i += 3) {
      const score = py[i] - Math.abs(px[i] - this.W / 2) * 0.35;
      if (pe[i] > 0.9 && score > best.s) best = { x: px[i], y: py[i], s: score };
    }
    return best;
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    const dt = Math.min(0.15, (now - this.last) / 1000);
    this.last = now;
    const t = (now - this.born) / 1000;
    const { hand, spin, near } = this;
    if (this.drawing && this.drawn < 1) {
      this.drawn = Math.min(1, this.drawn + dt / MAKE);
      this.seen = now;
      if (this.drawn === 1 && hand) this.draw(hand.x, hand.y);
    }
    if (this.after && this.drawn === 1 && now - this.seen > LOOK) {
      this.after = false;
      this.to = 1;
    }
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

    const { c, fib, k, W, H, pull, ball, hung, drawn } = this;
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
    ball.place(near, mix(small, 1, grown));
    const s = ball.end;
    ball.shape(drawn, W / 2 + this.lean.x, H * (W < 900 ? 0.42 : 0.44) + this.lean.y, 1);
    // Out of the box, first line first. Then straight, first line first again: that's the end being pulled.
    const up = this.rows.length - 1;
    if (!hung && t < 2.2) this.unbend(this.from, this.rows, (r) => 1 - smooth(clamp01((t - 0.08 - 0.55 * (r / up)) / 1.4)));
    const down = this.lieRows.length - 1;
    if (this.lie && pull > 0) this.unbend(this.lie, this.lieRows, (r) => smooth(clamp01(pull * 1.6 - 0.6 * (r / down))));

    const open = smooth(clamp01((pull - 0.34) / 0.6));
    const dark = (g: number) => open > 0 && Math.abs(gx[g] - W / 2) < this.half(gy[g], open);
    // The loose end: slack until someone takes it, and out along the thread where it leaves the words. A drawing hangs on to it by its lowest point.
    const taut = 1 - clamp01(pull * 2.2);
    const sway = Math.sin(t * 1.3) * 10 * taut;
    const reach = 40 + 70 * taut;
    const hang = smooth(drawn) * (1 - smooth(clamp01(pull * 3)));
    const foot = this.foot();
    const lx = mix(gx[0], foot.x, hang);
    const ly = mix(gy[0], foot.y, hang);
    const end = [lx, ly, lx - Math.cos(ga[0]) * reach * (1 - hang), ly - Math.sin(ga[0]) * reach * (1 - hang) + 30 * hang, this.end.x + sway, mix(this.end.y, ly, 0.35), this.end.x, this.end.y] as const;
    const ended = this.lie ? clamp01((t - (hung ? 0.15 : 1)) / 0.6) * (1 - smooth(clamp01((pull - 0.5) / 0.35))) : 0;
    if (fib) {
      fib.clear(W, H, k);
      const strands = W < 900 ? 24 : 36;
      const rad = r * 0.085;
      // Out of a box it winds on as the words arrive. The part with no words on it goes as the drawing comes, or the words come straight.
      const on = hung ? 1 : smooth(clamp01((t - 0.6) / 1.5));
      const gone = Math.max(smooth(clamp01(pull * 1.5)), smooth(clamp01(drawn * 2.5)));
      const alpha = 1 - smooth(clamp01(pull * 3.2));
      fib.bundle(ball, t, { rad, strands, thick: ball.thick, alpha, upto: (drawn > 0 ? Math.min(points, s + 2 + (points - s) * (1 - gone)) : s + (points - s) * (1 - gone)) * on, seed: ball.seed });
      // From there on it runs under the words, wherever they go.
      if (pull > 0) fib.bundle(ball.beneath(this.under), t, { rad: 1, strands: 5, alpha: smooth(clamp01(pull * 3.2)) * 0.8 * (1 - smooth(clamp01((pull - 0.5) / 0.35))) });
      if (ended) fib.bundle(this.loose.clear().curve(...end, 1), t, { rad: 2, strands: 5, alpha: ended });
      fib.letters(ball, 1, 1, dark);
    } else if (c) {
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.clearRect(0, 0, this.canvas.width, this.canvas.height);
      const thread = ball.line();
      c.setTransform(k, 0, 0, k, 0, 0);
      c.strokeStyle = this.tones.thread;
      c.lineWidth = 1;
      // Under the words in the knot and on the way to the page, and along the strokes in between.
      const along = smooth(drawn) * (1 - smooth(clamp01(pull * 3.2)));
      c.globalAlpha = 0.5 * (1 - along) * (hung ? 1 : clamp01((t - 0.5) / 0.9)) * (1 - smooth(clamp01((pull - 0.6) / 0.35)));
      c.stroke(thread);
      if (along) {
        c.globalAlpha = along;
        c.lineWidth = 1.5;
        c.beginPath();
        for (let i = 0; i <= s; i++)
          if (!i || ball.gap[i]) c.moveTo(ball.px[i], ball.py[i]);
          else c.lineTo(ball.px[i], ball.py[i]);
        c.stroke();
        c.lineWidth = 1;
      }
      // The rest of the thread, with nothing on it. It runs out as the words come straight.
      const upto = Math.floor(s + (points - 1 - s) * (1 - smooth(clamp01(drawn * 2.5))) * (hung ? 1 : smooth(clamp01((t - 0.7) / 1.4))) * (1 - smooth(clamp01(pull * 1.5))));
      if (upto > s + 1) {
        c.globalAlpha = 0.34;
        c.beginPath();
        c.moveTo(ball.px[s], ball.py[s]);
        for (let i = s + 1; i <= upto; i++) c.lineTo(ball.px[i], ball.py[i]);
        c.stroke();
      }
      if (ended) {
        c.lineWidth = 1.5;
        c.globalAlpha = ended;
        c.beginPath();
        c.moveTo(end[0], end[1]);
        c.bezierCurveTo(end[2], end[3], end[4], end[5], end[6], end[7]);
        c.stroke();
      }

      for (let g = 0; g < n; g++) {
        if (gl[g] < 0.01 || gy[g] < -40 || gy[g] > H + 40) continue;
        c.globalAlpha = gl[g];
        ball.stamp(c, g, k, dark(g));
      }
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
    this.fib?.dispose();
    window.removeEventListener("pointerup", this.drop);
    window.removeEventListener("pointercancel", this.drop);
    document.documentElement.removeEventListener("pointerleave", this.leave);
    this.canvas.removeEventListener("pointerdown", this.take);
    cancelAnimationFrame(this.raf);
    window.removeEventListener("resize", this.measure);
    window.removeEventListener("pointermove", this.move);
  }
}
