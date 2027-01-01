import { TALL, type Reading } from "./net";

// A printed number you can smear like wet ink, and the network that reads it, drawn as what it's really doing:
// one bundle of fibres for every slice of the picture, each as bright as one of the network's own values there.

export type Said = { text: string; sure: number; page: string; byHand: boolean };
type Box = { x: number; y: number; w: number; h: number };
type Fibre = { slice: number; unit: number; x0: number; y0: number; x1: number; y1: number; light: number; to: { x0: number; y0: number; x1: number; y1: number; light: number }; sway: number; speed: number };

const INK = [236, 230, 218];
const HOT = [255, 122, 46];
/** Fibres from each slice of the picture. */
const EACH = 7;
/** Space round the number in the picture the network gets, as a share of the number's height. */
const ROOM = 0.3;
/** How much of the canvas is for the number. The fibres and the reading take the rest. */
const NUMBER = 0.6;
const PRINT_MS = 620;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);

export class Smudge {
  private ctx: CanvasRenderingContext2D;
  private sheet = document.createElement("canvas");
  private sheetCtx = this.sheet.getContext("2d")!;
  private picture: ImageData | null = null;
  private ink = new Float32Array(0);
  /** How much each bit of ink has been moved, which is what makes it glow. */
  private heat = new Float32Array(0);
  private clean = new Float32Array(0);
  private bw = 0;
  private bh = 0;
  /** Buffer px to a CSS px. */
  private scale = 1;
  private w = 0;
  private h = 0;
  private box: Box = { x: 0, y: 0, w: 1, h: 1 };
  private point: [number, number] | null = null;
  private size = 0;
  private worker: Worker | null = null;
  private asked = 0;
  private busy = false;
  private stale = false;
  private reading: Reading | null = null;
  private fibres: Fibre[] = [];
  private glyphs: { c: string; x: number; p: number }[] = [];
  private page = "";
  private printing: { from: number; upTo: number } | null = null;
  private stroke: { path: [number, number][]; last: [number, number]; r: number; from: number; ms: number } | null = null;
  private at: [number, number] | null = null;
  private held = false;
  /** The finger doing the smearing. Any other is ignored. */
  private finger = -1;
  private byHand = false;
  /** Which print this is. An answer about an earlier one is out of date. */
  private run = 0;
  private raf = 0;
  private seen = false;
  private gone = false;
  private then = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private still: boolean,
    private say: (s: Said | null) => void,
  ) {
    this.ctx = canvas.getContext("2d")!;
    // Started now, so the weights are here by the time the number is.
    try {
      this.worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
      this.worker.onerror = () => this.say(null);
    } catch {
      this.say(null);
    }
  }

  /** Lay the page out again for the space there is. Any smudges go, as they were made at another size. */
  resize() {
    const w = this.canvas.clientWidth;
    const h = this.canvas.clientHeight;
    if (!w || !h || (w === this.w && h === this.h)) return;
    this.w = w;
    this.h = h;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    this.canvas.width = Math.round(w * dpr);
    this.canvas.height = Math.round(h * dpr);
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    this.scale = Math.min(dpr, 1100 / w);
    if (this.page) this.print(this.page, true);
  }

  /** Set a number, a column at a time. Not in the wide headline type: the network was never trained on that, and misreads it clean. */
  print(page: string, atOnce = this.still) {
    if (!this.w) this.resize();
    if (!this.w) return;
    this.page = page;
    this.run++;
    this.byHand = false;
    this.stroke = null;
    this.held = false;
    const s = this.scale;
    const bw = (this.bw = Math.round(this.w * s));
    const bh = (this.bh = Math.round(this.h * NUMBER * s));
    this.sheet.width = bw;
    this.sheet.height = bh;
    const c = this.sheetCtx;
    const family = getComputedStyle(this.canvas).fontFamily;
    const font = (px: number) => `600 semi-condensed ${px}px ${family}`;
    c.font = font(200);
    const m = c.measureText(page);
    const inkW = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const inkH = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    const size = (this.size = 200 * Math.min((bw * 0.98) / inkW, bh / (inkH * 1.24)));
    const k = size / 200;
    const tall = inkH * k;
    const room = tall * ROOM;
    // Hard against the left, where the heading is. The room the network wants runs off the edge, where it's blank anyway.
    const x = m.actualBoundingBoxLeft * k;
    const y = (bh - tall) / 2 + m.actualBoundingBoxAscent * k;
    c.clearRect(0, 0, bw, bh);
    c.fillStyle = "#fff";
    c.font = font(size);
    c.fillText(page, x, y);
    const shot = c.getImageData(0, 0, bw, bh).data;
    this.clean = new Float32Array(bw * bh);
    for (let i = 0; i < this.clean.length; i++) this.clean[i] = shot[i * 4 + 3] / 255;
    this.box = { x: -room, y: (bh - tall) / 2 - room, w: inkW * k + 2 * room, h: tall + 2 * room };
    const dot = page.indexOf(".");
    this.point = dot < 0 ? null : [x + c.measureText(page.slice(0, dot)).width + c.measureText(".").width / 2, y - size * 0.07];
    this.picture = c.createImageData(bw, bh);
    this.ink = new Float32Array(bw * bh);
    this.heat = new Float32Array(bw * bh);
    this.fibres = [];
    this.glyphs = [];
    this.reading = null;
    if (atOnce) {
      this.ink.set(this.clean);
      this.printing = null;
    } else this.printing = { from: performance.now(), upTo: 0 };
    this.paint(0, 0, bw, bh);
    this.ask();
    this.wake();
  }

  /** Smear it without a pointer: through the point if there is one, or else across the middle. */
  smear(byHand: boolean) {
    if (this.printing || !this.page) return;
    this.byHand = byHand;
    const u = this.size;
    const [x, y] = this.point ?? [this.box.x + this.box.w * 0.5, this.box.y + this.box.h * 0.3];
    // A flick down and away: the ink goes off the bottom of what the network sees.
    const path: [number, number][] = this.point ? [[x, y - u * 0.16], [x, y], [x + u * 0.02, y + u * 0.5]] : [[x - u * 0.3, y], [x, y + u * 0.2], [x + u * 0.4, y + u * 0.3]];
    const r = u * 0.17;
    if (this.still) {
      for (let i = 1; i < path.length; i++) this.drag(path[i - 1], path[i], r);
      this.ask();
    } else this.stroke = { path, last: path[0], r, from: performance.now(), ms: 900 };
    this.wake();
  }

  show(on: boolean) {
    this.seen = on;
    if (on) this.wake();
    else {
      cancelAnimationFrame(this.raf);
      this.raf = 0;
    }
  }

  private where(e: PointerEvent): [number, number] {
    const r = this.canvas.getBoundingClientRect();
    return [(e.clientX - r.left) * this.scale, (e.clientY - r.top) * this.scale];
  }

  down(e: PointerEvent) {
    if (e.button || this.printing || this.held) return;
    this.stroke = null;
    this.held = true;
    this.finger = e.pointerId;
    this.at = this.where(e);
    this.canvas.setPointerCapture(e.pointerId);
    this.wake();
  }

  move(e: PointerEvent) {
    if (this.held && e.pointerId !== this.finger) return;
    // Every position since the last frame, so a fast drag leaves no gaps.
    const all = e.getCoalescedEvents?.() ?? [];
    for (const p of all.length ? all : [e]) {
      const to = this.where(p);
      if (this.held && this.at) {
        // Only ink that moves counts as their doing.
        if (this.drag(this.at, to)) this.byHand = true;
      }
      this.at = to;
    }
    if (this.held) this.ask();
    this.wake();
  }

  up(e: PointerEvent) {
    if (!this.held || e.pointerId !== this.finger) return;
    this.held = false;
    this.ask();
  }

  leave() {
    if (!this.held) this.at = null;
    this.wake();
  }

  private radius() {
    return Math.max(13 * this.scale, this.size * 0.085);
  }

  /** Push the ink along with the finger: every spot near it takes its ink from a little way back. */
  private drag(a: [number, number], b: [number, number], r = this.radius()) {
    const far = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const steps = Math.min(60, Math.ceil(far / (r * 0.3)));
    let moved = false;
    for (let n = 1; n <= steps; n++) if (this.push(a[0] + ((b[0] - a[0]) * n) / steps, a[1] + ((b[1] - a[1]) * n) / steps, (b[0] - a[0]) / steps, (b[1] - a[1]) / steps, r)) moved = true;
    return moved;
  }

  private push(x: number, y: number, dx: number, dy: number, r: number) {
    const { bw, bh, ink, heat } = this;
    const x0 = Math.max(0, Math.floor(x - r));
    const y0 = Math.max(0, Math.floor(y - r));
    const x1 = Math.min(bw, Math.ceil(x + r));
    const y1 = Math.min(bh, Math.ceil(y + r));
    if (x1 <= x0 || y1 <= y0) return false;
    let change = 0;
    const w = x1 - x0;
    const wet = new Float32Array(w * (y1 - y0));
    const warm = new Float32Array(w * (y1 - y0));
    const from = (f: Float32Array, px: number, py: number) => {
      const ix = Math.floor(px);
      const iy = Math.floor(py);
      const fx = px - ix;
      const fy = py - iy;
      const g = (i: number, j: number) => (i < 0 || j < 0 || i >= bw || j >= bh ? 0 : f[j * bw + i]);
      return (g(ix, iy) * (1 - fx) + g(ix + 1, iy) * fx) * (1 - fy) + (g(ix, iy + 1) * (1 - fx) + g(ix + 1, iy + 1) * fx) * fy;
    };
    const moved = Math.hypot(dx, dy) / r;
    for (let j = y0; j < y1; j++) {
      for (let i = x0; i < x1; i++) {
        const q = (j - y0) * w + i - x0;
        const d = ((i - x) ** 2 + (j - y) ** 2) / (r * r);
        const k = d < 1 ? (1 - d) ** 0.8 : 0;
        if (!k) {
          wet[q] = ink[j * bw + i];
          warm[q] = heat[j * bw + i];
          continue;
        }
        wet[q] = from(ink, i - dx * k, j - dy * k);
        change = Math.max(change, Math.abs(wet[q] - ink[j * bw + i]));
        warm[q] = Math.min(1, from(heat, i - dx * k, j - dy * k) + k * moved * 0.9);
      }
    }
    for (let j = y0; j < y1; j++) {
      ink.set(wet.subarray((j - y0) * w, (j - y0 + 1) * w), j * bw + x0);
      heat.set(warm.subarray((j - y0) * w, (j - y0 + 1) * w), j * bw + x0);
    }
    this.paint(x0, y0, w, y1 - y0);
    return change > 0.1;
  }

  private paint(x: number, y: number, w: number, h: number) {
    const { picture, ink, heat, bw } = this;
    if (!picture) return;
    const d = picture.data;
    for (let j = y; j < y + h; j++) {
      for (let i = x; i < x + w; i++) {
        const q = j * bw + i;
        const t = heat[q];
        for (let c = 0; c < 3; c++) d[q * 4 + c] = INK[c] + (HOT[c] - INK[c]) * t;
        d[q * 4 + 3] = ink[q] * 255;
      }
    }
    this.sheetCtx.putImageData(picture, 0, 0, x, y, w, h);
  }

  /** The picture the network gets: 32 high, ink as 1, stretched to full contrast as it was in training. */
  private look() {
    const { box, ink, bw, bh } = this;
    const w = Math.min(256, Math.max(8, Math.round((box.w * TALL) / box.h)));
    const width = Math.max(64, Math.ceil(w / 32) * 32);
    const small = new Float32Array(w * TALL);
    for (let j = 0; j < TALL; j++) {
      for (let i = 0; i < w; i++) {
        const ax = Math.floor(box.x + (i / w) * box.w);
        const bx = Math.max(ax + 1, Math.floor(box.x + ((i + 1) / w) * box.w));
        const ay = Math.floor(box.y + (j / TALL) * box.h);
        const by = Math.max(ay + 1, Math.floor(box.y + ((j + 1) / TALL) * box.h));
        let sum = 0;
        for (let y = Math.max(0, ay); y < Math.min(bh, by); y++) for (let x = Math.max(0, ax); x < Math.min(bw, bx); x++) sum += ink[y * bw + x];
        small[j * w + i] = sum / ((bx - ax) * (by - ay));
      }
    }
    const order = small.slice().sort();
    const paper = order[Math.floor(order.length * 0.1)];
    const black = order[Math.floor(order.length * 0.99)];
    const x = new Float32Array(width * TALL);
    for (let j = 0; j < TALL; j++) for (let i = 0; i < w; i++) x[j * width + i] = clamp01((small[j * w + i] - paper) / Math.max(black - paper, 20 / 255));
    return { x, width, used: w / width };
  }

  private ask() {
    if (this.gone || !this.worker) return;
    if (this.busy) {
      this.stale = true;
      return;
    }
    const { x, width, used } = this.look();
    const id = ++this.asked;
    // What was true when it was asked: the answer may be a while.
    const { run, byHand } = this;
    const whole = !this.printing;
    this.busy = true;
    this.worker.onmessage = (e: MessageEvent<Reading & { id: number; failed?: boolean }>) => {
      if (this.gone || e.data.id !== id) return;
      this.busy = false;
      if (e.data.failed) return this.say(null);
      if (run === this.run) {
        this.heard(e.data, used);
        // Half a number isn't worth announcing.
        if (whole) this.say({ text: e.data.text, sure: e.data.sure, page: this.page, byHand });
      }
      if (this.stale) {
        this.stale = false;
        this.ask();
      }
    };
    this.worker.postMessage({ id, x, width }, [x.buffer]);
  }

  private heard(r: Reading, used: number) {
    this.reading = r;
    const s = this.scale;
    const { box } = this;
    const across = (at: number) => (box.x + (at / used) * box.w) / s;
    const size = this.readingSize();
    const ctx = this.ctx;
    ctx.font = this.readingFont(size);
    // Each character sits under the ink it was read from, as near as its neighbours allow.
    let edge = 0;
    this.glyphs = [...r.text].map((c, i) => {
      const w = ctx.measureText(c).width;
      const x = Math.max(edge, across(r.from[i].at) - w / 2);
      edge = x + w;
      return { c, x: x + w / 2, p: r.from[i].p };
    });
    const top = this.h - size * 0.86;
    const slices = Math.min(r.steps, Math.ceil(r.steps * used));
    if (this.fibres.length !== slices * EACH) {
      this.fibres = Array.from({ length: slices * EACH }, (_, i) => {
        const slice = Math.floor(i / EACH);
        const x = across((slice + ((i % EACH) + 0.5) / EACH) / r.steps);
        const y = (this.bh / s) * 0.9;
        const rest = { x0: x, y0: y, x1: x, y1: y, light: 0 };
        return { slice, unit: (i * 37) % 192, ...rest, to: { ...rest }, sway: Math.sin(i * 12.9898), speed: 0.6 + ((i * 0.618) % 1) * 0.8 };
      });
    }
    const gap = across(1 / r.steps) - across(0);
    for (const f of this.fibres) {
      const near = this.glyphs.reduce<{ x: number; d: number } | null>((best, g, i) => {
        const d = Math.abs(across(r.from[i].at) - f.to.x0);
        return !best || d < best.d ? { x: g.x, d } : best;
      }, null);
      // It hangs from the lowest ink above it.
      const col = Math.round(f.to.x0 * s);
      let y = this.bh - 1;
      if (col >= 0 && col < this.bw) while (y > 0 && this.ink[y * this.bw + col] < 0.4) y--;
      else y = 0;
      const value = Math.abs(r.memory[f.slice * 192 + f.unit]);
      const reached = near && near.d < gap * 4.5;
      f.to.y0 = y > 0 ? y / s : f.to.y0;
      f.to.x1 = near && reached ? near.x + f.sway * size * 0.16 : f.to.x0 + f.sway * 14;
      f.to.y1 = reached ? top : (this.bh / s + top) / 2 + f.sway * 22;
      f.to.light = y > 0 ? 0.1 + value * (reached ? 0.9 : 0.35) : 0;
    }
    this.wake();
  }

  private readingSize = () => Math.min(this.h * (1 - NUMBER) * 0.42, this.w * 0.17);
  private readingFont = (px: number) => `740 semi-expanded ${px}px ${getComputedStyle(this.canvas).fontFamily}`;

  private wake() {
    if (!this.raf && this.seen && !this.gone) this.raf = requestAnimationFrame(this.frame);
  }

  private frame = (now: number) => {
    this.raf = 0;
    const dt = Math.min(50, now - (this.then || now));
    this.then = now;
    if (this.printing) {
      const p = this.printing;
      const t = clamp01((now - p.from) / PRINT_MS);
      const right = Math.min(this.bw, Math.round(t * (this.box.x + this.box.w)));
      const upTo = t === 1 ? this.bw : Math.max(p.upTo, right);
      for (let y = 0; y < this.bh; y++) this.ink.set(this.clean.subarray(y * this.bw + p.upTo, y * this.bw + upTo), y * this.bw + p.upTo);
      if (upTo > p.upTo) this.paint(p.upTo, 0, upTo - p.upTo, this.bh);
      p.upTo = upTo;
      if (t === 1) this.printing = null;
      this.ask();
    }
    if (this.stroke) {
      const { path, last, r, from, ms } = this.stroke;
      const t = clamp01((now - from) / ms);
      const e = t * t * (3 - 2 * t) * (path.length - 1);
      const i = Math.min(path.length - 2, Math.floor(e));
      const to: [number, number] = [path[i][0] + (path[i + 1][0] - path[i][0]) * (e - i), path[i][1] + (path[i + 1][1] - path[i][1]) * (e - i)];
      this.drag(last, to, r);
      this.stroke.last = to;
      if (t === 1) this.stroke = null;
      this.ask();
    }
    const settling = this.draw(now, dt);
    // Nothing moves for anyone who asked for that, once it has settled.
    if (!this.still || settling || this.held || this.printing || this.stroke) this.wake();
  };

  private draw(now: number, dt: number) {
    const { ctx, w, h, scale: s } = this;
    ctx.clearRect(0, 0, w, h);
    const ease = this.still ? 1 : 1 - Math.exp(-dt / 90);
    let settling = false;
    ctx.globalCompositeOperation = "lighter";
    ctx.lineCap = "round";
    const wrong = !!this.reading && this.reading.text !== this.page && !this.printing;
    for (const f of this.fibres) {
      for (const k of ["x0", "y0", "x1", "y1", "light"] as const) {
        const d = f.to[k] - f[k];
        if (Math.abs(d) > 0.01) settling = true;
        f[k] += d * ease;
      }
      if (f.light < 0.02) continue;
      const drift = this.still ? 0 : Math.sin(now / 1900 + f.sway * 9) * 5;
      const my = (f.y0 + f.y1) / 2;
      ctx.beginPath();
      ctx.moveTo(f.x0, f.y0 - 2);
      ctx.bezierCurveTo(f.x0 + drift, my + (my - f.y0) * 0.35, f.x1 + drift * 0.4, my - (f.y1 - my) * 0.1, f.x1, f.y1);
      const hot = wrong ? "255,98,28" : "255,150,78";
      ctx.setLineDash([]);
      ctx.strokeStyle = `rgba(${hot},${f.light * 0.05})`;
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.strokeStyle = `rgba(${hot},${f.light * 0.5})`;
      ctx.lineWidth = 1;
      ctx.stroke();
      if (!this.still && f.light > 0.15) {
        ctx.setLineDash([16, 190]);
        ctx.lineDashOffset = -((now / 9) * f.speed + f.sway * 200);
        ctx.strokeStyle = `rgba(255,226,196,${Math.min(1, f.light * 1.2)})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
    ctx.setLineDash([]);
    ctx.globalCompositeOperation = "source-over";
    ctx.drawImage(this.sheet, 0, 0, this.bw / s, this.bh / s);

    const size = this.readingSize();
    ctx.font = this.readingFont(size);
    ctx.textAlign = "center";
    for (const g of this.glyphs) {
      ctx.fillStyle = wrong ? `rgba(255,122,46,${0.35 + 0.65 * g.p})` : `rgba(236,230,218,${0.35 + 0.65 * g.p})`;
      ctx.fillText(g.c, g.x, h - size * 0.06);
    }

    // The finger.
    const finger = this.stroke?.last ?? this.at;
    if (finger) {
      ctx.beginPath();
      ctx.arc(finger[0] / s, finger[1] / s, (this.stroke?.r ?? this.radius()) / s, 0, Math.PI * 2);
      ctx.strokeStyle = `rgba(255,122,46,${this.held || this.stroke ? 0.9 : 0.55})`;
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    return settling;
  }

  dispose() {
    this.gone = true;
    cancelAnimationFrame(this.raf);
    this.worker?.terminate();
  }
}
