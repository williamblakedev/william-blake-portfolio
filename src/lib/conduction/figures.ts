// Figures are built in stage-local CSS pixels. Every figure enters at the
// top of its stage and leaves at the bottom at the same x (the line column),
// so stacked stages join into one unbroken line down the page.

export const KIND = { main: 0, frame: 1, link: 2, branch: 4, strand: 6, twig: 7, nerve: 8, skin: 9 } as const;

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
  /** The point the ring starts at, if a line leads into it. */
  ringFrom?: number;
};

export type Level = { label: string; x: number; y: number; u: number };
export type Pole = { x: number; top: number; base: number; u: number; fault: boolean; /** Half the crossarm's length, and its height. */ arm: number; armY: number };
export type Node = { id: string; x: number; y: number; u: number; side: -1 | 1 };

export type Anchors = {
  levels?: Level[];
  /** Half the width of the head above the levels. */
  head?: number;
  poles?: Pole[];
  hub?: { x: number; y: number; u: number };
  nodes?: Node[];
};

export type Figure = {
  polys: Poly[];
  uEntry: number;
  uExit: number;
  anchors: Anchors;
  /** x of the vertical axis that `turn` lines rotate around. */
  axis?: number;
  /** Px of line that stays hot behind the signal, for a figure whose lines sit close together. */
  warm?: number;
  /** The dusk scene: black shapes, the horizon's height and where the light is. */
  bars?: Bar[];
  horizon?: number;
  sun?: [number, number];
};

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
 * The line through Clinx. In the `lead` above the paper it takes in the lines
 * that came down from the servers, then runs on over the report as ink.
 */
export function clinx(w: number, h: number, lx: number, lead: number, rows: readonly Row[]): Figure {
  const fig = rail(w, h, lx, rows);
  // They meet just inside the paper, so there's no end to see.
  const meet = lead + 50;
  for (const side of passes(w, lx) ? [-1, 1] : []) {
    for (const i of [0, 1]) {
      const x = lx + side * passing(w, i);
      const p = new Path().move(x, 0).cubic(x, meet * 0.6, lx, meet * 0.35, lx, meet);
      fig.polys.push({ pts: p.pts, kind: KIND.strand, width: 1, trig: 0, speed: h / meet });
    }
  }
  return fig;
}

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

/**
 * A point on the body, in hundredths of the person's height: out from the
 * middle, down from the crown, and towards the viewer.
 */
type Spot = [number, number, number];

/** On phones the controls end this far down the stage (see Nerve.tsx). */
const CONTROLS = 158;

/** How far down the spine each level leaves it. Neck bones are short, lower back ones tall. */
const SPINE = LEVELS.map((_, i) => {
  if (i < 7) return 9.8 + i * 0.85;
  if (i < 19) return 15.8 + (i - 7) * 1.43;
  if (i < 24) return 33.3 + (i - 19) * 1.9;
  return 42.8 + (i - 24) * 1.35;
});

/** The feet stand a little apart, so the line can leave between them. */
const stand = ([x, y, z]: Spot): Spot => [x + Math.max(0, (y - 57) / 43) * 3, y, z];

/** The body's outline: the head, then from the neck round the arm and leg to the crotch. Measured, not styled. */
const FACE: Spot[] = [[0, 0], [2.7, 0.6], [4.4, 2.7], [4.8, 5.5], [4.7, 8], [3.9, 10.4], [2.3, 12.3], [0, 12.9]].map(([x, y]) => [x, y, 2]);
const EAR: Spot[] = [[4.8, 6.8], [5.5, 6.7], [5.5, 8.3], [4.9, 9.4], [4.5, 9.2]].map(([x, y]) => [x, y, 1]);
const SIDE: Spot[] = (
  [
    [2.9, 11.9], [3, 13.8], [4.2, 15.2], [7, 16.2], [10, 17], [12.6, 18.9], [13.7, 22], [14.5, 24.5], [15.7, 28], [16.4, 31.4], [18, 34.2], [19.6, 38], [20.7, 41.6], [21.9, 44],
    // The hand, thumb outward.
    [23.9, 46], [25.6, 47.9], [25.2, 48.7], [23.7, 48], [23.5, 48.6], [24.7, 50.4], [25.2, 51.8], [24.6, 52.1], [23, 50.2], [23.4, 51.6], [23.5, 53], [22.8, 53.1], [21.9, 50.7], [21.9, 52.2], [21.6, 53], [21, 52.9], [20.7, 50.7], [20.4, 51.9], [19.9, 52.4], [19.4, 52], [19.2, 49.6], [18.3, 46.8], [17.9, 44.6],
    [16.9, 43.4], [15.2, 41.2], [13.8, 38.6], [12.9, 35.6], [12.2, 33.4], [11.4, 31.2], [10.5, 28.8], [9.5, 26.4],
    [8.7, 29], [8.1, 32], [7.5, 34.8], [7.4, 37], [7.8, 40], [8.4, 43.8], [8.7, 48], [8.6, 53.5], [8, 58.4], [7.1, 63.3], [6.1, 67.8], [5.8, 70.6], [6.2, 74.2], [6.7, 78], [6.6, 81], [5.6, 85], [4.4, 89.6], [4, 94.4],
    [5, 96.6], [6.9, 98.4], [7.4, 99.6], [6, 100.2], [4, 99.6], [2.2, 98.4], [0.7, 97.4],
    [0.6, 94.6], [0.8, 90], [0.7, 84], [0.4, 78], [0.6, 74], [0.3, 70.4], [0.3, 66], [0.4, 61], [0, 56.9],
  ] as [number, number][]
).map(([x, y]) => stand([x, y, 1.5]));

// Where the exam tests each level comes from ASIA's Key Sensory Points guide.
const NIPPLES = 26.2;
const BREASTBONE = 30.2;
const NAVEL = 39.1;
const GROIN = 45.2;
/** T3 to T12, down the front of the chest and belly. T7 to T9 split the way from the foot of the breastbone to the navel in quarters. */
const CHEST = [23.9, NIPPLES, (NIPPLES + BREASTBONE) / 2, BREASTBONE, ...[1, 2, 3].map((q) => BREASTBONE + ((NAVEL - BREASTBONE) * q) / 4), NAVEL, (NAVEL + GROIN) / 2, GROIN];
/** Half the width of the trunk at a height, just inside its outline. */
const trunk = (y: number) => 7 + 1.6 * Math.exp(-(((y - 27) / 5.5) ** 2)) + 0.9 * Math.exp(-(((y - 47) / 6) ** 2));

/** How far out the chest is tested: below the middle of the collarbone. */
const MID_CLAVICLE = 4.8;

/** Round from the spine, under a rib, to the front. */
function rib(from: number, to: number): Spot[] {
  const end = Math.PI - Math.asin(MID_CLAVICLE / trunk(to));
  return Array.from({ length: 11 }, (_, k) => {
    const a = (end * (k + 1)) / 11;
    const front = (1 - Math.cos(a)) / (1 - Math.cos(end));
    const y = from + (to - from) * front;
    return [trunk(y) * Math.sin(a), y, 9.5 * front - 2.2 * Math.sin(a)];
  });
}

/**
 * Each level's nerves, right side and left alike. The first of them ends at
 * the point on the skin where the ISNCSCI exam tests that level. The others
 * are side branches. The routes are the main nerves' own, simplified.
 */
function nerves(i: number): Spot[][] {
  const y = SPINE[i];
  // The roots of the arm meet above the collarbone and pass under it into the armpit.
  const arm = (k: number, ...rest: Spot[]): Spot[] => [[1.6, y + (16 - y) * 0.3, 0.3], [5, 16.5 + 0.35 * k, 1.2], [8.6, 18.6 + 0.6 * k, 1.6], ...rest];
  // In front of the hip, down the thigh.
  const femoral = (...rest: Spot[]): Spot[] => [[1.2, y + 1.6, 0.4], [3.2, 45.5, 1.4], [4.5, 51, 3.4], ...rest];
  // Out through the buttock, down the back of the thigh.
  const sciatic = (x: number, ...rest: Spot[]): Spot[] => [[1, y + 1.4, -0.6], [x * 0.7, 50, -2.8], [x, 53.6, -4], ...rest];
  if (i >= 9 && i <= 18) return [rib(y, CHEST[i - 9])];
  switch (LEVELS[i]) {
    case "C2":
      // Behind the ear, and over the back of the scalp. The face is felt through a nerve of the head, not the cord.
      return [[[1.6, 10, -1.6], [3, 9.7, -2.6], [3.7, 8.8, -3]], [[1.2, 9.2, -2.4], [2.4, 6.6, -4], [2.5, 3.8, -4], [1.5, 1.6, -3]]];
    case "C3":
      return [[[1.5, 11.6, 0.2], [2.8, 13.8, 1.4], [MID_CLAVICLE, 16.2, 2.4]], [[1.7, 11.2, 0.4], [3, 11.4, 0.8], [3.7, 10.7, 1]]];
    case "C4":
      return [[[1.8, 12.8, 0], [4.4, 15.4, 0.6], [7, 16.9, 1], [9, 17.8, 1.4]], [[1.8, 13.2, 0.4], [3.8, 16.4, 2], [5.4, 18.8, 3]]];
    case "C5":
      return [arm(0, [11.6, 22, 1.4], [13.7, 26.4, 1.6], [15, 30.4, 2]), [[1.6, 14, 0.3], [5, 16.2, 0.8], [9.6, 18, 0], [12, 20, 0.4], [12.8, 22.6, 1]]];
    case "C6":
      return [arm(1, [11.3, 23, 1.4], [13.4, 28, 1.5], [15.6, 33, 1.8], [18.3, 38, 2], [20.6, 42.4, 2.2], [22.6, 45.4, 2.6], [24.3, 47.1, 3])];
    case "C7":
      return [
        arm(2, [11, 23.8, 1], [13, 29, 0.8], [14.7, 33.4, 1.4], [17.2, 38.4, 1.6], [19.7, 43.2, 2], [21.5, 47.6, 2.4], [22.7, 51.2, 2.8]),
        arm(2, [11.1, 23.6, 1.4], [13.2, 29, 1.4], [15.1, 33.4, 1.8], [17.7, 38.4, 2], [20.2, 43.2, 2.4], [22.6, 47.8, 2.8], [24.5, 51, 3]),
      ];
    case "C8":
      return [
        arm(3, [10.6, 24.6, 0.8], [12.1, 29.4, 0], [13.2, 33.2, 0], [15.4, 38.4, 0.8], [18, 43.6, 1.6], [19.2, 47.6, 2], [19.8, 50.8, 2.4]),
        arm(3, [10.8, 24.4, 1], [12.4, 29.4, 0.6], [13.7, 33.4, 0.8], [16.1, 38.4, 1.2], [18.7, 43.4, 1.8], [20.5, 47.8, 2.2], [21.4, 51.8, 2.6]),
      ];
    case "T1":
      return [arm(4, [10.3, 25.2, 1], [11.5, 29, 1.4], [12.6, 32.4, 2])];
    case "T2":
      return [[[1.8, y + 0.2, -0.6], [5, 19.2, -0.8], [8, 22, 0.2], [10, 24.7, 1.4]]];
    case "L1":
      // Halfway between the points for T12 and L2.
      return [[[1.8, y + 0.8, -0.2], [5.4, 37.4, 0], [8, 42, 1.4], [7.2, 47, 3.6], [4.1, 51.4, 4.6]]];
    case "L2":
      // Halfway from the groin to the inner knee.
      return [femoral([4.3, 54.6, 4], [3.4, 57.5, 4]).map(stand)];
    case "L3":
      return [femoral([4.4, 57, 4], [3.4, 64, 3.6], [1.2, 69.8, 2.8]).map(stand)];
    case "L4":
      return [femoral([4.8, 57, 3.8], [4.2, 64, 3.2], [2, 70.6, 1.8], [1.9, 78, 1.8], [1.8, 86, 1.6], [1.2, 94, 1.8]).map(stand)];
    case "L5":
      return [sciatic(4.3, [4.5, 60, -3.8], [4.4, 67, -2.8], [5.1, 72.6, -0.6], [5.1, 79, 1], [3.8, 88, 1.8], [3, 94.6, 2.2], [4.6, 98.2, 3]).map(stand)];
    case "S1":
      return [sciatic(3.8, [3.9, 60, -4], [3.6, 68, -3.4], [3.6, 77, -3.4], [3.1, 87, -2.8], [3.2, 94, -2.2], [4.3, 97, -1.6]).map(stand)];
    case "S2":
      return [sciatic(3.3, [3.2, 61, -4.2], [3.1, 71.2, -3.6]).map(stand)];
    case "S3":
      return [sciatic(2.7, [2.7, 57.4, -4.4]).map(stand)];
    default:
      return [[[0.6, 49.4, -1.6], [0.9, 53, -3], [0.7, 55.4, -3.4]]];
  }
}

/** `text` is how much larger than usual the reader has set their text. */
export function spine(w: number, h: number, lx: number, text = 1): Figure {
  const cx = w * 0.5;
  const gathers = joined(w, lx);
  // Head to foot. On phones the controls sit above the head, and the line needs room to swing back below the feet.
  const crown = gathers ? Math.max(80, h * 0.1) : CONTROLS * text + 6;
  const tall = Math.min((gathers ? h * 0.975 : h - 44) - crown, (w / 2 - 10) / 0.262);
  const size = tall / 100;
  const main = new Path();
  const neck = crown + SPINE[0] * size - 6;
  if (gathers) enter(main, lx, cx, neck);
  else main.move(lx, 0).cubic(lx, crown * 0.9, cx, crown * 0.45, cx, neck);

  const levelYs = SPINE.map((y) => crown + y * size);
  const levelLen: number[] = [];
  for (const y of levelYs) {
    main.line(cx, y);
    levelLen.push(main.mark());
  }
  main.line(cx, crown + (gathers ? 52 : 86) * size);
  const exitStart = main.mark();
  exit(main, lx, h);
  const total = main.total();
  const uAt = (l: number) => l / total;

  const polys: Poly[] = [{ pts: main.pts, kind: KIND.main, width: MAIN_WIDTH, trig: 0, speed: 1 }];
  const levels: Level[] = [];

  /** A smooth curve through spots on the body, ending in a small ring if it's where a level is tested. */
  const thread = (spots: Spot[], side: -1 | 1, ring = 0) => {
    const pts: number[] = [];
    const z: number[] = [];
    const at = (k: number) => spots[Math.min(spots.length - 1, Math.max(0, k))];
    for (let k = 0; k < spots.length - 1; k++) {
      const [a, b, c, d] = [at(k - 1), at(k), at(k + 1), at(k + 2)];
      const steps = Math.max(3, Math.ceil((Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]) * size) / STEP));
      for (let s = k ? 1 : 0; s <= steps; s++) {
        const t = s / steps;
        const [x, y, depth] = [0, 1, 2].map(
          (n) => 0.5 * (2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t * t * t),
        );
        pts.push(cx + side * x * size, crown + y * size);
        z.push(depth * size);
      }
    }
    const ringFrom = pts.length / 2;
    if (ring) {
      const n = pts.length;
      const [x, y, depth] = [pts[n - 2], pts[n - 1], z[z.length - 1]];
      const from = Math.atan2(pts[n - 3] - y, pts[n - 4] - x);
      for (let k = 0; k <= 14; k++) {
        const a = from + (k / 14) * Math.PI * 2;
        pts.push(x + (Math.cos(a) - Math.cos(from)) * ring, y + (Math.sin(a) - Math.sin(from)) * ring);
        z.push(depth);
      }
    }
    return ring ? { pts, z, ring, ringFrom } : { pts, z };
  };

  for (const side of [-1, 1] as const) {
    for (const part of [FACE, EAR, SIDE]) polys.push({ ...thread(part, side), turn: true, kind: KIND.skin, width: 1, trig: 0, speed: 1 });
  }

  LEVELS.forEach((label, i) => {
    const y = levelYs[i];
    const u = uAt(levelLen[i]);
    levels.push({ label, x: cx, y, u });

    for (const side of [-1, 1] as const) {
      nerves(i).forEach((spots, n) => {
        const line = thread([[0.15, SPINE[i], 0], ...spots], side, n ? 0 : Math.max(2.2, size * 0.42));
        // Slow enough to see it travel, but all the way out before the signal leaves the figure.
        polys.push({ ...line, turn: true, kind: n ? KIND.nerve : KIND.branch, width: n ? 0.85 : 1.15, trig: u, speed: Math.max(11, 1.15 / (1 - u)) });
      });
      if (gathers && i === 27) {
        // Either side of the line, between the feet, and back into it.
        const strand = new Path().move(cx + side * 1.5, y);
        strand.cubic(cx + side * 2, y + (h - y) * 0.6, cx + side * JOIN, y + (h - y) * 0.7, cx, h);
        // In step with the line, so all the tips reach the join together.
        polys.push({ pts: strand.pts, kind: KIND.strand, width: 1, trig: u, speed: 1 / (1 - u) });
      }
    }

    // A vertebra: a ring around the cord, wider towards the lower back.
    const r = (i < 24 ? 0.55 + (i / 23) * 0.6 : 0.6) * size;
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
    // A small body has its nerves so close together that it would go white all over.
    warm: Math.min(70, size * 7),
    anchors: { levels, head: 5.5 * size },
  };
}

// ---------------------------------------------------------------------------
// 03 The grid: a line of poles running away to the horizon at dusk. The page's
// own line comes down the nearest one, and the signal goes off along the wires.

/** A straight black shape against the sky: from x, y, width to x, y, width. */
export type Bar = [number, number, number, number, number, number];

/** Where the poles are seen from. Distances are at the nearest pole, in px; the next ones are `gap` further each. */
export type View = {
  /** x of the nearest pole, and of the point the line runs away to. */
  px: number;
  vx: number;
  /** Eye level, and the top and foot of a pole from there. */
  hy: number;
  ty: number;
  by: number;
  gap: number;
  arm: number;
  drop: number;
  sag: number;
  thick: number;
  /** For the small parts: crossarm, braces and insulators. */
  size: number;
};

/** The home page's view of the line. */
export function sceneOf(w: number, h: number, lx: number, phone: boolean): { view: View; count: number } {
  const hy = h * (phone ? 0.55 : 0.7);
  const ty = h * (phone ? 0.265 : 0.17) - hy;
  return {
    count: phone ? 4 : 6,
    view: {
      // On phones the line runs down the screen's edge, so the first pole stands in from it.
      px: phone ? w * 0.8 : lx,
      vx: phone ? -w * 0.06 : -w * 0.02,
      hy,
      ty,
      by: h * (phone ? 0.1 : 0.2),
      gap: phone ? 0.6 : 0.62,
      arm: phone ? w * 0.13 : Math.min(118, w * 0.066),
      drop: -ty * 0.05,
      sag: -ty * 0.15,
      thick: phone ? 11 : 17,
      size: 1,
    },
  };
}

/** Something `side` across from the poles and `y` from eye level, `k` poles away. */
function seen(v: View, side: number, y: number, k: number): [number, number, number] {
  const s = 1 / (1 + k * v.gap);
  return [v.vx + (v.px - v.vx + side) * s, v.hy + y * s, s];
}

/** A wire hanging between two places along the line. Negative is towards the reader. */
export function wireOf(v: View, side: number, from: number, to: number): { pts: number[]; bars: Bar[] } {
  const y = side ? v.ty + v.drop : v.ty;
  const pts: number[] = [];
  const bars: Bar[] = [];
  const steps = Math.max(10, Math.round(70 / (1 + Math.max(0, from))));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const [x, wy, s] = seen(v, side * v.arm * 0.9, y + v.sag * 4 * t * (1 - t), from + (to - from) * t);
    pts.push(x, wy);
    if (i) bars.push([pts[i * 2 - 2], pts[i * 2 - 1], 2.3 * s, x, wy, 2.3 * s]);
  }
  return { pts, bars };
}

/** The pole `k` places away. */
export function poleBars(v: View, k: number, fault: boolean): Bar[] {
  const [x, top, near] = seen(v, 0, v.ty, k);
  const [, base] = seen(v, 0, v.by, k);
  const s = near * v.size;
  const a = v.arm * near;
  const armY = top + v.drop * 1.9 * near;
  const beam = 9 * s;
  const bars: Bar[] = [[x, top - 10 * near, v.thick * 0.62 * near, x, base + 6 * near, v.thick * near]];
  if (fault) {
    // The crossarm has split at the pole, and one side hangs.
    bars.push([x - a * 1.08, armY, beam, x + 3 * s, armY, beam], [x + 4 * s, armY + 4 * s, beam, x + a * 0.82, armY + a * 0.62, beam]);
    bars.push([x + 2 * s, armY - 7 * s, 3 * s, x + 12 * s, armY + 1 * s, 2 * s]);
  } else {
    bars.push([x - a * 1.08, armY, beam, x + a * 1.08, armY, beam]);
    bars.push([x + a * 0.62, armY, 4 * s, x, armY + a * 0.5, 4 * s]);
  }
  bars.push([x - a * 0.62, armY, 4 * s, x, armY + a * 0.5, 4 * s]);
  // Insulators, holding the wires clear of the wood.
  for (const side of fault ? [-1] : [-1, 1]) bars.push([x + side * a * 0.9, armY, 6 * s, x + side * a * 0.9, top + v.drop * near - 2 * s, 9 * s]);
  return bars;
}

/** `broken` is the pole with the split crossarm, or -1 for none. Left out, it's the second. */
export function grid(w: number, h: number, lx: number, phone: boolean, broken?: number): Figure {
  const wide = !phone;
  const { view, count } = sceneOf(w, h, lx, phone);
  const { px, hy, ty, by, arm, drop } = view;
  const faulty = broken === undefined ? 1 : Math.min(broken, count - 1);

  const main = new Path().move(lx, 0);
  const [, topY] = seen(view, 0, ty, 0);
  const [, baseY] = seen(view, 0, by, 0);
  if (wide) main.line(lx, topY);
  else main.cubic(lx, topY * 0.55, px, topY * 0.45, px, topY);
  const atTop = main.mark();
  if (wide) main.line(px, baseY);
  else {
    // The words start just under the horizon, so the line leaves the pole above them and is at the screen's edge by then.
    const off = topY + (hy - topY) * 0.5;
    const clear = h * 0.575;
    main.line(px, off);
    main.cubic(px, off + (clear - off) * 0.6, lx, off + (clear - off) * 0.45, lx, clear);
  }
  const atBase = main.mark();
  exit(main, lx, h);
  const total = main.total();
  const uTop = atTop / total;
  const uBase = atBase / total;
  const polys: Poly[] = [{ pts: main.pts, kind: KIND.main, width: MAIN_WIDTH, trig: 0, speed: 1 }];
  const bars: Bar[] = [];

  // The wires: from the first pole away to the last, and off past the reader's shoulder.
  const reach = uTop + (uBase - uTop) * 0.92;
  const arrive: number[] = [uTop];
  for (const side of [-1, 0, 1]) {
    const span = (from: number, to: number) => {
      const wire = wireOf(view, side, from, to);
      bars.push(...wire.bars);
      return wire.pts;
    };
    const away: number[] = [];
    const ends: number[] = [];
    for (let k = 0; k < count + 3; k++) {
      const pts = span(k, k + 1);
      away.push(...(away.length ? pts.slice(2) : pts));
      ends.push(away.length / 2 - 1);
    }
    let len = 0;
    const at = [0];
    for (let i = 1; i < away.length / 2; i++) at.push((len += Math.hypot(away[i * 2] - away[i * 2 - 2], away[i * 2 + 1] - away[i * 2 - 1])));
    polys.push({ pts: away, kind: KIND.branch, width: side ? 1.6 : 2, trig: uTop, speed: 1 / (reach - uTop) });
    if (!side) for (let k = 1; k < count; k++) arrive.push(uTop + (at[ends[k - 1]] / len) * (reach - uTop));
    if (wide) polys.push({ pts: span(0, -0.9), kind: KIND.branch, width: 2.2, trig: uTop, speed: 1 / (reach - uTop) });
  }

  const poles: Pole[] = [];
  for (let k = count + 2; k >= 0; k--) {
    const [x, top, s] = seen(view, 0, ty, k);
    const [, base] = seen(view, 0, by, k);
    const fault = k === faulty;
    bars.push(...poleBars(view, k, fault));
    if (k < count) poles[k] = { x, top, base, u: arrive[k], fault, arm: arm * s, armY: top + drop * 1.9 * s };
  }

  return {
    polys,
    uEntry: uTop,
    uExit: uBase,
    anchors: { poles },
    bars,
    horizon: hy,
    sun: [w * (wide ? 0.3 : 0.34), hy * 0.985],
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
  const ry = Math.max(70, Math.min(h * (narrow ? 0.22 : 0.26), 230, h - hy - 325));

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
