// The sunset is photographed. The viewfinder springs out from the nearest pole, the
// whole scene closes in around it, and it ends as the photo on the Top Energy page.
// The poles are drawn again in perspective every frame, so the far ones swing round
// behind the near one rather than being squashed along with a picture.

import { hideCanvas, lens, pose, type Sky } from "./canvas";
import { poleBars, sceneOf, wireOf, type Bar, type View } from "./figures";
import { clamp, ease, fly, REST, smooth, type At, type Box, type Moment, type Scene } from "./flight";

const PATH = "/work/top-energy";
/** The photo's own drawing (LabelPole.tsx): 520 wide, with its pole, crossarm, foot and horizon here. */
const PHOTO = { wide: 520, x: 260, top: 60, arm: 154, half: 190, foot: 590, ground: 530, thick: 52, beam: 26 };
/** When the shutter goes, as a share of the move. */
const CLICK = 0.66;

type Home = At & { view: View; scan: Box; lx: number; count: number; nav: number; phone: boolean };

let sky: Sky | null = null;

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const between = (a: Box, b: Box, t: number): Box => ({ x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), w: mix(a.w, b.w, t), h: mix(a.h, b.h, t) });

function home(): Home | null {
  const stage = document.querySelector("#grid .dusk-stage");
  const line = document.getElementById("line-ref");
  const scan = document.querySelector("#grid .scan");
  if (!stage || !line) return null;
  const rect = stage.getBoundingClientRect();
  const lx = line.getBoundingClientRect().left;
  const phone = window.matchMedia("(max-width: 899px)").matches;
  const { view, count } = sceneOf(rect.width, rect.height, lx - rect.left, phone);
  const s = scan?.getBoundingClientRect();
  const nav = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  const at = { ...view, px: view.px + rect.left, vx: view.vx + rect.left, hy: view.hy + rect.top };
  const near = { x: at.px - view.arm * 1.25, y: at.hy + view.ty - 8, w: view.arm * 2.5, h: view.arm * 1.7 };
  return { rect, view: at, scan: s && s.width > 4 ? { x: s.left, y: s.top, w: s.width, h: s.height } : near, lx, count, nav, phone };
}

function page(): Box | null {
  const r = document.querySelector("main .pole-photo")?.getBoundingClientRect();
  return r ? { x: r.left, y: r.top, w: r.width, h: r.height } : null;
}

/** The same scene through the photo's frame: the near pole is the photo's, and the rest have gone back to the horizon behind it. */
function viewOf(b: Box): View {
  const u = b.w / PHOTO.wide;
  const ty = (PHOTO.top - PHOTO.ground) * u;
  return {
    px: b.x + PHOTO.x * u,
    vx: b.x + PHOTO.x * u,
    hy: b.y + PHOTO.ground * u,
    ty,
    by: (PHOTO.foot - PHOTO.ground) * u,
    gap: 9,
    arm: (PHOTO.half * u) / 1.08,
    drop: ((PHOTO.arm - PHOTO.top) * u) / 1.9,
    sag: -ty * 0.12,
    thick: PHOTO.thick * u,
    size: (PHOTO.beam * u) / 9,
  };
}

const cross = (a: View, b: View, t: number) => Object.fromEntries(Object.keys(a).map((k) => [k, mix(a[k as keyof View], b[k as keyof View], t)])) as View;

/** One black shape for everything against the sky. All wound the same way, or overlaps would cancel out. */
function fill(ctx: CanvasRenderingContext2D, bars: readonly Bar[]) {
  ctx.beginPath();
  for (const [x0, y0, w0, x1, y1, w1] of bars) {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const [nx, ny] = [-(y1 - y0) / l / 2, (x1 - x0) / l / 2];
    ctx.moveTo(x0 + nx * w0, y0 + ny * w0);
    ctx.lineTo(x1 + nx * w1, y1 + ny * w1);
    ctx.lineTo(x1 - nx * w1, y1 - ny * w1);
    ctx.lineTo(x0 - nx * w0, y0 - ny * w0);
    ctx.closePath();
  }
  ctx.fillStyle = "#090806";
  ctx.fill();
}

function corners(ctx: CanvasRenderingContext2D, b: Box, long: number) {
  ctx.beginPath();
  for (const [x, y, sx, sy] of [
    [b.x, b.y, 1, 1],
    [b.x + b.w, b.y, -1, 1],
    [b.x, b.y + b.h, 1, -1],
    [b.x + b.w, b.y + b.h, -1, -1],
  ]) {
    ctx.moveTo(x + sx * long, y);
    ctx.lineTo(x, y);
    ctx.lineTo(x, y + sy * long);
  }
  ctx.stroke();
}

/** What the picture takes up: what can be seen of the scene at one end, and the photo at the other. */
function frame(h: Home, b: Box | null, m: Moment): Box {
  const top = Math.max(h.nav, h.rect.top);
  const full: Box = { x: 0, y: top, w: document.documentElement.clientWidth, h: Math.min(window.innerHeight, h.rect.bottom) - top };
  return b ? between(full, b, ease(Math.min(1, m.p), m.home)) : full;
}

/** Adds the first `share` of a wire to the path, by length. */
function trace(ctx: CanvasRenderingContext2D, pts: readonly number[], share: number) {
  const long = [0];
  for (let i = 2; i < pts.length; i += 2) long.push(long[long.length - 1] + Math.hypot(pts[i] - pts[i - 2], pts[i + 1] - pts[i - 1]));
  const end = long[long.length - 1] * share;
  ctx.moveTo(pts[0], pts[1]);
  for (let i = 1; i < long.length && long[i] <= end; i++) ctx.lineTo(pts[i * 2], pts[i * 2 + 1]);
}

const grow = (b: Box, by: number): Box => ({ x: b.x - by, y: b.y - by, w: b.w + by * 2, h: b.h + by * 2 });

const scene: Scene<Home, Box> = {
  kind: "shot",
  path: PATH,
  solid: true,
  frame,
  ms: [1150, 1050],
  home,
  page,
  leaves(h) {
    const seen = Math.min(h.rect.bottom, window.innerHeight) - Math.max(h.rect.top, h.nav);
    if (seen < h.rect.height * 0.45) return false;
    sky = lens.sky?.() ?? null;
    return !!sky;
  },
  reaches: (h) => h.rect.bottom > h.nav + 80 && h.rect.top < window.innerHeight - 80,
  // On phones the photo is just below the fold, and the scene rises out of there.
  returns: (b) => b.y + b.h > 0 && b.y < window.innerHeight * 1.5,
  ready() {
    const now = lens.sky?.();
    if (now) sky = now;
    return !!now;
  },
  leaving: (toPage) =>
    toPage
      ? [
          { selector: "#grid .dusk-head", over: true },
          { selector: "#grid .dusk-foot", over: true },
        ]
      : [
          { selector: "main .over-grid > :first-child", over: true },
          // The photo itself stays up until the scene behind it is ready to open out.
          { selector: "main .pole-photo", over: true, hold: true },
        ],
  // All of it or none: this covers it until it's the same picture.
  show: (amount) => hideCanvas(amount === 0),
  draw(ctx, h, b, m) {
    const W = document.documentElement.clientWidth;
    const H = window.innerHeight;
    const nav = h?.nav ?? 64;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, nav, W, H - nav);
    ctx.clip();
    if (m.veil) {
      ctx.globalAlpha = h && sky ? 1 : m.alpha;
      ctx.fillStyle = "#0b0a08";
      ctx.fillRect(0, nav, W, H - nav);
      ctx.globalAlpha = 1;
    }
    if (!h || !sky) return ctx.restore();
    const t = Math.min(1, m.p);
    const e = ease(t, m.home);
    const shown = m.alpha * (m.veil ? 1 : 1 - smooth(clamp((m.p - 1) / (REST * 0.8))));
    const win = frame(h, b, m);
    const last = b ? viewOf(b) : h.view;
    const v = cross(h.view, last, e);

    ctx.save();
    ctx.beginPath();
    ctx.rect(win.x, win.y, win.w, win.h);
    ctx.clip();
    ctx.fillStyle = "#0b0a08";
    ctx.fillRect(win.x, win.y, win.w, win.h);
    // Small enough to fit the frame, but never so small that the picture's edge shows.
    const eye = Math.max(1, sky.y);
    const size = b ? Math.max((last.hy - b.y) / eye, (last.px - b.x) / h.view.px, (b.x + b.w - last.px) / (W - h.view.px)) : 1;
    const k = mix(1, size, e);
    ctx.drawImage(sky.picture, v.px - h.view.px * k, v.hy - eye * k, W * k, H * k);

    const bars: Bar[] = [];
    const wires: number[][] = [];
    for (const side of [-1, 0, 1]) {
      const away: number[] = [];
      for (let n = 0; n < h.count + 3; n++) {
        const wire = wireOf(v, side, n, n + 1);
        bars.push(...wire.bars);
        away.push(...(n ? wire.pts.slice(2) : wire.pts));
      }
      wires.push(away);
      if (h.phone) continue;
      // This one comes back over the reader's shoulder, and keeps its distance as the others go.
      const near = wireOf({ ...v, gap: h.view.gap }, side, 0, -0.9);
      bars.push(...near.bars);
      wires.push(near.pts);
    }
    for (let n = h.count + 2; n >= 0; n--) bars.push(...poleBars(v, n, n === pose.pole));
    fill(ctx, bars);

    // The current is as far along as it was on the page, and dies down as this becomes a picture.
    const lit = pose.grid > 0 ? 1 - smooth(clamp(t * 1.5)) : 0;
    if (lit > 0.01) {
      ctx.globalCompositeOperation = "lighter";
      ctx.lineJoin = "round";
      ctx.beginPath();
      for (const pts of wires) trace(ctx, pts, clamp(pose.grid / 0.92));
      // On phones the line comes in from the side, and leaves the pole halfway down (see grid() in figures.ts).
      ctx.moveTo(v.px, h.phone ? v.hy + v.ty : win.y);
      ctx.lineTo(v.px, v.hy + mix(v.ty, h.phone ? v.ty * 0.5 : v.by, clamp(pose.grid)));
      ctx.strokeStyle = "#ff7a2e";
      for (const [width, a] of [[8, 0.2], [2, 0.95]]) {
        ctx.lineWidth = width;
        ctx.globalAlpha = lit * a;
        ctx.stroke();
      }
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = 1;
    }

    // The shutter: a breath of extra light, and it's a photo.
    if (!m.home) {
      const flash = t < CLICK ? smooth(clamp((t - CLICK + 0.06) / 0.06)) : 1 - smooth(clamp((m.p - CLICK) / 0.3));
      if (flash > 0) {
        // More exposure, not a white sheet: the sky burns brighter and the black stays black.
        ctx.globalCompositeOperation = "color-dodge";
        ctx.globalAlpha = flash * 0.55;
        ctx.fillStyle = "#8a7c6c";
        ctx.fillRect(win.x, win.y, win.w, win.h);
        ctx.globalCompositeOperation = "source-over";
      }
    }
    ctx.restore();

    // Faded as one picture at the end. Layer by layer, the black behind would show through.
    if (shown < 1) {
      ctx.globalCompositeOperation = "destination-in";
      ctx.globalAlpha = shown;
      ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = "source-over";
    }

    // The viewfinder: out from the crossarm to the edges, in with them, and a touch tighter as the shutter goes.
    const wide = smooth(clamp(t / 0.34));
    const snap = smooth(clamp((t - CLICK + 0.05) / 0.1));
    const finder = between(h.scan, grow(win, mix(-26, 9, e) - 5 * snap * (1 - clamp((t - CLICK) / 0.2))), wide);
    ctx.globalAlpha = m.alpha * (1 - smooth(clamp((m.p - 0.9) / 0.25)));
    ctx.strokeStyle = "#fff6ea";
    ctx.lineWidth = 2;
    corners(ctx, finder, mix(14, 30, Math.sin(Math.PI * clamp(t / 0.95))));
    ctx.restore();
  },
  done() {
    sky = null;
  },
};

/**
 * The first time a graphics card draws something it has to work out how, and that held up the page
 * change for a tenth of a second. So it's all drawn once beforehand, small and out of sight.
 */
function rehearse() {
  const h = home();
  const canvas = document.createElement("canvas");
  // Much smaller, and browsers would draw it without the graphics card.
  canvas.width = canvas.height = 320;
  const ctx = canvas.getContext("2d");
  if (!h || !ctx || sky) return;
  const picture = document.createElement("canvas");
  picture.width = picture.height = 320;
  picture.getContext("2d")?.fillRect(0, 0, 320, 320);
  const now = pose.grid;
  sky = { picture, y: h.view.hy };
  pose.grid = 0.5;
  ctx.scale(320 / document.documentElement.clientWidth, 320 / window.innerHeight);
  const photo = { x: h.view.px - 200, y: 200, w: 400, h: 480 };
  for (const p of [0, 0.3, CLICK, 1.1]) scene.draw(ctx, h, photo, { p, alpha: p ? 1 : 0.5, home: false, landed: true, veil: false });
  pose.grid = now;
  sky = null;
  // Sends it off without waiting for it.
  void createImageBitmap(canvas).then((x) => x.close(), () => {});
}

/** How long the page has to be still before the rehearsal, which holds up the next frame. */
const STILL_MS = 220;

/** Done once the scene is near and the scrolling has paused, or as someone reaches for the link: most people never get as far as clicking. */
export function prepare() {
  const grid = document.getElementById("grid");
  if (!grid) return;
  let timer = 0;
  const go = () => {
    stop();
    if (grid.isConnected) rehearse();
  };
  const wait = () => {
    clearTimeout(timer);
    timer = window.setTimeout(() => {
      // Gone by without stopping: it can wait until they come back.
      const { top, bottom } = grid.getBoundingClientRect();
      const room = window.innerHeight / 2;
      if (!grid.isConnected || (top < window.innerHeight + room && bottom > -room)) go();
    }, STILL_MS);
  };
  const reach = (e: Event) => {
    if ((e.target as Element).closest(`a[href="${PATH}"]`)) go();
  };
  const reaches = ["pointerover", "focusin"] as const;
  const stop = () => {
    clearTimeout(timer);
    near.disconnect();
    window.removeEventListener("scroll", wait);
    for (const e of reaches) grid.removeEventListener(e, reach);
  };
  const near = new IntersectionObserver(
    ([at]) => {
      if (!at.isIntersecting) return;
      near.disconnect();
      // The photo's sky, so it's there when the scene has become it.
      new Image().src = "/work/dusk.webp";
      window.addEventListener("scroll", wait, { passive: true });
      for (const e of reaches) grid.addEventListener(e, reach, { passive: true });
      wait();
    },
    { rootMargin: "50% 0px" },
  );
  near.observe(grid);
}

export const shoot = (canvas: HTMLCanvasElement, to: string) => fly(canvas, scene, to);
