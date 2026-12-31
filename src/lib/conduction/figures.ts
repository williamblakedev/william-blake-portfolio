// Figures are built in stage-local CSS pixels. Every figure enters at the
// top of its stage and leaves at the bottom at the same x (the line column),
// so stacked stages join into one unbroken line down the page.

export const KIND = { main: 0, frame: 1, link: 2, fault: 3, branch: 4, far: 5, strand: 6, twig: 7 } as const;

/** Where the outer two strands cross a join, either side of the line. Both figures use it, so they meet. */
const JOIN = 15;

/** Where the lines from the servers pass either side of the approval panel (28rem wide) on their way to Clinx. */
const PASSING = [274, 260];
const passing = (w: number, i: number) => Math.min(PASSING[i], w / 2 - 6 - i * 10);
/** Narrower than this, they would run through the servers' names. */
const passes = (w: number, lx: number) => joined(w, lx) && w >= 640;

/** The figure is centred on the line, so strands can cross into it. On phones text sits in between. */
const joined = (w: number, lx: number) => Math.abs(lx - w / 2) < 1;

/** The main line is one width everywhere, so the joins between stages don't show. */
export const MAIN_WIDTH = 1.8;

export type Poly = {
  pts: number[]; // x0, y0, x1, y1, ...
  kind: number;
  width: number;
  trig: number; // the signal value at which this line starts conducting
  speed: number; // how fast it conducts once triggered (1 = in step with the signal)
  sway?: (i: number, n: number) => number;
  seed?: number;
  /** Depth at each point, towards the viewer. Only used when `turn` is set. */
  z?: number[];
  /** Turns with the figure around its vertical axis. */
  turn?: boolean;
  /** Which node a link or ring belongs to, so one request can light it. */
  id?: number;
  /** Radius, for small rings. */
  ring?: number;
};

export type Level = { label: string; x: number; y: number; u: number };
export type Pole = { x: number; top: number; base: number; u: number; fault: boolean };
export type Node = { id: string; x: number; y: number; u: number; side: -1 | 1 };

export type Anchors = {
  levels?: Level[];
  poles?: Pole[];
  hub?: { x: number; y: number; u: number };
  nodes?: Node[];
};

export type Figure = {
  polys: Poly[];
  uEntry: number;
  uExit: number;
  anchors: Anchors;
  // Extra per-figure values the engine needs, e.g. where the fault pole is.
  faultU?: number;
  /** x of the vertical axis that `turn` lines rotate around. */
  axis?: number;
};

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

const STEP = 3; // px between samples

/** A polyline under construction that knows its own arc length. */
class Path {
  pts: number[] = [];
  private len: number[] = [];

  get last(): [number, number] {
    const n = this.pts.length;
    return [this.pts[n - 2], this.pts[n - 1]];
  }

  private push(x: number, y: number) {
    const n = this.pts.length;
    if (n >= 2) {
      const dx = x - this.pts[n - 2];
      const dy = y - this.pts[n - 1];
      const d = Math.hypot(dx, dy);
      if (d < 0.01) return;
      this.len.push(this.len[this.len.length - 1] + d);
    } else {
      this.len.push(0);
    }
    this.pts.push(x, y);
  }

  move(x: number, y: number) {
    this.push(x, y);
    return this;
  }

  line(x: number, y: number) {
    const [x0, y0] = this.last;
    const steps = Math.max(1, Math.ceil(Math.hypot(x - x0, y - y0) / STEP));
    for (let i = 1; i <= steps; i++) this.push(x0 + ((x - x0) * i) / steps, y0 + ((y - y0) * i) / steps);
    return this;
  }

  cubic(c1x: number, c1y: number, c2x: number, c2y: number, x: number, y: number) {
    const [x0, y0] = this.last;
    const approx = Math.hypot(c1x - x0, c1y - y0) + Math.hypot(c2x - c1x, c2y - c1y) + Math.hypot(x - c2x, y - c2y);
    const steps = Math.max(2, Math.ceil(approx / STEP));
    for (let i = 1; i <= steps; i++) {
      const t = i / steps;
      const it = 1 - t;
      this.push(
        it * it * it * x0 + 3 * it * it * t * c1x + 3 * it * t * t * c2x + t * t * t * x,
        it * it * it * y0 + 3 * it * it * t * c1y + 3 * it * t * t * c2y + t * t * t * y,
      );
    }
    return this;
  }

  quad(cx: number, cy: number, x: number, y: number) {
    const [x0, y0] = this.last;
    return this.cubic(x0 + (2 / 3) * (cx - x0), y0 + (2 / 3) * (cy - y0), x + (2 / 3) * (cx - x), y + (2 / 3) * (cy - y), x, y);
  }

  arc(cx: number, cy: number, r: number, a0: number, a1: number) {
    const steps = Math.max(28, Math.ceil((Math.abs(a1 - a0) * r) / STEP));
    for (let i = 0; i <= steps; i++) {
      const a = a0 + ((a1 - a0) * i) / steps;
      if (i === 0 && this.pts.length) this.line(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else this.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    return this;
  }

  /** Normalised arc length (0..1) at the current end of the path. */
  mark() {
    return this.len[this.len.length - 1];
  }

  total() {
    return this.len[this.len.length - 1] || 1;
  }
}

/** Connect (x0, 0) at the top of a stage to a point, leaving vertically. */
function enter(p: Path, lx: number, x: number, y: number) {
  p.move(lx, 0);
  if (Math.abs(lx - x) < 1) {
    p.line(x, y);
  } else {
    p.cubic(lx, y * 0.55, x, y * 0.35, x, y);
  }
}

function exit(p: Path, lx: number, h: number) {
  const [x, y] = p.last;
  if (Math.abs(lx - x) < 1) {
    p.line(lx, h);
  } else {
    const dy = h - y;
    p.cubic(x, y + dy * 0.6, lx, h - dy * 0.55, lx, h);
  }
}

function circle(cx: number, cy: number, r: number) {
  const p = new Path();
  p.arc(cx, cy, r, -Math.PI / 2, Math.PI * 1.5);
  return p.pts;
}

// ---------------------------------------------------------------------------

/** Something beside the line for it to reach out to: where it is, and how far along the branch runs. */
export type Row = { y: number; near: number; far: number };

/** Half the height of the way round a break. */
const SCAR = 62;

export function rail(w: number, h: number, lx: number, rows: readonly Row[] = [], scars: readonly number[] = []): Figure {
  const p = new Path().move(lx, 0);
  const polys: Poly[] = [];
  // On phones the line runs down the screen's edge, so it can only go round on the inside.
  const roomy = joined(w, lx);
  const out = roomy ? 25 : -11;
  const gaps = scars.map((y) => ({ y, from: y - SCAR, len: 0 }));
  const twigs = rows.map((row) => ({ ...row, from: Math.max(0, row.y - 46), len: 0 }));
  // Top to bottom, noting how far along the line each thing starts.
  for (const stop of [...gaps, ...twigs].sort((a, b) => a.from - b.from)) {
    if (stop.from > p.last[1]) p.line(lx, stop.from);
    stop.len = p.mark();
    if ("near" in stop) continue;
    const { y } = stop;
    p.cubic(lx, y - SCAR * 0.45, lx + out, y - SCAR * 0.6, lx + out, y).cubic(lx + out, y + SCAR * 0.6, lx, y + SCAR * 0.45, lx, y + SCAR);
  }
  p.line(lx, h);
  const total = p.total();
  polys.push({ pts: p.pts, kind: KIND.main, width: MAIN_WIDTH, trig: 0, speed: 1 });
  for (const { y, near, far, from, len } of twigs) {
    // Leaves the line a little above the row, bends onto it and runs out along it.
    const bend = near < lx ? Math.max(near, lx - 46) : lx;
    const twig = new Path().move(lx, from).cubic(lx, y - (y - from) * 0.35, lx - (lx - bend) * 0.35, y, bend, y).line(far, y);
    polys.push({ pts: twig.pts, kind: KIND.twig, width: 1.1, trig: len / total, speed: total / 260 });
  }
  for (const { y, from, len } of gaps) {
    // Where it ran before: two loose ends that don't conduct any more.
    for (const side of [-1, 1]) {
      const end = new Path().move(lx, y + side * SCAR * 0.72).cubic(lx, y + side * SCAR * 0.5, lx, y + side * 22, lx - side * 5, y + side * 12);
      polys.push({ pts: end.pts, kind: KIND.frame, width: 2.6, trig: 0, speed: 1 });
    }
    // Finer fibres take the long way. They part from the line a little below the scar's top and join it a little above the end, so the light doesn't double up there.
    for (const reach of roomy ? [-24, -36] : [-17]) {
      const side = Math.sign(reach) * 2;
      const f = new Path().move(lx + side, from + 9).cubic(lx + side * 3, y - SCAR * 0.5, lx + reach, y - SCAR * 0.6, lx + reach, y).cubic(lx + reach, y + SCAR * 0.6, lx + side * 3, y + SCAR * 0.5, lx + side, y + SCAR - 9);
      polys.push({ pts: f.pts, kind: KIND.strand, width: 1, trig: len / total, speed: total / f.total() });
    }
  }
  return {
    polys,
    uEntry: 0,
    uExit: 1,
    anchors: {},
  };
}

/**
 * The line through Clinx. On desktop it takes in the lines that came down from
 * the servers, and below the table its row rules close up into the nerve's first levels.
 * `above` and `below` are the empty space either side of the table.
 */
export function clinx(w: number, h: number, lx: number, above: number, below: number, rows: readonly Row[]): Figure {
  // On phones it runs beside the table, and reaches in at the row to check.
  const fig = rail(w, h, lx, joined(w, lx) ? [] : rows);
  if (!joined(w, lx)) return fig;
  const meet = above * 0.82;
  for (const side of passes(w, lx) ? [-1, 1] : []) {
    for (const i of [0, 1]) {
      const x = lx + side * passing(w, i);
      const p = new Path().move(x, 0).cubic(x, meet * 0.55, lx, meet * 0.3, lx, meet);
      fig.polys.push({ pts: p.pts, kind: KIND.strand, width: 1, trig: 0, speed: h / meet });
    }
  }
  const room = Math.max(0, below - 28);
  const count = Math.min(9, Math.floor(room / 9));
  for (let k = 0; k < count; k++) {
    const t = k / Math.max(1, count - 1);
    // Rows get closer together and shorter on the way down.
    const y = h - room * (1 - t) ** 1.5 - 5;
    const half = LEVEL_HALF + (w * 0.4 - LEVEL_HALF) * (1 - t) ** 2.4;
    for (const side of [-1, 1]) {
      fig.polys.push({ pts: new Path().move(lx, y).line(lx + side * half, y).pts, kind: KIND.twig, width: 1, trig: y / h, speed: h / 90 });
    }
  }
  return fig;
}

/** Half the width of the short rows that lead into the nerve. Its labels start just outside this. */
const LEVEL_HALF = 11;

/** The hero cable's curve, from its far end down into the line. */
export function hero(w: number, h: number, lx: number, phone: boolean) {
  // Phones: it falls from behind the name, past the right of the words, and bends through the empty middle of the screen.
  if (phone) return [[0.95 * w, -0.05 * h], [-0.3 * w, 0.95 * h], [lx, 0.7 * h], [lx, h]];
  return [[-0.08 * w, 0.73 * h], [0.36 * w, 0.63 * h], [lx, 0.26 * h], [lx, h]];
}

/**
 * The ending: the hero cable turned around. The curve runs from the far end,
 * off the page, back to the line, so the same shader can draw both.
 * `edge` is the right edge of the window.
 */
export function ending(w: number, h: number, lx: number, edge: number, phone: boolean) {
  if (phone) {
    // Below the links, in the space the section leaves for it (see Contact).
    const s = Math.min(480, Math.max(320, w * 0.6));
    const y = h - s;
    return { points: [[-0.14 * w, y + s * 0.42], [0.3 * w, y + s * 0.62], [lx, y + s * 1.02], [lx, y]], radius: s * 0.13 };
  }
  const y = h * 0.1;
  const s = h * 0.8;
  const out = edge - lx;
  return {
    points: [[edge + 90, y + s * 0.34], [lx + out * 0.42, y + s * 0.62], [lx, y + s * 1.05], [lx, y]],
    radius: Math.min(84, out * 0.17),
  };
}

// ---------------------------------------------------------------------------
// 02 The nerve: a spinal cord with the 28 ISNCSCI sensory levels.

export const LEVELS = [
  "C2", "C3", "C4", "C5", "C6", "C7", "C8",
  "T1", "T2", "T3", "T4", "T5", "T6", "T7", "T8", "T9", "T10", "T11", "T12",
  "L1", "L2", "L3", "L4", "L5",
  "S1", "S2", "S3", "S4-5",
];

export function spine(w: number, h: number, lx: number): Figure {
  const cx = w * 0.5;
  const gathers = joined(w, lx);
  // On phones the controls sit in the space above, on the side the line doesn't come in from.
  const yTop = gathers ? h * 0.13 : Math.max(h * 0.23, 196);
  const yBot = h * 0.8;
  const main = new Path();
  if (gathers) enter(main, lx, cx, yTop - 18);
  else main.move(lx, 0).cubic(lx, (yTop - 18) * 0.8, cx, (yTop - 18) * 0.7, cx, yTop - 18);

  const levelYs = LEVELS.map((_, i) => yTop + ((i + 0.5) / LEVELS.length) * (yBot - yTop));
  const levelLen: number[] = [];
  for (const y of levelYs) {
    main.line(cx, y);
    levelLen.push(main.mark());
  }
  main.line(cx, yBot + 14);
  const exitStart = main.mark();
  exit(main, lx, h);
  const total = main.total();
  const uAt = (l: number) => l / total;

  const polys: Poly[] = [{ pts: main.pts, kind: KIND.main, width: MAIN_WIDTH, trig: 0, speed: 1 }];
  const reach = Math.min(w * 0.42, 340);
  const levels: Level[] = [];

  if (gathers) {
    // The last of the rows from Clinx, down to the first level.
    for (let y = 9; y < yTop - 8; y += 14) {
      for (const side of [-1, 1]) {
        polys.push({ pts: new Path().move(cx, y).line(cx + side * LEVEL_HALF, y).pts, kind: KIND.twig, width: 1, trig: y / total, speed: total / 60 });
      }
    }
  }

  LEVELS.forEach((label, i) => {
    const y = levelYs[i];
    const u = uAt(levelLen[i]);
    levels.push({ label, x: cx, y, u });

    // Region shapes the roots: arms (C5-T1) reach wide, ribs run level,
    // lumbar and sacral roots fall steeply into the cauda equina.
    let angle: number;
    let len: number;
    if (i < 7) {
      const k = i / 6;
      angle = 0.12 + 0.3 * k;
      len = reach * (0.55 + 0.45 * Math.sin(Math.min(1, (i + 1) / 5) * Math.PI * 0.5));
    } else if (i < 19) {
      const k = (i - 7) / 11;
      angle = 0.38 + 0.18 * k;
      len = reach * (0.62 - 0.12 * k);
    } else {
      // Lumbar and sacral roots run down beside the cord before fanning out.
      const k = (i - 19) / 8;
      angle = 1.22 + 0.22 * k;
      len = (h * 0.975 - y) / Math.sin(angle);
    }

    const rootSpeed = 22;
    for (const side of [-1, 1] as const) {
      if (gathers && i >= 24) {
        // The sacral roots flare, then draw in to the two strands that leave with the line.
        const k = (i - 24) / 3;
        const flare = reach * (0.3 - 0.17 * k);
        const strand = new Path().move(cx + side * 1.5, y);
        strand.cubic(cx + side * 6, y + (h - y) * 0.3, cx + side * flare, y + (h - y) * 0.42, cx + side * flare * 0.86, y + (h - y) * 0.62);
        strand.cubic(cx + side * flare * 0.72, y + (h - y) * 0.82, cx + side * JOIN, h - (h - y) * 0.14, cx + side * JOIN, h);
        // In step with the line, so all the tips reach the join together.
        polys.push({ pts: strand.pts, kind: KIND.strand, width: 1, trig: u, speed: 1 / (1 - u) });
        continue;
      }
      const ex = cx + side * Math.cos(angle) * len;
      const ey = y + Math.sin(angle) * len;
      const root = new Path().move(cx + side * 1.5, y);
      if (i < 19) root.quad(cx + side * len * 0.42, y + len * 0.04, ex, ey);
      else root.cubic(cx + side * 4, y + len * 0.35, cx + side * 8, y + len * 0.6, ex, ey);
      // Each root leaves the cord towards the viewer; its partner leaves away from it.
      const depth = i < 19 ? len * 0.42 : Math.sin(i * 2.4 + side) * len * 0.12;
      const curve = (pts: number[], end: number) => {
        const last = pts.length / 2 - 1;
        return Array.from({ length: last + 1 }, (_, k) => end * Math.sin(((k / last) * Math.PI) / 2));
      };
      polys.push({ pts: root.pts, z: curve(root.pts, depth), turn: true, kind: KIND.branch, width: i < 19 ? 1.1 : 0.95, trig: u, speed: rootSpeed });
      if (i < 19) {
        const back = new Path().move(cx + side * 1.5, y).quad(cx + side * len * 0.34, y + len * 0.02, cx + side * Math.cos(angle) * len * 0.8, y + Math.sin(angle) * len * 0.7);
        polys.push({ pts: back.pts, z: curve(back.pts, -len * 0.5), turn: true, kind: KIND.branch, width: 0.8, trig: u, speed: rootSpeed });
      }

      // One twig per root, forking off two thirds of the way out.
      const n = root.pts.length / 2;
      const fi = Math.floor(n * 0.62);
      const fx = root.pts[fi * 2];
      const fy = root.pts[fi * 2 + 1];
      const tx = root.pts[fi * 2 + 2] - fx;
      const ty = root.pts[fi * 2 + 3] - fy;
      const tl = Math.hypot(tx, ty) || 1;
      const spread = side * (i < 19 ? 0.32 : -0.12);
      const dx = (tx / tl) * Math.cos(spread) - (ty / tl) * Math.sin(spread);
      const dy = (tx / tl) * Math.sin(spread) + (ty / tl) * Math.cos(spread);
      const tlen = len * (i < 19 ? 0.16 : 0.12);
      const twig = new Path().move(fx, fy).quad(fx + dx * tlen * 0.6, fy + dy * tlen * 0.4, fx + dx * tlen, fy + dy * tlen);
      const twigZ = depth * Math.sin((0.62 * Math.PI) / 2);
      polys.push({ pts: twig.pts, z: twig.pts.filter((_, k) => k % 2 === 0).map(() => twigZ), turn: true, kind: KIND.branch, width: 0.75, trig: u + 0.6 / rootSpeed, speed: rootSpeed * 1.4 });
    }

    // A vertebra: a ring around the cord, wider towards the lower back.
    const r = i < 24 ? 8 + (i / 23) * 9 : 7;
    const ring: number[] = [];
    const ringZ: number[] = [];
    for (let k = 0; k <= 28; k++) {
      const a = (k / 28) * Math.PI * 2;
      ring.push(cx + Math.cos(a) * r, y);
      ringZ.push(Math.sin(a) * r);
    }
    polys.push({ pts: ring, z: ringZ, turn: true, kind: KIND.branch, width: 0.9, trig: u, speed: 30 });
  });

  return {
    polys,
    uEntry: uAt(levelLen[0]) * 0.9,
    uExit: uAt(exitStart),
    axis: cx,
    anchors: { levels },
  };
}

// ---------------------------------------------------------------------------
// 03 The grid: three conductors strung across a row of poles; one pole is faulty.

/** `broken` is the pole with the split crossarm, or -1 for none. Left out, it's the usual one. */
export function grid(w: number, h: number, lx: number, broken?: number): Figure {
  const crossings = joined(w, lx);
  // Phones get three poles, big enough to see what's wrong with the middle one.
  const count = crossings ? 5 : 3;
  // A pole broken on a wide screen may not exist on a phone: the last one stands in for it.
  const faulty = broken === undefined ? (crossings ? 3 : 1) : Math.min(broken, count - 1);
  const x0 = w * (crossings ? 0.09 : 0.13);
  const x1 = w * (crossings ? 0.91 : 0.85);
  const top = h * (crossings ? 0.38 : 0.34);
  // On phones the caption and the pole's number go underneath, even on a short screen.
  const base = crossings ? h * 0.7 : Math.min(h * 0.65, h - 212);
  const xs = Array.from({ length: count }, (_, k) => x0 + ((x1 - x0) * k) / (count - 1));
  const span = xs[1] - xs[0];
  const arm = Math.min(34, span * 0.26);
  const armY = top + 16;
  const sag = Math.min(span * 0.11, 20);

  const main = new Path();
  main.move(lx, 0);
  main.cubic(lx, top * 0.55, xs[0], top * 0.2, xs[0], top);
  const iFirst = main.pts.length / 2 - 1;
  const poleLen: number[] = [main.mark()];
  for (let k = 0; k < count - 1; k++) {
    const xa = xs[k];
    const xb = xs[k + 1];
    const steps = Math.ceil((xb - xa) / STEP);
    for (let i = 1; i <= steps; i++) {
      const s = i / steps;
      main.line(xa + (xb - xa) * s, top + sag * 4 * s * (1 - s));
    }
    poleLen.push(main.mark());
  }
  const exitStart = main.mark();
  const iLast = main.pts.length / 2 - 1;
  // Down-lead on the last pole, then underground back to the line column.
  const dx = xs[count - 1] + 9;
  main.line(dx, top + 26).line(dx, base);
  main.cubic(dx, base + (h - base) * 0.65, lx, h - (h - base) * 0.6, lx, h);
  const total = main.total();
  const uAt = (l: number) => l / total;

  // Sway only on the spans, scaled by how far each sample is from a pole.
  const spanSway = (pts: number[]) => (i: number) => {
    const x = pts[i * 2];
    if (x < xs[0] || x > xs[count - 1]) return 0;
    let k = 0;
    while (k < count - 2 && x > xs[k + 1]) k++;
    const s = (x - xs[k]) / (xs[k + 1] - xs[k]);
    return 2.6 * 4 * s * (1 - s);
  };

  const polys: Poly[] = [];
  const mainSway = spanSway(main.pts);
  polys.push({
    pts: main.pts,
    kind: KIND.main,
    width: MAIN_WIDTH,
    trig: 0,
    speed: 1,
    // Only the spans between poles move in the wind.
    sway: (i) => (i > iFirst && i < iLast ? mainSway(i) : 0),
  });

  const uFirst = uAt(poleLen[0]);
  const uLast = uAt(poleLen[count - 1]);
  const sideSpeed = 1 / Math.max(0.01, uLast - uFirst);

  for (const side of [-1, 1]) {
    const c = new Path().move(xs[0] + side * arm, armY);
    for (let k = 0; k < count - 1; k++) {
      const xa = xs[k] + side * arm;
      const xb = xs[k + 1] + side * arm;
      const steps = Math.ceil((xb - xa) / STEP);
      for (let i = 1; i <= steps; i++) {
        const s = i / steps;
        c.line(xa + (xb - xa) * s, armY + sag * 4 * s * (1 - s));
      }
    }
    const cs = spanSway(c.pts);
    polys.push({ pts: c.pts, kind: KIND.branch, width: 1, trig: uFirst, speed: sideSpeed, sway: (i) => cs(i) * 1.15 });
  }

  if (crossings) {
    // At the last pole they come down beside the line, and all three leave as one.
    const n = main.pts.length / 2;
    for (const side of [-1, 1]) {
      const pts: number[] = [];
      for (let i = iLast; i < n; i++) {
        const a = Math.max(iLast + 1, i - 1) * 2;
        const b = Math.min(n - 1, Math.max(iLast + 2, i + 1)) * 2;
        const tx = main.pts[b] - main.pts[a];
        const ty = main.pts[b + 1] - main.pts[a + 1];
        const tl = Math.hypot(tx, ty) || 1;
        const down = clamp01((main.pts[i * 2 + 1] - base) / (h - base));
        // Both on the far side of the line, clear of the pole's label.
        const off = -(side < 0 ? 6 : 12) * (1 - down * down * (3 - 2 * down));
        if (main.pts[i * 2 + 1] < top + 60) continue;
        if (!pts.length) pts.push(xs[count - 1] + side * arm, armY);
        pts.push(main.pts[i * 2] + (ty / tl) * off, main.pts[i * 2 + 1] - (tx / tl) * off);
      }
      polys.push({ pts, kind: KIND.strand, width: 0.9, trig: uAt(exitStart), speed: 1 / (1 - uAt(exitStart)) });
    }
    // The other two conductors come down from the nerve beside the line, spreading to the crossarm.
    for (const side of [-1, 1]) {
      const pts: number[] = [];
      for (let i = 0; i <= iFirst; i++) {
        const a = Math.max(0, i - 1) * 2;
        const b = Math.min(iFirst, i + 1) * 2;
        const tx = main.pts[b] - main.pts[a];
        const ty = main.pts[b + 1] - main.pts[a + 1];
        const tl = Math.hypot(tx, ty) || 1;
        const k = i / iFirst;
        const e = k * k * (3 - 2 * k);
        const off = side * (JOIN + (arm - JOIN) * e);
        pts.push(main.pts[i * 2] + (ty / tl) * off, main.pts[i * 2 + 1] - (tx / tl) * off + (armY - top) * e);
      }
      polys.push({ pts, kind: KIND.strand, width: 1, trig: 0, speed: 1 / uFirst });
    }
  }

  const poles: Pole[] = xs.map((x, k) => {
    const u = uAt(poleLen[k]);
    const fault = k === faulty;
    const kind = fault ? KIND.fault : KIND.frame;
    const drawU = Math.max(0, u - 0.08);
    polys.push({ pts: new Path().move(x, top - 4).line(x, base).pts, kind, width: 1.6, trig: drawU, speed: 9 });
    if (fault) {
      // The fault: the crossarm has split at the pole and one side has dropped.
      const drop = (arm + 4) * 0.42;
      polys.push({ pts: new Path().move(x - arm - 4, armY).line(x - 1, armY).pts, kind, width: 1.2, trig: drawU, speed: 9 });
      polys.push({ pts: new Path().move(x + 3, armY + 3).line(x + arm + 2, armY + 3 + drop).pts, kind, width: 1.6, trig: drawU, speed: 9 });
    } else {
      polys.push({ pts: new Path().move(x - arm - 4, armY).line(x + arm + 4, armY).pts, kind, width: 1.2, trig: drawU, speed: 9 });
    }
    polys.push({ pts: new Path().move(x - arm * 0.6, armY).line(x, armY + 22).pts, kind, width: 0.8, trig: drawU, speed: 9 });
    polys.push({ pts: new Path().move(x + arm * 0.6, armY).line(x, armY + 22).pts, kind, width: 0.8, trig: drawU, speed: 9 });
    return { x, top, base, u, fault };
  });

  // Depth: a ridge and a second, smaller line of poles further away.
  const ridge = new Path().move(0, base - h * 0.1);
  ridge.cubic(w * 0.25, base - h * 0.17, w * 0.42, base - h * 0.05, w * 0.62, base - h * 0.11);
  ridge.cubic(w * 0.76, base - h * 0.16, w * 0.9, base - h * 0.12, w, base - h * 0.08);
  polys.push({ pts: ridge.pts, kind: KIND.far, width: 0.8, trig: 0, speed: 1.2 });
  const farY = base - h * 0.105;
  const far = Array.from({ length: 9 }, (_, k) => w * (0.04 + k * 0.115));
  far.forEach((x, k) => {
    const fy = farY - h * 0.075 + Math.sin(k * 1.7) * 3;
    polys.push({ pts: new Path().move(x, fy).line(x, farY + 6).pts, kind: KIND.far, width: 0.9, trig: 0.05 * k, speed: 6 });
    polys.push({ pts: new Path().move(x - 6, fy + 5).line(x + 6, fy + 5).pts, kind: KIND.far, width: 0.8, trig: 0.05 * k, speed: 6 });
    if (k < far.length - 1) {
      const ny = farY - h * 0.075 + Math.sin((k + 1) * 1.7) * 3;
      polys.push({ pts: new Path().move(x, fy).quad((x + far[k + 1]) / 2, Math.max(fy, ny) + 10, far[k + 1], ny).pts, kind: KIND.far, width: 0.6, trig: 0.05 * k, speed: 5 });
    }
  });

  // Ground line.
  polys.push({ pts: new Path().move(w * 0.02, base).line(w * 0.98, base).pts, kind: KIND.frame, width: 0.6, trig: 0, speed: 1.4 });

  return {
    polys,
    uEntry: uFirst,
    uExit: uAt(exitStart),
    anchors: { poles },
    faultU: poles[faulty]?.u,
  };
}

// ---------------------------------------------------------------------------
// 01 The interface: a model at the hub, MCP servers around it. Ticks near
// both ends of each link are the allowlist checks.

export function systems(
  w: number,
  h: number,
  lx: number,
  nodeIds: readonly { id: string; slow?: boolean }[],
): Figure {
  const cx = w * 0.5;
  // The approval panel sits under the figure, so the hub rides high.
  const narrow = w < 560;
  const hy = h * (narrow ? 0.34 : 0.39);
  const hubR = 18;
  // On tablets the servers' names sit outside them, so leave room before the screen's edge.
  const rx = Math.min(w * (narrow ? 0.34 : 0.38), narrow || joined(w, lx) ? 290 : w / 2 - 150);
  // Keep the lowest server above the panel on short screens.
  const ry = Math.max(70, Math.min(h * (narrow ? 0.22 : 0.26), 230, h - hy - 245));

  const main = new Path();
  enter(main, lx, cx, hy - hubR);
  const hubLen = main.mark();
  main.arc(cx, hy, hubR, -Math.PI / 2, Math.PI / 2);
  const afterHub = main.mark();
  exit(main, lx, h);
  const total = main.total();
  const hubU = hubLen / total;
  const exitU = afterHub / total;

  const polys: Poly[] = [{ pts: main.pts, kind: KIND.main, width: MAIN_WIDTH, trig: 0, speed: 1 }];
  polys.push({ pts: circle(cx, hy, hubR), ring: hubR, kind: KIND.branch, width: 1.4, trig: hubU, speed: 6 });
  polys.push({ pts: circle(cx, hy, 6), ring: 6, kind: KIND.branch, width: 2.4, trig: hubU, speed: 10 });

  // Upper right, right, lower right, left, upper left: clear of the line's path.
  const angles = [-0.5, 0.28, 1.12, Math.PI - 0.12, Math.PI + 0.55];
  const linkSpeed = 14;
  const nodes: Node[] = nodeIds.slice(0, angles.length).map((n, i) => {
    const a = angles[i];
    const nx = cx + Math.cos(a) * rx;
    const ny = hy + Math.sin(a) * ry;
    const dx = nx - cx;
    const dy = ny - hy;
    const dl = Math.hypot(dx, dy);
    const ux = dx / dl;
    const uy = dy / dl;
    const sx = cx + ux * (hubR + 6);
    const sy = hy + uy * (hubR + 6);
    const tx = nx - ux * 14;
    const ty = ny - uy * 14;
    const bend = (i % 2 ? 1 : -1) * dl * 0.16;
    const mx = (sx + tx) / 2 - uy * bend;
    const my = (sy + ty) / 2 + ux * bend;
    const link = new Path().move(sx, sy).quad(mx, my, tx, ty);
    const seed = (n.slow ? 10 : 0) + ((i * 0.37) % 1);
    polys.push({ pts: link.pts, kind: KIND.link, width: 1.2, trig: hubU, speed: linkSpeed, seed, id: i });

    // Allowlist checks: a short tick across the link near each end.
    for (const at of [0.14, 0.86]) {
      const k = Math.floor((link.pts.length / 2 - 1) * at);
      const px = link.pts[k * 2];
      const py = link.pts[k * 2 + 1];
      const qx = link.pts[k * 2 + 2] - px;
      const qy = link.pts[k * 2 + 3] - py;
      const ql = Math.hypot(qx, qy) || 1;
      const nxp = -qy / ql;
      const nyp = qx / ql;
      polys.push({
        pts: new Path().move(px - nxp * 6, py - nyp * 6).line(px + nxp * 6, py + nyp * 6).pts,
        kind: KIND.frame,
        width: 1,
        trig: hubU + at / linkSpeed,
        speed: 40,
      });
    }

    const nodeTrig = hubU + 1 / linkSpeed;
    polys.push({ pts: circle(nx, ny, 7), ring: 7, id: i, kind: KIND.branch, width: 1.4, trig: nodeTrig, speed: 160 });
    polys.push({ pts: circle(nx, ny, 2.5), ring: 2.5, id: i, kind: KIND.branch, width: 2.4, trig: nodeTrig, speed: 200 });
    polys.push({ pts: circle(nx, ny, 15), ring: 15, kind: KIND.frame, width: 0.7, trig: nodeTrig - 0.05, speed: 20 });

    if (passes(w, lx)) {
      // Each server's line comes back down. The lowest one joins the main line
      // straight away, the others go round the panel and join it in Clinx.
      const back = new Path().move(nx, ny + 16);
      if (i === 2) back.cubic(nx, ny + 60, cx, ny + 20, cx, Math.min(h, ny + 110));
      else {
        const ex = cx + Math.sign(nx - cx) * passing(w, i === 1 || i === 3 ? 0 : 1);
        back.cubic(nx, ny + (h - ny) * 0.4, ex, ny + (h - ny) * 0.45, ex, h);
      }
      const until = i === 2 ? Math.min(1, exitU + ((ny + 110 - hy) / (h - hy)) * (1 - exitU)) : 1;
      polys.push({ pts: back.pts, kind: KIND.strand, width: 1, trig: nodeTrig, speed: 1 / Math.max(0.05, until - nodeTrig) });
    }

    return { id: n.id, x: nx, y: ny, u: nodeTrig, side: Math.cos(a) >= 0 ? 1 : -1 };
  });

  return {
    polys,
    // Every link is live by the time the figure is in place, so the demo is ready to use.
    uEntry: hubU + 1.1 / linkSpeed,
    uExit: Math.max(exitU, hubU + 0.2),
    anchors: { hub: { x: cx, y: hy, u: hubU }, nodes },
  };
}
