import { pause } from "@/lib/pause";
import { lens, open, pose } from "./canvas";
import { Break, type BreakState } from "./break";
import { barMesh, Dusk, type Scene } from "./dusk";
import * as F from "./figures";
import { link, Mesh, program, type Program } from "./gl";
import { Glow, type Paper } from "./glow";
import type { Light, Signal } from "./light";
import { NameLight } from "./name";
import { heroFragment, heroVertex, lineFragment, lineVertex } from "./shaders";
import { pluck } from "@/lib/sound";
import { PIECES, type PieceName } from "./pieces";
import { Weave, weaveProgram } from "./weave";

export type StageKind = "hero" | "rail" | "clinx" | "paper" | "spine" | "grid" | "systems" | "ending" | "weave";

export type FrameInfo = { signal: number; visible: boolean; mobile: boolean };

/** Threads that leave the line and make something (pieces.ts). When the state changes, they move to the new shape. */
export type WeaveSpec = { piece: PieceName; state: string; /** Someone picked it, so it's drawn wherever the signal is. */ asked?: boolean };

/** A request travelling along one link: where it is, how bright, and how lit its server is. */
export type Flight = { id: number; at: number; light: number; glow: number };

export type StageHandle = {
  kind: StageKind;
  el: HTMLElement | null;
  /** For figures that stay put on desktop: the tall section whose scroll drives them. */
  section: HTMLElement | null;
  params: { cut: number; flight?: Flight; /** Set to break the hero cable. */ trip?: boolean; /** The grid: which pole is broken, once someone has picked. */ pole?: number; /** The record: which rows are broken. A change redraws its line. */ scars?: string; /** Seconds the figure's own clock has been turned back. */ back?: number };
  weave?: WeaveSpec;
  nodes?: readonly { id: string; slow?: boolean }[];
  onLayout?: (anchors: F.Anchors, size: { w: number; h: number }) => void;
  onFrame?: (f: FrameInfo) => void;
  onBreak?: (state: BreakState) => void;
};

type Live = {
  /** For the two cables this is only the strand of plain line their fibres narrow into. */
  mesh: Mesh | null;
  /** The grid only: its poles and wires, black against the sky. */
  bars?: Mesh;
  /** The element the paper fills. */
  sheet?: HTMLElement | null;
  uniforms: Record<string, number | number[]>;
  w: number;
  h: number;
  lx: number;
  /** The window's right edge, from the stage's left. */
  edge: number;
  fig?: F.Figure;
  signal: number;
  /** Length of the main line, where the signal is along it, and how much line came before, in px. */
  len: number;
  /** The main line's points, and how far along it each one is. */
  path: Measured | null;
  head: number;
  base: number | null;
  /** The grid only: the picked pole this was built for. */
  pole?: number;
  scars?: string;
  /** Goes up each time it's measured again. */
  built: number;
};

/** A weave on the canvas: which stretch of line it grows from, and where it is on that stretch. */
type Woven = { weave: Weave; rail: StageHandle; built: number; x: number; y: number; w: number; h: number; lx: number; phone: boolean; state: string; begun: boolean };

const PAGE = [11 / 255, 10 / 255, 8 / 255] as const;
const COLOURS = { uInk: [0.925, 0.9, 0.855], uAmber: [1.0, 0.478, 0.18], uHot: [1.0, 0.82, 0.62] };
const LINE_ATTRIBUTES = ["position", "aPrev", "aNext", "aA", "aB", "aExtra"];
const HERO_ATTRIBUTES = ["position", "aSeed"];
/** The signal rests at this height on screen. Every figure hands over to the next one here. */
const HEAD_AT = 0.6;
/** Until then it runs this far ahead of the hero, so the cable never meets a dead line. */
const HERO_LEAD = 64;
/** Seconds for the fibres to sweep in when the page opens, and once someone has touched it. */
const SWEEP = 2.1;
const SKIP = 0.3;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);

type Measured = { pts: number[]; at: Float32Array };

function measured(pts: number[]): Measured {
  const at = new Float32Array(pts.length / 2);
  for (let i = 1; i < at.length; i++) {
    at[i] = at[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
  }
  return { pts, at };
}

/** The sample at or before `d` px along a measured line, and how far on to the next one. */
function locate(at: Float32Array, d: number): [number, number, number] {
  let lo = 0;
  let hi = at.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (at[mid] <= d) lo = mid;
    else hi = mid;
  }
  return [lo, hi, clamp01((d - at[lo]) / (at[hi] - at[lo] || 1))];
}

/** The point `d` px along a measured line. */
function pointAt({ pts, at }: Measured, d: number): [number, number] {
  const [lo, hi, k] = locate(at, d);
  return [pts[lo * 2] + (pts[hi * 2] - pts[lo * 2]) * k, pts[lo * 2 + 1] + (pts[hi * 2 + 1] - pts[lo * 2 + 1]) * k];
}

/** Where something in a rail's section is, in the rail's own px. Layout position, not what's on screen: it may still be sliding into place. */
function placed(rail: HTMLElement, el: HTMLElement) {
  let x = -rail.offsetLeft;
  let y = -rail.offsetTop;
  for (let e: HTMLElement | null = el; e && e !== rail.parentElement; e = e.offsetParent as HTMLElement | null) {
    x += e.offsetLeft;
    y += e.offsetTop;
  }
  return { x, y, w: el.offsetWidth, h: el.offsetHeight };
}

/** Everything in this rail's section marked `data-branch`. */
function rowsIn(rail: HTMLElement, lx: number): F.Row[] {
  return [...rail.parentElement!.querySelectorAll<HTMLElement>("[data-branch]")].map((el) => {
    const { x, y, w, h } = placed(rail, el);
    const right = x + w;
    // A photo is met at its edge. A row's rule is followed along its length.
    if (el.dataset.branch === "edge") return { y: y + h / 2, near: right, far: right };
    return { y: y + 0.5, near: Math.min(right, lx - 40), far: x };
  });
}

/** The middle of each row marked `data-scar`, where the line was broken. */
function scarsIn(rail: HTMLElement): number[] {
  return [...rail.parentElement!.querySelectorAll<HTMLElement>("[data-scar]")].map((el) => {
    const { y, h } = placed(rail, el);
    return y + h / 2;
  });
}

/** How far along a line that only ever goes down `y` is. Above or below it, the distance carries on. */
function downTo({ pts, at }: Measured, y: number) {
  const n = at.length - 1;
  if (y <= pts[1]) return y - pts[1];
  if (y >= pts[n * 2 + 1]) return at[n] + y - pts[n * 2 + 1];
  let lo = 0;
  let hi = n;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (pts[mid * 2 + 1] <= y) lo = mid;
    else hi = mid;
  }
  return at[lo] + ((at[hi] - at[lo]) * (y - pts[lo * 2 + 1])) / Math.max(1e-6, pts[hi * 2 + 1] - pts[lo * 2 + 1]);
}

function lineMesh(gl: WebGL2RenderingContext, polys: F.Poly[]) {
  let verts = 0;
  let tris = 0;
  for (const p of polys) {
    const n = p.pts.length / 2;
    if (n < 2) continue;
    verts += n * 2;
    tris += (n - 1) * 2;
  }
  const pos = new Float32Array(verts * 3);
  const prev = new Float32Array(verts * 3);
  const next = new Float32Array(verts * 3);
  const a = new Float32Array(verts * 4);
  const b = new Float32Array(verts * 4);
  const extra = new Float32Array(verts * 4);
  const index = new Uint32Array(tris * 3);

  let v = 0;
  let ix = 0;
  for (const p of polys) {
    const pts = p.pts;
    const n = pts.length / 2;
    if (n < 2) continue;
    const cum = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      cum[i] = cum[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
    }
    const total = cum[n - 1] || 1;
    const base = v;
    for (let i = 0; i < n; i++) {
      const x = pts[i * 2];
      const y = pts[i * 2 + 1];
      const px = i > 0 ? pts[i * 2 - 2] : 2 * x - pts[2];
      const py = i > 0 ? pts[i * 2 - 1] : 2 * y - pts[3];
      const nx = i < n - 1 ? pts[i * 2 + 2] : 2 * x - pts[i * 2 - 2];
      const ny = i < n - 1 ? pts[i * 2 + 3] : 2 * y - pts[i * 2 - 1];
      const z = p.z?.[i] ?? 0;
      const pz = p.z?.[i - 1] ?? z;
      const nz = p.z?.[i + 1] ?? z;
      const u = cum[i] / total;
      const sway = p.sway ? p.sway(i, n) : 0;
      for (const side of [-1, 1]) {
        pos.set([x, y, z], v * 3);
        prev.set([px, py, pz], v * 3);
        next.set([nx, ny, nz], v * 3);
        a.set([side, u, p.trig, p.speed], v * 4);
        b.set([total, p.kind, p.width, sway], v * 4);
        extra.set([p.seed ?? 0, p.turn ? 1 : 0, p.id ?? -1, i >= (p.ringFrom ?? 0) ? (p.ring ?? 0) : 0], v * 4);
        v++;
      }
    }
    for (let i = 0; i < n - 1; i++) {
      const q = base + i * 2;
      index.set([q, q + 1, q + 2, q + 1, q + 3, q + 2], ix);
      ix += 6;
    }
  }

  return new Mesh(
    gl,
    [
      { data: pos, size: 3 },
      { data: prev, size: 3 },
      { data: next, size: 3 },
      { data: a, size: 4 },
      { data: b, size: 4 },
      { data: extra, size: 4 },
    ],
    index,
  );
}

function cableMesh(gl: WebGL2RenderingContext, fibres: number, seg: number) {
  const verts = fibres * (seg + 1) * 2;
  const pos = new Float32Array(verts * 2);
  const seed = new Float32Array(verts * 4);
  const index = new Uint32Array(fibres * seg * 6);
  let v = 0;
  let ix = 0;
  for (let f = 0; f < fibres; f++) {
    const s = [Math.random(), Math.random(), Math.random(), Math.random()];
    const base = v;
    for (let i = 0; i <= seg; i++) {
      for (const side of [-1, 1]) {
        pos[v * 2] = i / seg;
        pos[v * 2 + 1] = side;
        seed.set(s, v * 4);
        v++;
      }
    }
    for (let i = 0; i < seg; i++) {
      const q = base + i * 2;
      index.set([q, q + 1, q + 2, q + 1, q + 3, q + 2], ix);
      ix += 6;
    }
  }
  return new Mesh(
    gl,
    [
      { data: pos, size: 2 },
      { data: seed, size: 4 },
    ],
    index,
  );
}

/** Where a cable gives way to the plain line, as t on its curve. */
const STRAND = 0.7;

/** Points on a cable's curve at each t. */
function along(p: number[][], ts: number[]) {
  return ts.flatMap((t) => {
    const it = 1 - t;
    const k = [it * it * it, 3 * it * it * t, 3 * it * t * t, t * t * t];
    return [0, 1].map((c) => k[0] * p[0][c] + k[1] * p[1][c] + k[2] * p[2][c] + k[3] * p[3][c]);
  });
}

const steps = (from: number, to: number, n: number) => Array.from({ length: n + 1 }, (_, i) => from + ((to - from) * i) / n);
const strand = (pts: number[]): F.Poly => ({ pts, kind: F.KIND.main, width: F.MAIN_WIDTH, trig: 0, speed: 1 });

/** Sends the threads to the state's shape, and says where its words go. */
function aim(h: StageHandle, { piece, state }: WeaveSpec, k: Woven, still: boolean) {
  const { threads, marks } = PIECES[piece].make(state, k.w, k.h, k.lx, k.phone);
  k.weave.aim(threads, still);
  k.state = state;
  h.onLayout?.({ marks }, { w: k.w, h: k.h });
}

export class Engine {
  private gl: WebGL2RenderingContext;
  private lines: Program;
  private cable: Program;
  private threads: Program;
  private woven = new Map<StageHandle, Woven>();
  /** How far the hero's fibres have swept in, 0 to 1, and whether someone is waiting for them. */
  private swept = 0;
  private hurry = false;
  private fibreMesh: Mesh;
  private live = new Map<StageHandle, Live>();
  private raf = 0;
  private disposed = false;
  private t0 = performance.now();
  private size = { w: 0, h: 0, dpr: 0 };
  private mouse = { x: -9999, y: -9999, on: 0, target: 0 };
  private click = { x: -9999, y: -9999, t: -100 };
  /** Something sent down the line: where it set off, in px along the whole of it, and when. */
  private run = { from: 0, t: -100 };
  private fibres: number;
  private segments: number;
  private order: StageHandle[] = [];
  private name = new NameLight();
  private broke: Break;
  /** The piece of line someone took hold of, and how far along it. Its place in the whole can shift as stages come into view. */
  private grip: { l: Live; along: number } | null = null;
  /** Where they took hold. Moving away lets go. */
  private gripAt = { x: 0, y: 0 };
  /** Someone has just broken the line by holding it, so letting go isn't a click on what's underneath. */
  private pulled = false;
  private powerTimer = 0;
  /** The hero cable, for finding the pointer on it: points evenly spaced in t, radius, px per unit of t before the strand, and the strand's length. */
  private wire: { pts: number[]; r: number; rate: number; len: number } | null = null;
  private last = 0;
  private glow: Glow | null = null;
  private dusk: Dusk;
  private scene: Scene | null = null;
  // Slow devices step down: first the glow goes, then the resolution.
  private quality = 2;
  private pace = { last: 0, slow: 0, n: 0 };
  // Same breakpoint as the CSS (which counts the scrollbar), so layout and engine agree.
  private phone = window.matchMedia("(max-width: 899px)");

  constructor(
    private canvas: HTMLCanvasElement,
    private handles: Set<StageHandle>,
    private lineRef: HTMLElement,
    private reduced: boolean,
    private light: Light | null,
  ) {
    const gl = open(canvas);
    if (!gl) throw new Error("WebGL2 is not available");
    this.gl = gl;
    // Show the page colour, not black, until the shaders are ready.
    this.clear();
    gl.enable(gl.CULL_FACE);
    gl.blendFunc(gl.ONE, gl.ONE);
    // Ask before compiling: this waits for the graphics process, which would otherwise be busy with shaders.
    const glows = Glow.supported(gl);
    this.lines = program(gl, lineVertex, lineFragment, LINE_ATTRIBUTES);
    this.cable = program(gl, heroVertex, heroFragment, HERO_ATTRIBUTES);
    this.threads = weaveProgram(gl);
    this.dusk = new Dusk(gl);
    if (glows) this.glow = new Glow(gl);
    this.fibres = this.phone.matches ? 90 : 200;
    this.segments = this.phone.matches ? 160 : 320;
    this.fibreMesh = cableMesh(gl, this.fibres, this.segments);
    window.addEventListener("pointermove", this.onMove, { passive: true });
    this.broke = new Break(reduced, (state) => {
      if (state === "broken" && this.grip) this.pulled = true;
      if (state !== "whole") pluck(state === "broken" ? [0] : [1, 3, 5]);
      for (const h of this.handles) if (h.kind === "hero") h.onBreak?.(state);
    });
    window.addEventListener("pointerdown", this.onDown, { passive: true });
    window.addEventListener("pointerup", this.onUp);
    window.addEventListener("click", this.onClick, true);
    window.addEventListener("pointercancel", this.onUp);
    // The release never arrives if the window or a menu takes over.
    window.addEventListener("blur", this.onUp);
    window.addEventListener("contextmenu", this.onMenu);
    document.documentElement.addEventListener("pointerleave", this.onLeave);
    window.addEventListener("blur", this.onLeave);
    document.fonts.addEventListener("loadingdone", this.onFonts);
    // Something a line reaches for has moved without its stage changing size.
    window.addEventListener("conduction:moved", this.onFonts);
    window.addEventListener("conduction:pulse", this.onPulse);
    for (const e of ["pointerdown", "wheel", "keydown", "touchstart", "scroll"]) window.addEventListener(e, this.onHurry, { passive: true });
  }

  /** Compiles the shaders in the background, then draws, so the first frame doesn't block the page. */
  async start() {
    await link(this.gl, [this.lines, this.cable, this.threads, ...this.dusk.programs, ...(this.glow?.programs ?? [])], () => this.disposed);
    // The first frame is a long one, so it gets its own turn.
    await pause();
    if (this.disposed) return;
    // The clock starts at the first frame, so drop any click made on the old one.
    this.t0 = performance.now();
    this.click.t = -100;
    const loop = () => {
      // Nothing to see while a mess is being untangled over the top.
      if (!("held" in document.documentElement.dataset)) this.frame();
      this.raf = requestAnimationFrame(loop);
    };
    // Only now can the canvas draw the paper, so draw it before the page's own sheet goes.
    loop();
    this.setPaper();
    lens.sky = this.sky;
  }

  /** Copied straight after it's drawn, as the canvas doesn't keep its picture. Then the whole frame again, so the poles never blink. */
  private sky = () => {
    if (this.disposed || !this.scene || this.gl.isContextLost()) return null;
    const { gl, scene } = this;
    const { w, h } = this.size;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(...PAGE, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.dusk.draw(scene, [w, h], this.now(), PAGE, false);
    const copy = document.createElement("canvas");
    // It's all soft, so it doesn't need to be any finer.
    copy.width = w;
    copy.height = h;
    copy.getContext("2d")?.drawImage(this.canvas, 0, 0, w, h);
    this.frame();
    return { picture: copy, y: scene.off[1] + scene.horizon };
  };

  dispose() {
    this.disposed = true;
    if (lens.sky === this.sky) lens.sky = null;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("pointermove", this.onMove);
    window.removeEventListener("pointerdown", this.onDown);
    window.removeEventListener("pointerup", this.onUp);
    window.removeEventListener("click", this.onClick, true);
    window.removeEventListener("pointercancel", this.onUp);
    window.removeEventListener("blur", this.onUp);
    window.removeEventListener("contextmenu", this.onMenu);
    this.onUp();
    this.broke.reset();
    clearTimeout(this.powerTimer);
    delete document.documentElement.dataset.power;
    this.name.dispose();
    document.documentElement.removeEventListener("pointerleave", this.onLeave);
    window.removeEventListener("blur", this.onLeave);
    document.fonts.removeEventListener("loadingdone", this.onFonts);
    window.removeEventListener("conduction:moved", this.onFonts);
    window.removeEventListener("conduction:pulse", this.onPulse);
    for (const e of ["pointerdown", "wheel", "keydown", "touchstart", "scroll"]) window.removeEventListener(e, this.onHurry);
    for (const k of this.woven.values()) k.weave.dispose();
    this.woven.clear();
    for (const l of this.live.values()) {
      l.mesh?.dispose();
      l.bars?.dispose();
    }
    this.live.clear();
    this.fibreMesh.dispose();
    this.light?.dispose();
    this.light = null;
    this.glow?.dispose();
    this.glow = null;
    this.setPaper();
    this.dusk.dispose();
  }

  /** The glow's last pass draws the paper. Without it, the page gives the section a plain background. */
  private setPaper() {
    if (this.glow) document.documentElement.dataset.paper = "gl";
    else delete document.documentElement.dataset.paper;
  }

  private clear() {
    this.gl.clearColor(...PAGE, 1);
    this.gl.clear(this.gl.COLOR_BUFFER_BIT);
  }

  private now() {
    return this.reduced ? 18 : (performance.now() - this.t0) / 1000;
  }

  private onMove = (e: PointerEvent) => {
    if (this.grip && Math.hypot(e.clientX - this.gripAt.x, e.clientY - this.gripAt.y) > 10) this.onUp();
    if (e.pointerType === "touch") return;
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
    this.mouse.target = 1;
  };

  /** Nobody waits for the opening. */
  private onHurry = () => {
    this.hurry = true;
  };

  /** Late fonts can move the rows the lines reach for without resizing the stage, so measure again. */
  private onFonts = () => {
    for (const l of this.live.values()) l.w = -1;
  };

  private onLeave = () => {
    this.mouse.target = 0;
  };

  /** Android asks for a menu half way through a long press, before the line has given. */
  private onMenu = (e: Event) => {
    const touch = (e as PointerEvent).pointerType === "touch";
    if (touch && document.documentElement.classList.contains("is-holding")) e.preventDefault();
    else this.onUp();
  };

  private onUp = () => {
    this.broke.release();
    document.documentElement.classList.remove("is-holding");
  };

  /** Where on the hero cable this is, as t, or null if it's too far off. */
  private onCable(x: number, y: number) {
    if (!this.wire) return null;
    const { pts, r } = this.wire;
    let best = Infinity;
    let at = 0;
    for (let i = 0; i < pts.length; i += 2) {
      const d = Math.hypot(pts[i] - x, pts[i + 1] - y);
      if (d < best) [best, at] = [d, i / (pts.length - 2)];
    }
    // Only where there are still fibres to part.
    return best < Math.max(r * 1.5, 44) ? Math.min(0.56, Math.max(0.14, at)) : null;
  }

  /** The line below the hero, if this is on a stretch the signal has reached. */
  private onLine(x: number, y: number) {
    let best = this.phone.matches ? 18 : 24;
    let found: { l: Live; along: number } | null = null;
    for (const [h, l] of this.live) {
      if (h.kind === "hero" || h.kind === "ending" || !l.path || !h.el) continue;
      const r = h.el.getBoundingClientRect();
      if (y < r.top || y > r.bottom) continue;
      const { pts, at } = l.path;
      const [px, py] = [x - r.left, y - r.top];
      for (let i = 0; i < at.length - 1; i++) {
        const [ax, ay] = [pts[i * 2], pts[i * 2 + 1]];
        const [bx, by] = [pts[i * 2 + 2] - ax, pts[i * 2 + 3] - ay];
        const k = clamp01(((px - ax) * bx + (py - ay) * by) / (bx * bx + by * by || 1));
        const d = Math.hypot(px - ax - bx * k, py - ay - by * k);
        const along = at[i] + (at[i + 1] - at[i]) * k;
        if (d < best && along < l.head) [best, found] = [d, { l, along }];
      }
    }
    return found;
  }

  /** The page loses its colour with the line (globals.css). */
  private setPower(on: boolean) {
    const { dataset } = document.documentElement;
    if (on === (dataset.power !== "out")) return;
    clearTimeout(this.powerTimer);
    dataset.power = on ? "back" : "out";
    if (on) this.powerTimer = window.setTimeout(() => delete dataset.power, 1400);
  }

  /** The page sends something down the line, from level with this height. */
  private onPulse = (e: Event) => {
    if (this.reduced) return;
    const y = (e as CustomEvent<number>).detail;
    for (const h of this.handles) {
      const r = h.kind === "rail" ? h.el?.getBoundingClientRect() : null;
      const base = this.live.get(h)?.base;
      if (r && r.width && y >= r.top && y <= r.bottom && base != null) this.run = { from: base + y - r.top, t: this.now() };
    }
  };

  private onClick = (e: MouseEvent) => {
    // A key press has no detail, and always counts.
    if (this.pulled && e.detail > 0) e.stopPropagation();
    this.pulled = false;
  };

  private onDown = (e: PointerEvent) => {
    // With time frozen the ring would never expand or fade; skip it.
    if (this.reduced) return;
    this.pulled = false;
    const control = (e.target as Element | null)?.closest("a, button, input, select, textarea, label");
    // The line runs down the nearest pole: a tap breaks the pole, and holding on breaks the line.
    if (control && !control.matches(".pole-pick")) return;
    // Nor where something solid covers the line.
    const covered = !!(e.target as Element | null)?.closest(".stage-dock, .over-line");
    for (const h of this.handles) {
      if (h.kind !== "hero" || !h.el) continue;
      const r = h.el.getBoundingClientRect();
      if (e.clientY >= r.top && e.clientY <= r.bottom) {
        this.click = { x: e.clientX, y: e.clientY, t: this.now() };
        const at = e.isPrimary && e.button === 0 && !e.ctrlKey ? this.onCable(e.clientX - r.left, e.clientY - r.top) : null;
        if (at !== null) {
          this.broke.press(at);
          // Holding would otherwise select the words nearby.
          document.documentElement.classList.add("is-holding");
          this.grip = null;
          return;
        }
      }
    }
    const grip = !covered && e.isPrimary && e.button === 0 && !e.ctrlKey ? this.onLine(e.clientX, e.clientY) : null;
    if (!grip || !this.broke.idle) return;
    this.grip = grip;
    this.gripAt = { x: e.clientX, y: e.clientY };
    this.broke.press(0.4, (grip.l.base ?? 0) + grip.along);
    document.documentElement.classList.add("is-holding");
  };

  private create(h: StageHandle): Live {
    const l: Live = { mesh: null, uniforms: {}, w: -1, h: -1, lx: -1, edge: -1, signal: 0, len: 0, path: null, head: 0, base: null, built: 0 };
    this.live.set(h, l);
    return l;
  }

  private build(h: StageHandle, l: Live, w: number, hgt: number, lx: number, edge: number, mobile: boolean) {
    l.built++;
    l.edge = edge;
    l.w = w;
    l.h = hgt;
    l.lx = lx;
    if (h.kind === "hero") {
      const points = F.hero(w, hgt, lx, mobile);
      points.forEach((p, i) => (l.uniforms[`uP${i}`] = p));
      l.uniforms.uR = Math.min(hgt * (mobile ? 0.07 : 0.085), Math.max(84, w * 0.044));
      const lead = strand(along(points, steps(STRAND, 1, 120)));
      l.path = measured(lead.pts);
      l.len = l.path.at[l.path.at.length - 1];
      l.mesh?.dispose();
      l.mesh = lineMesh(this.gl, [lead]);
      // The strand fades in out of the fibres.
      l.uniforms.uLead = [0, 0.8];
      // On phones the cable starts behind the words, so it comes up slowly and is bright once past them.
      l.uniforms.uDawn = mobile ? 0.5 : 0.06;
      const pts = along(points, steps(0, 1, 100));
      const { at } = measured(pts);
      const r = l.uniforms.uR;
      this.wire = { pts, r, rate: at[STRAND * 100] / STRAND, len: l.len };
      this.name.place(h.el!, pts, r * (mobile ? 1.9 : 2.5), mobile ? 0.8 : 0.94, !mobile);
      return;
    }
    if (h.kind === "ending") {
      // It runs down to where the address begins, and its threads write the rest (Contact.tsx).
      const end = h.el!.parentElement!.querySelector<HTMLElement>("[data-weave]");
      const lead = strand(steps(0, end ? placed(h.el!, end).y : hgt, 60).flatMap((y) => [lx, y]));
      l.path = measured(lead.pts);
      l.len = l.path.at[l.path.at.length - 1];
      l.mesh?.dispose();
      l.mesh = lineMesh(this.gl, [lead]);
      return;
    }
    let fig: F.Figure;
    switch (h.kind) {
      case "spine":
        fig = F.spine(w, hgt, lx, parseFloat(getComputedStyle(document.documentElement).fontSize) / 16);
        break;
      case "grid":
        fig = F.grid(w, hgt, lx, mobile, h.params.pole);
        l.pole = h.params.pole;
        break;
      case "systems":
        fig = F.systems(w, hgt, lx, h.nodes ?? []);
        break;
      case "clinx":
        l.sheet = h.el!.parentElement!.querySelector<HTMLElement>("[data-sheet]");
        fig = F.clinx(w, hgt, lx, l.sheet?.offsetTop ?? 200, rowsIn(h.el!, lx));
        break;
      case "paper":
        l.sheet = h.el!.parentElement!.querySelector<HTMLElement>("[data-sheet]");
        fig = F.rail(w, hgt, lx, rowsIn(h.el!, lx));
        break;
      default:
        fig = F.rail(w, hgt, lx, rowsIn(h.el!, lx), scarsIn(h.el!));
        l.scars = h.params.scars;
    }
    l.fig = fig;
    l.path = measured(fig.polys.find((p) => p.kind === F.KIND.main)!.pts);
    l.len = l.path.at[l.path.at.length - 1];
    l.mesh?.dispose();
    l.mesh = lineMesh(this.gl, fig.polys);
    if (fig.bars) {
      l.bars?.dispose();
      l.bars = barMesh(this.gl, fig.bars);
    }
    h.onLayout?.(fig.anchors, { w, h: hgt });
  }

  /** Watch real frame times and step quality down if this device can't keep up. */
  private keepPace() {
    const now = performance.now();
    const dt = now - this.pace.last;
    this.pace.last = now;
    // Ignore the first moments and gaps from a hidden tab.
    if (now - this.t0 < 2500 || dt > 250 || this.quality === 0) return;
    this.pace.n++;
    if (dt > 24) this.pace.slow++;
    if (this.pace.n < 90) return;
    if (this.pace.slow > 45) {
      this.quality--;
      this.glow?.dispose();
      this.glow = null;
      this.setPaper();
    }
    this.pace.n = 0;
    this.pace.slow = 0;
  }

  /** Stages in page order, so the line can be followed from one to the next. */
  private ordered() {
    if (this.order.length !== this.handles.size || !this.order.every((h) => this.handles.has(h))) {
      this.order = [...this.handles].sort((a, b) =>
        a.el && b.el && a.el.compareDocumentPosition(b.el) & Node.DOCUMENT_POSITION_PRECEDING ? 1 : -1,
      );
    }
    return this.order;
  }

  /**
   * Turn each stage's own signal into one position along the whole line, so the
   * tip, its tail and the shimmer carry across the joins between stages.
   */
  private follow(stages: readonly Live[]) {
    for (let i = stages.length - 1; i >= 0; i--) {
      const l = stages[i];
      const next = stages[i + 1];
      if (l.signal >= 1 && next) l.head = l.len + Math.max(0, next.head);
    }
    stages.forEach((l, i) => {
      const prev = stages[i - 1];
      if (prev && l.signal <= 0) l.head = Math.min(0, prev.head - prev.len);
      if (prev && prev.base !== null) l.base = prev.base + prev.len;
      l.base ??= 0;
    });
  }

  /** Where the bright tip is on screen: on the last stage it has reached. */
  private tip(stages: readonly Live[]): Signal | null {
    for (let i = stages.length - 1; i >= 0; i--) {
      const { path, head, len, uniforms } = stages[i];
      if (!path || head <= 0) continue;
      // A cut line stops the signal just short of the gap, as in the shader.
      const cut = (uniforms.uCut as number | undefined) ?? 1;
      const [x, y] = pointAt(path, Math.min(head, len, cut < 0.999 ? cut * len - 8 : len));
      const [left, top] = uniforms.uOff as number[];
      return { x: left + x, y: top + y };
    }
    return null;
  }

  private frame() {
    this.keepPace();
    const { gl } = this;
    const W = document.documentElement.clientWidth;
    const H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality === 0 ? 1.25 : 2);
    if (W !== this.size.w || H !== this.size.h || dpr !== this.size.dpr) {
      this.size = { w: W, h: H, dpr };
      this.canvas.width = Math.floor(W * dpr);
      this.canvas.height = Math.floor(H * dpr);
      this.glow?.resize(this.canvas.width, this.canvas.height);
    }
    const mobile = this.phone.matches;
    const t = this.now();
    const lineX = this.lineRef.getBoundingClientRect().left;
    const clock = performance.now();
    const dt = Math.min(0.1, (clock - this.last) / 1000);
    this.broke.step(dt);
    this.last = clock;
    // With reduced motion the line stays broken until asked, so the page keeps its colour.
    this.setPower(this.reduced || !this.broke.out);
    this.mouse.on += (this.mouse.target - this.mouse.on) * 0.08;

    for (const [h, l] of this.live) {
      if (this.handles.has(h)) continue;
      l.mesh?.dispose();
      l.bars?.dispose();
      this.live.delete(h);
    }

    const shown: Live[] = [];
    const heroes = new Set<Live>();
    let paper: Paper | null = null;
    let scene: Scene | null = null;
    // Read every position first, then let the callbacks write to the page.
    const updates: [StageHandle, FrameInfo][] = [];
    for (const h of this.ordered()) {
      if (!h.el || h.kind === "weave") continue;
      const l = this.live.get(h) ?? this.create(h);
      const r = h.el.getBoundingClientRect();
      if (!(r.bottom > -40 && r.top < H + 40 && r.width > 0 && r.height > 0)) {
        updates.push([h, { signal: l.signal, visible: false, mobile }]);
        continue;
      }
      const lx = lineX - r.left;
      if (Math.abs(r.width - l.w) > 0.5 || Math.abs(r.height - l.h) > 0.5 || Math.abs(lx - l.lx) > 0.5 || Math.abs(W - r.left - l.edge) > 0.5 || h.params.pole !== l.pole || h.params.scars !== l.scars) {
        this.build(h, l, r.width, r.height, lx, W - r.left, mobile);
      }
      const u = l.uniforms;
      u.uOff = [r.left, r.top];

      if (h.kind === "hero") {
        // The words are already there to read. The fibres come in from the far end and become the line.
        this.swept = this.reduced ? 1 : Math.min(1, this.swept + dt / (this.hurry ? SKIP : SWEEP));
        const sweep = 1 - (1 - this.swept) ** 2.2;
        u.uSweep = this.swept < 1 ? sweep * 1.3 : 9;
        u.uTight = Math.max(clamp01(-r.top / r.height), 1 - smooth(this.swept));
        if (h.params.trip) {
          h.params.trip = false;
          this.grip = null;
          this.broke.trip(mobile ? 0.5 : 0.4);
        }
        const b = this.broke;
        u.uBreak = [b.at, b.px === null ? b.cut : 0, b.px === null ? b.splay : 0, (u.uR as number) * (mobile ? 0.72 : 1)];
        this.name.shine(!(b.dark > 0 && b.relit <= 0));
        // Not all the way until it's in, so the line below waits for it.
        l.signal = this.swept < 1 ? 0.99 : 1;
        l.head = this.swept < 1 ? clamp01((sweep * 1.3 - STRAND) / (1.3 - STRAND)) * (l.len + HERO_LEAD) : l.len + HERO_LEAD;
        heroes.add(l);
        shown.push(l);
        updates.push([h, { signal: 1, visible: true, mobile }]);
        continue;
      }

      const at = H * HEAD_AT;
      if (h.kind === "ending") {
        // The page stops scrolling before the line does, so the signal gathers speed to run off its end in time.
        const x = Math.max(0, at - r.top);
        const left = document.documentElement.scrollHeight - H - window.scrollY;
        const run = Math.max(1, (x + left) * 0.97);
        const k = Math.min(1, x / run);
        l.head = Math.min(l.len, k * run + Math.max(0, l.len - run) * k * k);
        l.signal = k >= 1 ? 1 : clamp01(l.head / l.len);
        shown.push(l);
        updates.push([h, { signal: l.signal, visible: true, mobile }]);
        continue;
      }

      const fig = l.fig!;
      const track = (mobile ? h.el.parentElement : h.section)?.getBoundingClientRect();
      let draw = 2;
      let fade = 1;
      if (h.kind === "rail" || h.kind === "clinx" || h.kind === "paper") {
        const before = shown[shown.length - 1];
        const lead = before && heroes.has(before) ? HERO_LEAD : -Infinity;
        // Round a scar the line is longer than the page, and the signal keeps to its height on screen.
        l.head = Math.max(l.scars ? downTo(l.path!, at - r.top) : at - r.top, lead);
        l.signal = clamp01(l.head / l.len);
        if (l.sheet) {
          const s = l.sheet.getBoundingClientRect();
          // The light opens into the sheet once the signal gets there, and all the way before its first words come up.
          const open = this.reduced ? 1 : smooth(clamp01((at - s.top) / (H * (h.kind === "paper" ? 0.12 : 0.14))));
          if (s.top < H && s.bottom > 0) paper = { top: s.top, bottom: s.bottom, line: lineX, flare: Math.min(H * (h.kind === "paper" ? 0.3 : 0.42), W * 0.62), open };
        }
      } else if (track && track.height > r.height + 1) {
        // Pinned while its track scrolls past: the whole section on desktop, a taller box around the figure on phones.
        const s = track;
        const pIn = clamp01((at - s.top) / at);
        const p = clamp01(-s.top / Math.max(1, s.height - H));
        const pOut = clamp01((H - s.bottom) / (H - at));
        // Exactly 1 at the end: a rounding error here would leave a second tip behind.
        l.signal = pOut >= 1 ? 1 : fig.uEntry * pIn + (fig.uExit - fig.uEntry) * p + (1 - fig.uExit) * pOut;
        draw = 1.35 * smooth(clamp01((H - s.top) / (H * 0.9)));
        // On phones it scrolls away above its words, so it stays lit.
        if (!mobile) fade = 1 - 0.85 * smooth(clamp01((H * 0.8 - s.bottom) / (H * 0.6)));
      } else {
        // Phone: the stage is an ordinary block above the text, so the signal
        // comes in from the line above and leaves into the line below.
        l.signal = clamp01((at - r.top) / r.height);
        draw = 1.35 * smooth(clamp01((H - r.top) / (H * 0.7)));
      }
      // A chosen cut lights everything above it straight away, wherever the page has been scrolled to.
      if (h.kind === "spine" && h.params.cut < 0.999 && l.signal > 0) l.signal = Math.max(l.signal, h.params.cut);
      if (h.kind !== "rail" && h.kind !== "clinx" && h.kind !== "paper") l.head = l.signal * l.len;
      u.uSignal = l.signal;
      u.uDraw = this.reduced ? 2 : draw;
      u.uCut = h.params.cut;
      u.uFade = fade;
      if (h.params.back) u.uTime = t - h.params.back;
      if (fig.horizon !== undefined && l.bars) {
        // Dusk goes to night while the signal runs.
        const s = track ?? r;
        const p = clamp01(-s.top / Math.max(1, s.height - H * 0.72));
        pose.grid = (l.signal - fig.uEntry) / (fig.uExit - fig.uEntry);
        pose.pole = h.params.pole ?? 1;
        scene = { bars: l.bars, off: u.uOff, size: [r.width, r.height], horizon: fig.horizon, sun: fig.sun!, night: smooth(p) };
        // The unlit wires are already there, in black.
        u.uInk = [0, 0, 0];
      }
      if (fig.warm !== undefined) u.uWarm = fig.warm;
      if (fig.axis !== undefined) {
        u.uAxis = fig.axis;
        // The figure turns as you scroll through it, and leans a little towards the pointer.
        const lean = this.mouse.on * (this.mouse.x / W - 0.5) * 0.3;
        u.uTurn = this.reduced ? 0.35 : (l.signal - 0.5) * 1.3 + 0.1 * Math.sin(t * 0.4) + lean;
        pose.turn = u.uTurn;
        pose.signal = l.signal;
        pose.cut = h.params.cut;
        u.uOpacity = pose.show;
      }
      const flight = h.params.flight;
      if (flight) u.uFlight = [flight.id, flight.at, flight.light, flight.glow];
      shown.push(l);
      updates.push([h, { signal: l.signal, visible: true, mobile }]);
    }
    this.light?.measure(H);
    this.follow(shown);
    if (this.broke.px !== null && this.grip) this.broke.px = (this.grip.l.base ?? 0) + this.grip.along;
    this.weave(shown, H, lineX, mobile, dt);
    for (const [h, info] of updates) h.onFrame?.(info);
    // The slowest devices go without.
    this.light?.shine(this.quality > 0 && !this.broke.out ? this.tip(shown) : null);

    const draw = () => this.draw(shown, heroes, W, H, t);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    if (this.glow) gl.clearColor(0, 0, 0, 1);
    else gl.clearColor(...PAGE, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    this.scene = scene;
    if (scene) this.dusk.draw(scene, [W, H], t, this.glow ? [0, 0, 0] : PAGE);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    if (this.glow) this.glow.render(draw, this.reduced ? 0 : Math.floor(t * 14) % 64, this.canvas.width, this.canvas.height, dpr, paper);
    else draw();
  }

  /** Moves every weave that's on screen. Each one is placed from its own stretch of line, so there's nothing more to measure as the page scrolls. */
  private weave(shown: readonly Live[], H: number, lineX: number, phone: boolean, dt: number) {
    for (const [h, k] of this.woven) {
      if (this.handles.has(h)) continue;
      k.weave.dispose();
      this.woven.delete(h);
    }
    let made = false;
    for (const h of this.handles) {
      const spec = h.weave;
      if (!spec || !h.el) continue;
      const piece = PIECES[spec.piece];
      let k = this.woven.get(h);
      const rail = k?.rail ?? [...this.handles].find((o) => o.kind !== "weave" && o.el && o.el.parentElement === h.el!.closest("section"));
      const l = rail && this.live.get(rail);
      if (!rail || !l || !shown.includes(l)) {
        h.onFrame?.({ signal: 0, visible: false, mobile: phone });
        continue;
      }
      if (!k || k.phone !== phone) {
        // One a frame: each has a mesh to send.
        if (made) continue;
        made = true;
        k?.weave.dispose();
        k = { weave: new Weave(this.gl, this.threads, piece.points(phone), piece.strands(phone)), rail, built: -1, x: 0, y: 0, w: 0, h: 0, lx: 0, phone, state: "", begun: false };
        this.woven.set(h, k);
      }
      const [left, top] = l.uniforms.uOff as number[];
      if (k.built !== l.built) {
        const { x, y, w, h: tall } = placed(rail.el!, h.el);
        const same = w === k.w && tall === k.h && k.state !== "";
        Object.assign(k, { built: l.built, x, y, w, h: tall, lx: lineX - left - x });
        if (!same) {
          aim(h, spec, k, true);
        }
      }
      if (k.state !== spec.state) {
        // Nothing to watch move if it hasn't been drawn yet.
        aim(h, spec, k, this.reduced || k.weave.front <= 0);
        // Someone has asked for this one.
        if (spec.asked) k.begun = true;
        if (k.begun) pluck(PIECES[spec.piece].notes(spec.state));
      }
      const from = top + k.y;
      // The signal gets here, or the page has no further to go.
      if (this.reduced || (rail.kind === "ending" ? l.signal > 0.985 : from < H * HEAD_AT)) k.begun = true;
      if (k.begun) k.weave.front = this.reduced ? 2 : k.weave.front >= 1 ? 2 : k.weave.front + dt / piece.draw;
      const visible = from < H + 60 && from + k.h > -60;
      if (visible || k.weave.front <= 0) k.weave.step(dt);
      h.onFrame?.({ signal: (H * HEAD_AT - from) / k.h, visible, mobile: phone });
    }
  }

  private draw(shown: readonly Live[], cables: ReadonlySet<Live>, W: number, H: number, t: number) {
    const shared = { uRes: [W, H], uTime: t };
    const { at, px, relit, dark, cut, splay } = this.broke;
    // The dark runs in px from the break: first along the fibres, then the strand, then the page.
    const { rate, len } = this.wire ?? { rate: 1, len: 1 };
    const fibres = px === null ? (STRAND - at) * rate : -px;
    const cableAt = (px: number) => (px < fibres ? at + px / rate : STRAND + ((px - fibres) / len) * (1 - STRAND));
    const out = dark > relit;
    for (const l of shown) {
      if (!cables.has(l)) continue;
      this.cable.use({
        ...COLOURS,
        ...shared,
        ...l.uniforms,
        uOut: out && px === null ? [cableAt(relit), cableAt(dark)] : [0, 0],
        uMouse: [this.mouse.x, this.mouse.y],
        uMouseOn: this.mouse.on,
        uOpacity: 1,
        uClickPos: [this.click.x, this.click.y],
        uClickT: this.click.t,
        uSeg: this.segments,
        uConv: 5 / this.fibres,
      });
      this.fibreMesh.draw();
    }
    // Every line stage shares one program, so set all of its values each time.
    const since = this.now() - this.run.t;
    const rest = { uRun: [this.run.from + since * 760, since < 2.4 ? 1 - smooth(clamp01((since - 1.2) / 1.2)) : 0], uOpacity: 1, uDraw: 2, uSignal: 1, uCut: 1, uFade: 1, uWarm: 70, uAxis: 0, uTurn: 0, uLead: [-1, 0], uOut: out ? [relit - fibres, dark - fibres] : [0, 0], uFlight: [-1, 0, 0, 0], uSnap: px === null ? [0, 0, 0] : [px, cut * 13, splay] };
    for (const l of shown) {
      this.lines.use({ ...COLOURS, ...shared, ...rest, ...l.uniforms, ...(cables.has(l) && this.swept < 1 ? { uInk: COLOURS.uInk.map((c) => c * this.swept ** 4) } : null), uHead: l.head, uBase: l.base ?? 0, uLen: l.len });
      l.mesh?.draw();
    }
    for (const [h, k] of this.woven) {
      const l = this.live.get(k.rail);
      if (!l || !shown.includes(l) || k.weave.front <= 0) continue;
      const [x, y] = l.uniforms.uOff as number[];
      const top = y + k.y;
      if (top > H + 60 || top + k.h < -60) continue;
      // It goes out with the line it hangs from.
      const at = (l.base ?? 0) + k.y + fibres;
      const dim = out && dark > at && relit < at ? 0.12 : 1;
      k.weave.draw({ ...COLOURS, ...shared, uOff: [x + k.x, top], uMouse: [this.mouse.x, this.mouse.y], uMouseOn: this.reduced ? 0 : this.mouse.on, uGain: PIECES[h.weave!.piece].gain(k.phone) * dim });
    }
  }
}
