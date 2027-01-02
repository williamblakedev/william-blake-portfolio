// What Claude makes: the thing a mess is about, bent out of the thread in three
// dimensions and caught in the middle of its trouble. What comes back is numbers
// and a few known words, checked here, and never anything that runs.

import type { Strand } from "./fibres";

type Axis = "x" | "y" | "z";
type P = readonly [number, number, number];
export const MOVES = ["still", "spin", "swing", "shake", "bob", "breathe", "drip"] as const;
/** How a part moves, and about what. */
export type Move = { move: (typeof MOVES)[number]; pivot: P; axis: Axis; strength: number; /** This is the part in trouble. */ hot: boolean };
/** One length of wire. A ring has only its centre, its radius and the axis it goes round. */
export type Wire = { on: Move } & ({ kind: "path"; points: P[]; smooth: boolean; closed: boolean } | { kind: "ring"; centre: P; radius: number; axis: Axis });
export type Label = { /** What it is, in a word or three. */ thing: string; /** As on a gallery label. */ title: string };
export type Piece = Label & { wires: Wire[] };

/** The space it's made in runs this far each way, with a little to spare. */
const REACH = 70;
export const MOST_WIRES = 48;
const MOST_POINTS = 24;

const point = (v: unknown): P | null => (Array.isArray(v) && v.length === 3 && v.every((n) => typeof n === "number" && Number.isFinite(n)) ? (v.map((n) => Math.max(-REACH, Math.min(REACH, n))) as unknown as P) : null);
const axis = (v: unknown): Axis => (v === "x" || v === "y" ? v : "z");

/** A wire as it came, or null if it isn't one. */
export function checkWire(group: unknown, wire: unknown): Wire | null {
  if (!group || typeof group !== "object" || !wire || typeof wire !== "object") return null;
  const g = group as Record<string, unknown>;
  const w = wire as Record<string, unknown>;
  const pivot = point(g.pivot);
  const on: Move = {
    // With nowhere to move about, it holds still.
    move: pivot ? (MOVES.find((m) => m === g.move) ?? "still") : "still",
    pivot: pivot ?? [0, 0, 0],
    axis: axis(g.axis),
    strength: typeof g.strength === "number" ? Math.max(0, Math.min(1, g.strength)) : 0.5,
    hot: g.trouble === true,
  };
  if (w.kind === "ring") {
    const centre = point(w.centre);
    return centre && typeof w.radius === "number" && w.radius >= 0.5 && w.radius <= 60 ? { on, kind: "ring", centre, radius: w.radius, axis: axis(w.axis) } : null;
  }
  if (w.kind !== "path" || !Array.isArray(w.points)) return null;
  const points = w.points.slice(0, MOST_POINTS).map(point).filter((p) => p !== null);
  return points.length > 1 && points.some((p) => apart(p, points[0]) > 0.5) ? { on, kind: "path", points, smooth: w.smooth === true, closed: w.closed === true } : null;
}

export function checkLabel(v: unknown): Label | null {
  if (!v || typeof v !== "object") return null;
  const tidy = (s: unknown, most: number) => (typeof s === "string" && s.trim().length <= most && /^[\p{L}\p{M}\p{N}\p{Zs}'’‘“”",.:;!?&()/#+%\u200c\u200d-]+$/u.test(s.trim()) ? s.trim() : "");
  const { thing, title } = v as Record<string, unknown>;
  const name = tidy(thing, 40);
  return name ? { thing: name, title: tidy(title, 80) || name } : null;
}

/**
 * The label and every finished wire in JSON that's still arriving. It's cut after the last wire that's whole, and shut.
 */
export function soFar(text: string): { label: Label | null; wires: Wire[] } {
  const open: string[] = [];
  let quoted = false;
  let cut = 0;
  let shut = "";
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === "\\") i++;
      else if (c === '"') quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === "{" || c === "[") open.push(c === "{" ? "}" : "]");
    else if (c === "}" || c === "]") {
      open.pop();
      // Not after a list, or half a wire would pass for a short one.
      if (c === "]") continue;
      cut = i + 1;
      shut = [...open].reverse().join("");
    }
  }
  if (!cut) return { label: null, wires: [] };
  try {
    const v = JSON.parse(text.slice(0, cut) + shut) as { groups?: { wires?: unknown[] }[] };
    return { label: checkLabel(v), wires: (v.groups ?? []).flatMap((g) => (Array.isArray(g.wires) ? g.wires.map((w) => checkWire(g, w)) : [])).filter((w) => w !== null).slice(0, MOST_WIRES) };
  } catch {
    return { label: null, wires: [] };
  }
}

const apart = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (t: number) => t * t * (3 - 2 * t);

/** A wire as points near enough together to bend. */
function bend(w: Wire): P[] {
  if (w.kind === "ring") {
    const n = Math.max(28, Math.round(w.radius * 5));
    const [x, y, z] = w.centre;
    // A little past the start, as a twist of wire would be.
    return Array.from({ length: n + 2 }, (_, i) => {
      const u = Math.cos((i / n) * Math.PI * 2) * w.radius;
      const v = Math.sin((i / n) * Math.PI * 2) * w.radius;
      return w.axis === "x" ? [x, y + u, z + v] : w.axis === "y" ? [x + u, y, z + v] : [x + u, y + v, z];
    });
  }
  const p = w.points.filter((q, i) => !i || apart(q, w.points[i - 1]) > 0.2);
  const closed = w.closed && p.length > 2;
  if (closed && apart(p[0], p[p.length - 1]) < 0.2) p.pop();
  const n = p.length;
  const get = (i: number) => (closed ? p[((i % n) + n) % n] : p[Math.max(0, Math.min(n - 1, i))]);
  const out: P[] = [];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++) {
    const [a, b, c, d] = [get(i - 1), get(i), get(i + 1), get(i + 2)];
    const steps = Math.max(3, Math.round(apart(b, c) / (w.smooth ? 0.9 : 1.6)));
    // Wire doesn't fold: even a straight one turns its corners on a small curve.
    const r = Math.min(0.5, 2.2 / (apart(b, c) || 1));
    for (let k = 0; k < steps; k++) {
      const t = k / steps;
      if (w.smooth) out.push([0, 1, 2].map((j) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)) as unknown as P);
      else {
        const pull = (near: number) => (1 - near / r) ** 2 / 4;
        const q = [0, 1, 2].map((j) => mix(b[j], c[j], t));
        if (t < r && (closed || i)) for (let j = 0; j < 3; j++) q[j] += (a[j] - b[j]) * r * pull(t) * Math.min(1, apart(b, c) / (apart(a, b) || 1));
        if (1 - t < r && (closed || i < spans - 1)) for (let j = 0; j < 3; j++) q[j] += (d[j] - c[j]) * r * pull(1 - t) * Math.min(1, apart(b, c) / (apart(c, d) || 1));
        out.push(q as unknown as P);
      }
    }
  }
  out.push(closed ? out[0] : p[n - 1]);
  return out;
}

/** Where it's seen from: a little above, and to one side. */
export const PITCH = 0.24;
export const YAW = 0.35;
const FAR = 230;

function turned([x, y, z]: P, yaw: number, pitch: number): [number, number, number] {
  const X = x * Math.cos(yaw) + z * Math.sin(yaw);
  const Z = z * Math.cos(yaw) - x * Math.sin(yaw);
  const Y = y * Math.cos(pitch) - Z * Math.sin(pitch);
  const D = y * Math.sin(pitch) + Z * Math.cos(pitch);
  // Never so near that it's past whoever is looking.
  const near = FAR / Math.max(FAR * 0.45, FAR - D);
  return [X * near, -Y * near, D];
}

/** Where a point of a moving part is now, and how much of it shows. */
function moved([x, y, z]: P, { move, pivot, axis: about, strength: s }: Move, t: number): [P, number] {
  if (move === "still") return [[x, y, z], 1];
  const [a, b, c] = pivot;
  if (move === "spin" || move === "swing") {
    const by = move === "spin" ? t * (0.5 + 2.2 * s) : Math.sin(t * 1.9) * (0.08 + 0.4 * s);
    const [u, v] = [Math.cos(by), Math.sin(by)];
    const [p, q, r] = [x - a, y - b, z - c];
    return [about === "x" ? [x, b + q * u - r * v, c + q * v + r * u] : about === "y" ? [a + p * u + r * v, y, c + r * u - p * v] : [a + p * u - q * v, b + p * v + q * u, z], 1];
  }
  if (move === "shake") {
    // It tries, gives up, and tries again.
    const go = smooth(clamp01(Math.sin(t * 1.7) * 2.4 + 0.5)) * (0.5 + 1.7 * s);
    return [[x + Math.sin(t * 47) * go * 0.8, y + Math.sin(t * 61 + 1) * go * 0.5, z + Math.sin(t * 53 + 2) * go * 0.5], 1];
  }
  if (move === "bob") return [[x, y + Math.sin(t * 2.3) * (1 + 5 * s), z], 1];
  if (move === "breathe") {
    const by = Math.sin(t * 1.7) * (0.03 + 0.1 * s);
    return [[a + (x - a) * (1 + by), b + (y - b) * (1 - by), c + (z - c) * (1 + by)], 1];
  }
  const fall = (t * (0.3 + 0.35 * s)) % 1;
  return [[x, y - fall * fall * 34, z], smooth(clamp01(fall * 6)) * (1 - smooth(clamp01((fall - 0.7) / 0.3)))];
}

/** Flat lines of it, for the page: each as x and y about the middle, 100 across at the widest. */
export function flat(piece: Piece) {
  const lines = piece.wires.map((w) => bend(w).map((p) => turned(p, YAW, PITCH)));
  const all = lines.flat();
  const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p[0])), Math.max(...all.map((p) => p[0])), Math.min(...all.map((p) => p[1])), Math.max(...all.map((p) => p[1]))];
  const wide = Math.max(x1 - x0, y1 - y0, 1);
  return lines.map((l) => l.map((p) => `${(((p[0] - (x0 + x1) / 2) / wide) * 100).toFixed(1)},${(((p[1] - (y0 + y1) / 2) / wide) * 100).toFixed(1)}`).join(" "));
}

/** How long a wire takes to come off the knot and find its place, in s. */
const BEND = 1.15;
const MOST = 8000;

/** The piece as thread, wire by wire as it's made. */
export class Sculpture implements Strand {
  px = new Float32Array(MOST);
  py = new Float32Array(MOST);
  pz = new Float32Array(MOST);
  at = new Float32Array(MOST);
  pe = new Float32Array(MOST);
  gap = new Uint8Array(MOST);
  fade = new Float32Array(MOST);
  heat = new Float32Array(MOST);
  points = 0;
  private wires: { on: Move; line: P[]; /** When it came, and from where on the knot. */ born: number; from: number }[] = [];
  private queue: Wire[] = [];
  private next = 0;
  private finished = false;
  /** How many wires the knot is being shared between. */
  private share = 16;
  private undone = Infinity;
  /** The middle of it, and how big it is, easing as it grows. */
  private box = { x: 0, y: 0, half: 50, ready: false };

  add(...wires: Wire[]) {
    this.queue.push(...wires);
  }

  /** That was the last of it. */
  end() {
    this.finished = true;
  }

  /** It came to nothing: the wires go back where they came from. */
  undo(t: number) {
    this.queue = [];
    this.undone = Math.min(this.undone, t);
  }

  /** And they've got there. */
  back(t: number) {
    return t - this.undone > BEND;
  }

  /** How far a wire has come, and may go past 1. */
  private age(born: number, t: number) {
    return Math.min((t - born) / BEND, 1 - (t - this.undone) / BEND);
  }

  get empty() {
    return !this.wires.length && !this.queue.length;
  }

  /** How much of the knot has gone into it. Until the last one comes, there's always more thread. */
  used(t: number) {
    const n = this.wires.reduce((sum, w) => sum + smooth(clamp01(this.age(w.born, t))), 0);
    return Math.min(1, n / this.share);
  }

  done(t: number) {
    return this.finished && !this.queue.length && this.wires.length > 0 && this.share === this.wires.length && t - this.wires[this.wires.length - 1].born > BEND;
  }

  /** Everything where it is at this moment. `knot` is what the thread comes from, and `tail` how far along it the cut end is. */
  place(t: number, dt: number, knot: Strand, tail: number, view: { yaw: number; pitch: number; x: number; y: number; w: number; h: number }) {
    // One at a time, so each is seen being bent.
    if (this.queue.length && t >= this.next) {
      const w = this.queue.shift()!;
      this.wires.push({ on: w.on, line: bend(w), born: t, from: tail });
      this.next = t + (this.queue.length > 14 ? 0.09 : 0.15);
    }
    // How many there'll be is a guess until the last one comes, and then it eases to the real number, so the knot never jumps.
    const share = this.finished ? this.wires.length + this.queue.length || 1 : Math.max(16, this.wires.length + 4);
    this.share += (share - this.share) * (this.wires.length < 2 ? 1 : 1 - Math.exp(-dt * 5));
    if (Math.abs(share - this.share) < 0.05) this.share = share;
    const { box } = this;
    let [x0, x1, y0, y1] = [1e9, -1e9, 1e9, -1e9];
    // Measured side on, and still, so it doesn't swim about as it turns.
    for (const { line, on } of this.wires)
      if (on.move !== "drip")
        for (let i = 0; i < line.length; i += 3) {
          const p = turned(line[i], YAW, PITCH);
          x0 = Math.min(x0, p[0]);
          x1 = Math.max(x1, p[0]);
          y0 = Math.min(y0, p[1]);
          y1 = Math.max(y1, p[1]);
        }
    if (x1 > x0) {
      const ease = box.ready ? 1 - Math.exp(-dt * 2.2) : 1;
      box.ready = true;
      box.y += ((y0 + y1) / 2 - box.y) * ease;
      box.half += (Math.max(42, (y1 - y0) / 2, ((x1 - x0) / 2) * (view.h / view.w)) - box.half) * ease;
    }
    const scale = view.h / 2 / box.half;
    let n = 0;
    let along = 0;
    for (const { line, on, born, from } of this.wires) {
      const age = this.age(born, t);
      for (let i = 0; i < line.length && n < MOST; i++, n++) {
        const [p, shows] = moved(line[i], on, t);
        const q = turned(p, view.yaw, view.pitch);
        const e = smooth(clamp01(age * 1.6 - 0.6 * (i / line.length)));
        const k = Math.max(0, Math.min(knot.points - 1, Math.round(from) - i));
        const x = view.x + q[0] * scale;
        const y = view.y + (q[1] - box.y) * scale;
        this.px[n] = e < 1 ? mix(knot.px[k], x, e) : x;
        this.py[n] = e < 1 ? mix(knot.py[k], y, e) : y;
        this.pz[n] = e < 1 ? mix(knot.pz[k], q[2] / 48, e) : q[2] / 48;
        this.pe[n] = e;
        this.fade[n] = mix(1, shows, e) * clamp01(age * 5);
        this.heat[n] = on.hot ? e : 0;
        this.gap[n] = i ? 0 : 1;
        if (i) along += Math.sqrt((this.px[n] - this.px[n - 1]) ** 2 + (this.py[n] - this.py[n - 1]) ** 2);
        this.at[n] = along;
      }
    }
    this.points = n;
  }
}

/** The same flat lines at a moment in time, rocking round, with its moving parts moving. One scale throughout, so it doesn't swim. */
export function turning(piece: Piece) {
  const wires = piece.wires.map((w) => ({ on: w.on, line: bend(w) }));
  // Measured where it rests, with room to turn.
  const rest = wires.flatMap((w) => w.line);
  const mid = (axis: 0 | 1 | 2) => (Math.min(...rest.map((p) => p[axis])) + Math.max(...rest.map((p) => p[axis]))) / 2;
  const [cx, cy, cz] = [mid(0), mid(1), mid(2)];
  const reach = Math.max(1, ...rest.map((p) => Math.hypot(p[0] - cx, p[1] - cy, p[2] - cz)));
  return (t: number, by = 0) =>
    wires.map(({ on, line }) =>
      line
        .map((p) => {
          const [m] = moved(p, on, t);
          const [x, y] = turned([m[0] - cx, m[1] - cy, m[2] - cz], YAW + Math.sin(t * 0.45) * 0.7 + by, PITCH);
          return `${((x / reach) * 48).toFixed(1)},${((y / reach) * 48).toFixed(1)}`;
        })
        .join(" "),
    );
}
