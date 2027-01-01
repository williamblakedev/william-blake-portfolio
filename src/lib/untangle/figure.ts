// What Claude draws: the thing a mess is about, as a few pen strokes. Only
// plain path commands get through, and they're only ever read as points.

export type Figure = { /** What it is, in a word or three. */ thing: string; strokes: string[] };
export type Point = { x: number; y: number };

const MOST = { strokes: 24, points: 90, thing: 40, long: 3000 };
const NEEDS: Record<string, number> = { M: 2, L: 2, C: 6, Q: 4, Z: 0 };
/** How many pieces a curve is cut into. */
const CURVE = 18;

const far = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const long = (line: readonly Point[]) => line.reduce((sum, p, i) => sum + (i ? far(p, line[i - 1]) : 0), 0);

/** One stroke as points, or null if it's anything but a path in the box. */
export function read(d: string): Point[] | null {
  if (!/^\s*M[MLCQZ\d.,\s-]*$/.test(d)) return null;
  const parts = d.match(/[MLCQZ]|-?(?:\d+\.?\d*|\.\d+)/g) ?? [];
  const out: Point[] = [];
  let way = "";
  let count = 0;
  for (let i = 0; i < parts.length; ) {
    if (/[MLCQZ]/.test(parts[i])) {
      way = parts[i++];
      // One pen stroke: it goes down once.
      if (way === "M" && out.length) return null;
      if (way === "Z") {
        if (i < parts.length) return null;
        out.push({ ...out[0] });
        break;
      }
    }
    const n = parts.slice(i, i + NEEDS[way]).map(Number);
    if (n.length < NEEDS[way] || n.some((v) => !(v >= -10 && v <= 110)) || ++count > MOST.points) return null;
    i += NEEDS[way];
    const a = out[out.length - 1];
    if (way === "M" || way === "L") {
      out.push({ x: n[0], y: n[1] });
      way = "L";
    } else
      for (let k = 1; k <= CURVE; k++) {
        const t = k / CURVE;
        const u = 1 - t;
        out.push(
          way === "Q"
            ? { x: u * u * a.x + 2 * u * t * n[0] + t * t * n[2], y: u * u * a.y + 2 * u * t * n[1] + t * t * n[3] }
            : { x: u ** 3 * a.x + 3 * u * u * t * n[0] + 3 * u * t * t * n[2] + t ** 3 * n[4], y: u ** 3 * a.y + 3 * u * u * t * n[1] + 3 * u * t * t * n[3] + t ** 3 * n[5] },
        );
      }
  }
  return out.length > 1 && long(out) > 1 ? out : null;
}

/** Null unless there's a drawing in it worth showing. Strokes that can't be read are left out. */
export function checkFigure(draft: { thing: string; strokes: readonly string[] } | null | undefined): Figure | null {
  if (!draft) return null;
  const thing = draft.thing.trim().replace(/\s+/g, " ");
  if (!thing || thing.length > MOST.thing || !/^[\p{L}\p{M}\p{N}' -]+$/u.test(thing)) return null;
  const strokes = draft.strokes
    .filter((s) => s.length < 1500)
    // Two lines sent as one stroke are two strokes.
    .flatMap((s) => s.match(/M[^M]*/g) ?? [])
    .map((s) => s.trim())
    .filter(read)
    .slice(0, MOST.strokes);
  const all = strokes.flatMap((s) => read(s)!);
  const length = strokes.reduce((sum, s) => sum + long(read(s)!), 0);
  if (length < 120 || length > MOST.long) return null;
  const size = (k: "x" | "y") => Math.max(...all.map((p) => p[k])) - Math.min(...all.map((p) => p[k]));
  return Math.max(size("x"), size("y")) < 35 ? null : { thing, strokes };
}

/** How far a closed shape runs on past its start, for a drawing 1 across. */
export const LAP = 0.022;

/** Thread bends, it doesn't fold: each corner becomes a small curve. A closed shape is joined along its longest side, a little over itself, so the join doesn't show. */
function bent(line: Point[], wide: number, closed: boolean) {
  let p = line.filter((a, i) => !i || far(a, line[i - 1]) > 0.01);
  if (closed) {
    if (far(p[0], p[p.length - 1]) < 0.01) p.pop();
    let long = 0;
    p.forEach((a, i) => {
      if (far(a, p[(i + 1) % p.length]) > far(p[long], p[(long + 1) % p.length])) long = i;
    });
    const a = p[long];
    const b = p[(long + 1) % p.length];
    const mid = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    p = [mid, ...p.slice(long + 1), ...p.slice(0, long + 1), mid];
    // Over itself by this much, round whatever bends there are.
    for (let left = wide * LAP, i = 1; left > 0 && i < p.length; i++) {
      const [c, d] = [p[i - 1], p[i]];
      const f = Math.min(1, left / (far(c, d) || 1));
      p = [...p, { x: c.x + (d.x - c.x) * f, y: c.y + (d.y - c.y) * f }];
      left -= far(c, d);
    }
  }
  const out = [p[0]];
  for (let i = 1; i < p.length - 1; i++) {
    const [a, b, c] = [p[i - 1], p[i], p[i + 1]];
    const [u, v] = [far(a, b), far(b, c)];
    if (!u || !v) continue;
    const r = Math.min(wide * 0.022, u / 2, v / 2);
    const s = { x: b.x + ((a.x - b.x) * r) / u, y: b.y + ((a.y - b.y) * r) / u };
    const e = { x: b.x + ((c.x - b.x) * r) / v, y: b.y + ((c.y - b.y) * r) / v };
    for (let k = 0; k <= 5; k++) {
      const t = k / 5;
      out.push({ x: (1 - t) ** 2 * s.x + 2 * t * (1 - t) * b.x + t * t * e.x, y: (1 - t) ** 2 * s.y + 2 * t * (1 - t) * b.y + t * t * e.y });
    }
  }
  out.push(p[p.length - 1]);
  return out;
}

/** The strokes as points about the middle, 1 across at the widest. Turned so words along them read the right way up where they can. */
export function outline({ strokes }: Figure) {
  const lines = strokes.flatMap((s) => read(s) ?? []).length ? strokes.map((s) => read(s)).filter((l) => l !== null) : [];
  const all = lines.flat();
  const [x0, x1, y0, y1] = [Math.min(...all.map((p) => p.x)), Math.max(...all.map((p) => p.x)), Math.min(...all.map((p) => p.y)), Math.max(...all.map((p) => p.y))];
  const wide = Math.max(x1 - x0, y1 - y0);
  const turned = lines.map((line) => {
    const a = line[0];
    const b = line[line.length - 1];
    // Round a closed shape clockwise, so the words sit on the outside of it. Anything else from left to right.
    const round = far(a, b) < 2;
    const area = line.reduce((sum, p, i) => sum + (i ? line[i - 1].x * p.y - p.x * line[i - 1].y : 0), 0);
    const back = round ? area < 0 : b.x - a.x < -1;
    return bent(back ? [...line].reverse() : line, wide, round).map((p) => ({ x: (p.x - (x0 + x1) / 2) / wide, y: (p.y - (y0 + y1) / 2) / wide }));
  });
  return { lines: turned, closed: lines.map((l) => far(l[0], l[l.length - 1]) < 2), w: (x1 - x0) / wide, h: (y1 - y0) / wide };
}
export type Outline = ReturnType<typeof outline>;
