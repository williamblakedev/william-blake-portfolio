// The body comes apart into the case study's page, and back again. Every line of it
// has somewhere to go: the arms open flat into the rows of scores, the ribs sweep out
// into the facts, the legs close into the page's line and the outline frames the sheet.
// One timeline, so turning back halfway runs it the other way from where it is.

import { pose } from "./canvas";
import { KIND, spine } from "./figures";

const HEALTH = "/work/health-nz";
/** Points along each line: enough for a hand to keep its shape. */
const N = 44;
const TRAVEL = 1050;
const RETURN = 950;
/** How the timeline is shared out: lines set off in turn, each from its root to its tip. */
const LAG = 0.2;
const WHIP = 0.18;
const EACH = 1 - LAG - WHIP;
/** After landing, each line rests and then fades into the one drawn on the page. */
const REST = 0.3;
const SETTLE = 240;

type Role = "arm" | "neck" | "rib" | "leg" | "skin" | "vertebra" | "cord";
type Line = { role: Role; side: -1 | 1; n: number; x: number[]; y: number[]; z: number[]; turn: boolean; lag: number; trig: number; speed: number; base: number };
type Body = { key: string; lines: Line[]; axis: number; top: number; foot: number };
/** From the root to the tip. */
type Place = [number, number, number, number];

const clamp = (t: number) => Math.min(1, Math.max(0, t));
const smooth = (t: number) => t * t * (3 - 2 * t);
/** Gets going quickly and takes its time to settle. */
const ease = (t: number) => 1 - (1 - t ** 1.7) ** 3.4;

let body: Body | null = null;

/** N points spaced evenly along a line. */
function even(pts: number[], z: number[] | undefined) {
  const last = pts.length / 2 - 1;
  const at = [0];
  for (let i = 1; i <= last; i++) at.push(at[i - 1] + Math.hypot(pts[2 * i] - pts[2 * i - 2], pts[2 * i + 1] - pts[2 * i - 1]));
  const out = { x: [] as number[], y: [] as number[], z: [] as number[] };
  for (let n = 0, k = 1; n < N; n++) {
    const d = (n / (N - 1)) * at[last];
    while (k < last && at[k] < d) k++;
    const t = (d - at[k - 1]) / (at[k] - at[k - 1] || 1);
    const mix = (a: number, b: number) => a + (b - a) * t;
    out.x.push(mix(pts[2 * k - 2], pts[2 * k]));
    out.y.push(mix(pts[2 * k - 1], pts[2 * k + 1]));
    out.z.push(mix(z?.[k - 1] ?? 0, z?.[k] ?? 0));
  }
  return out;
}

function stageNow() {
  const stage = document.querySelector("#nerve .stage-sticky");
  const line = document.getElementById("line-ref");
  if (!stage || !line) return null;
  return { rect: stage.getBoundingClientRect(), lx: line.getBoundingClientRect().left };
}

/** The body's lines as the engine lays them out, before it turns them. Kept until the stage changes size. */
function bodyFor(w: number, h: number, lx: number): Body {
  const text = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  const key = [...[w, h, lx].map(Math.round), text].join();
  if (body?.key === key) return body;
  const fig = spine(w, h, lx, text);
  const levels = fig.anchors.levels!;
  const axis = fig.axis!;
  const seen = new Map<string, number>();
  const lines: Line[] = [];
  for (const p of fig.polys) {
    if (p.kind === KIND.strand) continue;
    // A nerve's ring is where it's tested. It would only be a knot at the end of a moving line.
    const pts = p.ringFrom ? p.pts.slice(0, p.ringFrom * 2) : p.pts;
    const level = levels.findIndex((l) => l.u === p.trig);
    const loop = p.kind === KIND.branch && !p.ringFrom;
    const role: Role = p.kind === KIND.main ? "cord" : p.kind === KIND.skin ? "skin" : loop ? "vertebra" : level < 3 ? "neck" : level < 8 ? "arm" : level < 19 ? "rib" : "leg";
    // By its middle: the outline starts and ends at the centre.
    const side = pts[2 * Math.floor(pts.length / 4)] < axis ? -1 : 1;
    const id = role + side;
    const n = role === "arm" ? level - 3 : role === "vertebra" ? level : (seen.get(id) ?? 0);
    seen.set(id, (seen.get(id) ?? 0) + 1);
    const order = { cord: 0, skin: 0, neck: 0.1, arm: n / 9, rib: 0.15 + n / 16, leg: 0.3 + n / 20, vertebra: n / 28 }[role];
    lines.push({ role, side, n, ...even(pts, p.z), turn: !!p.turn, lag: clamp(order) * LAG, trig: p.trig, speed: p.speed, base: NaN });
  }
  const top = levels[0].y;
  return (body = { key, lines, axis, top, foot: levels[27].y * 2 - top });
}

/** The lines already drawn on the case study, where they are on screen. */
function pageNow() {
  const box = (s: string) => [...document.querySelectorAll(s)].map((el) => el.getBoundingClientRect());
  const facts = box(".case-facts > div");
  const line = document.querySelector(".page-line")?.getBoundingClientRect().left;
  if (!facts.length || line === undefined) return null;
  const [sheet] = box(".worksheet");
  const [total] = box(".worksheet-totals");
  const H = window.innerHeight;
  // On phones the sheet is further down, so the facts take all of it.
  return { facts, line, H, sheet: sheet && sheet.top < H * 0.75 && sheet.bottom > 80 ? sheet : null, rows: box(".worksheet-row"), total };
}

type Page = NonNullable<ReturnType<typeof pageNow>>;

function placeOf(l: Line, p: Page): Place {
  const { sheet, facts, rows, total, line, H } = p;
  const rule = (r: DOMRect, from = r.right, to = r.left, y = r.top + 0.5): Place => [from, y, to, y];
  /** Out from the middle, so the two sides make one rule between them. */
  const half = (r: DOMRect, y?: number) => rule(r, (r.left + r.right) / 2, l.side < 0 ? r.left : r.right, y);
  const top = sheet ? sheet.top : H;
  switch (l.role) {
    case "cord":
      return [line, 56, line, top];
    case "vertebra": {
      const y = 70 + ((top - 84) * l.n) / 28;
      return [line, y, line, y + 12];
    }
    case "leg":
      return [line, Math.min(H - 20, sheet ? sheet.bottom : H * 0.5), line, H + 20];
    case "arm":
      return sheet ? half(rows[l.n]) : half(facts[l.n % facts.length]);
    case "neck":
      return sheet ? half(total) : half(facts[0]);
    case "skin": {
      if (!sheet) return half(facts[l.n % facts.length]);
      const x = l.side < 0 ? sheet.left : sheet.right;
      return l.n === 0 ? half(sheet) : l.n === 1 ? half(sheet, sheet.bottom) : [x, sheet.top, x, sheet.bottom];
    }
    case "rib":
      if (l.side < 0 || !sheet) return l.side < 0 ? rule(facts[l.n % facts.length]) : half(facts[l.n % facts.length]);
      return l.n % 2 ? rule(sheet, sheet.left, sheet.right, sheet.bottom) : rule(total, total.left, total.right);
  }
}

const px = new Float32Array(N);
const py = new Float32Array(N);
const bend = new Float32Array(N);
const span = new Float32Array(N);

/** One line, `t` of the way from the body to the page, into px and py. */
function shape(l: Line, b: Body, at: { left: number; top: number; turn: number }, to: Place | null, t: number, home: boolean) {
  const c = Math.cos(at.turn);
  const s = Math.sin(at.turn);
  for (let i = 0; i < N; i++) {
    let x = l.x[i];
    let y = l.y[i];
    if (l.turn) {
      // As the shader turns it: `placed` in shaders.ts.
      const dx = x - b.axis;
      const z = l.z[i] * c - dx * s;
      x = b.axis + (dx * c + l.z[i] * s) / (1 - z / 1500);
      y += z * 0.2;
    }
    px[i] = x + at.left;
    py[i] = y + at.top;
  }
  if (!to || t <= 0) return;
  const when = (i: number) => {
    const k = clamp((t - l.lag - (i / (N - 1)) * WHIP) / EACH);
    // The way home is the same move the other way round, so it has to settle at the body's end.
    return home ? 1 - ease(1 - k) : ease(k);
  };
  const [x0, y0, x1, y1] = to;
  // The outline is too crooked to straighten: it would thrash about.
  if (l.role === "vertebra" || l.role === "cord" || l.role === "skin") {
    for (let i = 0; i < N; i++) {
      const e = when(i);
      const k = i / (N - 1);
      px[i] += (x0 + (x1 - x0) * k - px[i]) * e;
      py[i] += (y0 + (y1 - y0) * k - py[i]) * e;
    }
    return;
  }
  // By bend and length rather than by point, so a limb swings and straightens instead of shrinking across.
  let sum = 0;
  let before = l.base;
  for (let i = 1; i < N; i++) {
    const dx = px[i] - px[i - 1];
    const dy = py[i] - py[i - 1];
    let a = Math.atan2(dy, dx);
    if (!Number.isNaN(before)) a += Math.PI * 2 * Math.round((before - a) / (Math.PI * 2));
    if (i === 1) l.base = a;
    before = a;
    bend[i] = a;
    span[i] = Math.hypot(dx, dy);
    sum += a;
  }
  let way = Math.atan2(y1 - y0, x1 - x0);
  way += Math.PI * 2 * Math.round((sum / (N - 1) - way) / (Math.PI * 2));
  const step = Math.hypot(x1 - x0, y1 - y0) / (N - 1);
  const e0 = when(0);
  px[0] += (x0 - px[0]) * e0;
  py[0] += (y0 - py[0]) * e0;
  for (let i = 1; i < N; i++) {
    const e = when(i);
    const a = bend[i] + (way - bend[i]) * e;
    const d = span[i] + (step - span[i]) * e;
    px[i] = px[i - 1] + Math.cos(a) * d;
    py[i] = py[i - 1] + Math.sin(a) * d;
  }
}

type Ghost = { from: HTMLElement; copy: HTMLElement; rect: DOMRect };

/** A copy of what's leaving, to hold over the new page for a moment so nothing blinks out. */
function ghostOf(selector: string): Ghost[] {
  const el = document.querySelector<HTMLElement>(selector);
  if (!el) return [];
  const copy = el.cloneNode(true) as HTMLElement;
  // As it is now, even if it was still appearing: nothing in the copy plays its entrance again.
  const parts = ".rise, .org, h1, h1 + p, .case-facts > div, .worksheet, .worksheet ~ *, .worksheet-score";
  const was = el.querySelectorAll(parts);
  copy.querySelectorAll<HTMLElement>(parts).forEach((x, i) => {
    x.classList.remove("rise");
    x.style.animation = "none";
    x.style.opacity = getComputedStyle(was[i]).opacity;
  });
  copy.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
  copy.querySelectorAll("script").forEach((x) => x.remove());
  copy.inert = true;
  copy.ariaHidden = "true";
  copy.dataset.ghost = "";
  return [{ from: el, copy, rect: el.getBoundingClientRect() }];
}

/** Under the menu bar, where the original last was. */
function show({ copy, rect: r }: Ghost) {
  Object.assign(copy.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, margin: "0", zIndex: "39", pointerEvents: "none" });
  document.body.append(copy);
  copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-out", fill: "forwards" }).finished.then(() => copy.remove(), () => {});
}

type At = { left: number; top: number; turn: number };
/** Where the body and the page's lines are, or last were: only one of the two pages is there at a time. */
type Going = { to: string; at: At; page: Page | null; landed: boolean; p: number; alpha: number; ghosts: Ghost[]; home: boolean; ending: boolean; since: number };
let going: Going | null = null;
let raf = 0;

function draw(ctx: CanvasRenderingContext2D, b: Body, g: Going) {
  const { p, at, page } = g;
  const dpr = ctx.canvas.width / window.innerWidth;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
  ctx.globalCompositeOperation = "lighter";
  ctx.lineCap = ctx.lineJoin = "round";
  const trace = (from: number, to: number) => {
    ctx.beginPath();
    ctx.moveTo(px[from], py[from]);
    for (let i = from + 1; i <= to; i++) ctx.lineTo(px[i], py[i]);
  };
  for (const l of b.lines) {
    const done = l.lag + WHIP + EACH;
    const shown = g.alpha * (1 - smooth(clamp((p - done) / REST)));
    if (shown < 0.01) continue;
    shape(l, b, at, page && placeOf(l, page), Math.min(1, p), g.home);
    const near = 1 - clamp(p * 3.5);
    // Lines that end up on top of each other would add up to white.
    const many = l.role === "arm" || l.role === "skin" ? 1 : 1 - 0.55 * smooth(clamp((p - l.lag) / (WHIP + EACH)));
    if (l.role === "skin") {
      ctx.strokeStyle = "#ece6da";
      ctx.lineWidth = 1;
      ctx.globalAlpha = shown * (0.26 + 0.4 * clamp(p * 3));
      trace(0, N - 1);
      ctx.stroke();
      continue;
    }
    // What the signal hasn't reached yet lights up as it leaves.
    const reached = Math.min(pose.signal, pose.cut);
    const lit = l.role === "cord" ? 1 : Math.max(1 - near, l.trig > pose.cut ? 0 : clamp((pose.signal - l.trig) * l.speed));
    trace(0, N - 1);
    if (lit < 1 || l.role === "cord") {
      ctx.strokeStyle = "#ece6da";
      ctx.globalAlpha = shown * 0.3 * (l.role === "cord" ? near : 1 - lit);
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    if (l.role === "cord") trace(0, Math.max(1, Math.round(Math.max(1 - near, reached) * (N - 1))));
    ctx.strokeStyle = "#ff7a2e";
    ctx.globalAlpha = shown * lit * many * (0.13 + 0.17 * near);
    ctx.lineWidth = 7 + 2 * near;
    ctx.stroke();
    ctx.globalAlpha = shown * lit * many * (0.85 + 0.15 * near);
    ctx.lineWidth = 1.4 + 0.5 * near;
    ctx.stroke();
    // The signal runs out along each line as it goes.
    const head = ((p - l.lag) / (WHIP + EACH)) * (N + 8);
    if (l.role === "vertebra" || head <= 0 || head >= N + 8) continue;
    const tip = Math.min(N - 1, Math.floor(head));
    const tail = Math.max(0, Math.floor(head) - 8);
    if (tail >= tip) continue;
    ctx.strokeStyle = "#ffd19e";
    trace(tail, tip);
    ctx.globalAlpha = shown * many * 0.22;
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.globalAlpha = shown * many * 0.95;
    ctx.lineWidth = 1.8;
    ctx.stroke();
  }
}

function end(canvas: HTMLCanvasElement) {
  cancelAnimationFrame(raf);
  going?.ghosts.forEach((g) => g.copy.remove());
  going = null;
  pose.show = 1;
  delete canvas.dataset.on;
  // A full-screen canvas is a lot of memory to keep for nothing.
  canvas.width = canvas.height = 1;
}

/** Work out the body ahead of time, so the click doesn't wait for it. */
export function prepare() {
  const now = stageNow();
  if (now) bodyFor(now.rect.width, now.rect.height, now.lx - now.rect.left);
}

export function unfold(canvas: HTMLCanvasElement, to: string) {
  const root = document.documentElement;
  const out = to === HEALTH;
  const stage = stageNow();
  // Turned round before it finished: carry on from here.
  const turned = going && going.to !== to ? going : null;
  const page = pageNow() ?? turned?.page ?? null;
  if (out) {
    if (!stage || root.dataset.gl !== "on") return null;
    const b = bodyFor(stage.rect.width, stage.rect.height, stage.lx - stage.rect.left);
    const [top, foot] = [stage.rect.top + b.top, stage.rect.top + b.foot];
    const seen = Math.min(foot, window.innerHeight) - Math.max(top, 0);
    if (!turned && seen < (foot - top) * 0.3) return null;
  } else if (!page || page.facts[page.facts.length - 1].bottom < 64) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  cancelAnimationFrame(raf);
  going?.ghosts.forEach((g) => g.copy.remove());
  const ghosts = ghostOf(out ? "#nerve .col-text" : "main .over-grid");
  const at = stage ? { left: stage.rect.left, top: stage.rect.top, turn: pose.turn } : (turned?.at ?? { left: 0, top: 0, turn: pose.turn });
  const me: Going = (going = { to, at, page, landed: false, p: turned?.p ?? (out ? 0 : 1.04), alpha: turned?.alpha ?? 0.5, ghosts, home: turned?.home ?? !out, ending: false, since: 0 });
  // Not finer than the eye can follow in motion.
  const dpr = Math.min(window.devicePixelRatio, 1.5);
  const size = () => {
    const [w, h] = [Math.round(window.innerWidth * dpr), Math.round(window.innerHeight * dpr)];
    if (canvas.width !== w || canvas.height !== h) [canvas.width, canvas.height] = [w, h];
  };
  size();
  canvas.dataset.on = "";
  let last = performance.now();
  let waited = 0;
  let pace = 16;

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    // One slow frame holds the motion up rather than making it jump. A slow device just gets fewer of them.
    const gap = Math.max(0, now - last);
    const dt = Math.min(gap, Math.max(34, pace * 1.25));
    pace += (gap - pace) * 0.3;
    last = now;
    const here = stageNow();
    if (here) {
      // Back at home, the browser can take a frame or two to scroll to where it was left.
      const found = out || waited > 400 || (here.rect.bottom > 0 && here.rect.top < window.innerHeight);
      if (found) me.at = { left: here.rect.left, top: here.rect.top, turn: pose.turn };
      bodyFor(here.rect.width, here.rect.height, here.lx - here.rect.left);
    }
    me.page = pageNow() ?? me.page;
    // The page can still be scrolled while the next one loads.
    if (!me.landed) for (const g of me.ghosts) if (g.from.isConnected) g.rect = g.from.getBoundingClientRect();
    if (me.ending) {
      me.alpha -= dt / 140;
      pose.show = 1 - Math.max(0, me.alpha);
    } else if (!me.landed || out) {
      me.alpha = Math.min(1, me.alpha + dt / 90);
      if (me.landed) me.p += dt / TRAVEL;
      if (me.p >= 1 + REST) return end(canvas);
    } else {
      me.alpha = Math.min(1, me.alpha + dt / 90);
      waited += dt;
      const gl = root.dataset.gl;
      // Hold still while the canvas starts. Without one, or with the body out of sight, there's nothing to go back to.
      if (gl === "on") {
        if (!body || me.at.top + body.foot < 64 || me.at.top + body.top > window.innerHeight) me.ending = true;
        else me.p = Math.max(0, me.p - dt / RETURN);
      } else if (gl || waited > 1500) me.ending = true;
      if (me.p === 0) {
        me.since += dt;
        me.alpha = 1 - smooth(clamp(me.since / SETTLE));
        pose.show = smooth(clamp(me.since / (SETTLE * 0.7)));
      }
    }
    if (me.alpha <= 0 || (!out && me.p === 0 && me.since >= SETTLE)) return end(canvas);
    size();
    if (body) draw(ctx, body, me);
  };
  if (body) draw(ctx, body, me);
  raf = requestAnimationFrame(frame);

  return {
    kind: "nerve" as const,
    land() {
      if (going !== me) return;
      me.landed = true;
      // The engine leaves the body out until its lines are back.
      pose.show = out ? 1 : 0;
      me.ghosts.forEach(show);
    },
    /** Called off. It fades, unless another flight picks it up from here. */
    stop() {
      if (going === me) me.ending = true;
    },
  };
}
