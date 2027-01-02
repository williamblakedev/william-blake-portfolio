// The ready-made messes, hanging on the page as knots of their own words, all on
// one thread that runs to the line. Taking one hands it to the full-size Knot.

import { pause } from "@/lib/pause";
import { lettersOf } from "./answer";
import { Cord, Fibres } from "./fibres";
import { Ball, type Hung, type Near, type Tones } from "./knot";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);

/** Seconds each one takes to loosen and wind up again, and from one starting to the next. */
const LOOSEN = 2;
const NEXT = 1.5;

type One = { ball: Ball; spot: HTMLElement; seed: number; x: number; y: number; r: number; /** 0 to 1: being looked at, and being there at all. */ keen: number; here: number; /** Coming undone for a moment, to show that it does. */ loose: number; turn: number; tilt: number };

export class Hang {
  private fib: Fibres | null;
  private c: CanvasRenderingContext2D | null;
  private run = new Cord(200);
  /** How far the page has brought them up the screen: 0 as they come in, 1 once they're well up it. */
  private up = 0;
  private all: One[] = [];
  private k = 1;
  private W = 0;
  private H = 0;
  private raf = 0;
  private last = 0;
  private t = 0;
  private seen = false;
  private keen = -1;
  private taken = -1;
  /** Seconds into showing that they come undone, which they do once, or not at all if someone finds out first. */
  private shown = 0;
  private met = false;
  private near: Near & { tx: number; ty: number; to: number } = { x: 0, y: 0, on: 0, tx: 0, ty: 0, to: 0 };
  private watch?: IntersectionObserver;
  private size?: ResizeObserver;

  /** Winds them one at a time, as together they hold up a phone for a tenth of a second. Null if the page has gone by then. */
  static async make(canvas: HTMLCanvasElement, spots: HTMLElement[], messes: readonly string[], tones: Tones, still: boolean, gone: () => boolean) {
    const hang = new Hang(canvas, spots, tones, still);
    const font = getComputedStyle(canvas).fontFamily;
    const before = hang.room();
    for (const [n, mess] of messes.entries()) {
      await pause();
      if (gone()) return null;
      const seed = n * 2.1;
      const letters = lettersOf(mess);
      await pause();
      if (gone()) return null;
      const one = { ball: new Ball(letters, font, tones, seed), spot: spots[n], seed, x: 0, y: 0, r: 1, keen: 0, here: still ? 1 : 0, loose: 0, turn: n * 1.3, tilt: n * 0.25 };
      hang.wind(one, canvas.getBoundingClientRect());
      hang.all.push(one);
    }
    await pause();
    if (gone()) return null;
    hang.start(before);
    return hang;
  }

  private constructor(
    private canvas: HTMLCanvasElement,
    private spots: HTMLElement[],
    private tones: Tones,
    private still: boolean,
  ) {
    this.fib = Fibres.on(canvas, tones, () => this.draw());
    this.c = this.fib ? null : canvas.getContext("2d");
    this.k = Math.min(2, window.devicePixelRatio || 1);
  }

  /** Everything the winding depends on: the window, the canvas, and where the buttons are on it. */
  private room() {
    const box = this.canvas.getBoundingClientRect();
    const spots = this.spots.flatMap((spot) => {
      const s = spot.getBoundingClientRect();
      return [s.left - box.left, s.top - box.top, s.width, s.height];
    });
    return [window.innerWidth, window.innerHeight, box.width, box.height, ...spots].map(Math.round).join();
  }

  private start(before: string) {
    const { canvas, still } = this;
    // Its first call comes straight away, and sizes the canvas. Nothing needs winding again unless something moved meanwhile.
    let first = true;
    this.size = new ResizeObserver(() => {
      this.measure(first && before === this.room());
      first = false;
    });
    this.size.observe(canvas);
    window.addEventListener("resize", this.resized);
    this.watch = new IntersectionObserver(([e]) => this.show(e.isIntersecting), { rootMargin: "10%" });
    this.watch.observe(canvas);
    if (!still) window.addEventListener("pointermove", this.move, { passive: true });
  }

  private resized = () => this.measure();

  private wind(o: One, box: DOMRect) {
    const s = o.spot.getBoundingClientRect();
    o.x = s.left - box.left + s.width / 2;
    o.y = s.top - box.top + s.height / 2;
    o.r = Math.min(s.width, s.height) * 0.45;
    // Twice, because the full size it's measured against comes out of the first.
    o.ball.measure(window.innerWidth, window.innerHeight, this.k);
    o.ball.measure(window.innerWidth, window.innerHeight, this.k, Math.min(1, (o.r / o.ball.reach) * 1.2));
  }

  private measure(wound = false) {
    const box = this.canvas.getBoundingClientRect();
    this.k = Math.min(2, window.devicePixelRatio || 1);
    this.W = box.width;
    this.H = box.height;
    this.canvas.width = Math.round(box.width * this.k);
    this.canvas.height = Math.round(box.height * this.k);
    if (!wound) for (const o of this.all) this.wind(o, box);
    // Setting its size wiped it.
    this.draw();
  }

  private show(on: boolean) {
    this.seen = on;
    cancelAnimationFrame(this.raf);
    if (!on || this.still) return;
    this.last = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  private move = (e: PointerEvent) => {
    if (!this.seen || e.pointerType !== "mouse") return;
    Object.assign(this.near, { tx: e.clientX, ty: e.clientY, to: 1 });
  };

  /** One of them has someone's attention. -1 for none. */
  look(n: number) {
    this.keen = n;
    if (n >= 0) this.met = true;
  }

  /** Where one is, for the big knot to grow out of. It stays where it is until the big one covers it. */
  take(n: number): Hung {
    this.met = true;
    const o = this.all[n];
    const box = this.canvas.getBoundingClientRect();
    return { x: box.left + o.x, y: box.top + o.y, r: this.radius(o), t: this.t, turn: o.turn, tilt: this.tilt(o), seed: o.seed };
  }

  /** Off the page while the big one has it. -1 puts it back. */
  hide(n: number) {
    this.taken = n;
    if (n >= 0 && !this.still) this.all[n].here = 0;
  }

  /** It sways a little as it hangs. */
  private tilt(o: One) {
    return o.tilt + 0.1 * Math.sin(this.t * 0.4 + o.seed);
  }

  private radius(o: One) {
    return o.r * (1 + 0.07 * o.keen);
  }

  /** How much of it is wound up. */
  private wound(o: One) {
    return o.here * (1 - 0.5 * o.loose);
  }

  private frame = (now: number) => {
    this.raf = requestAnimationFrame(this.frame);
    // A device too busy for more than a frame or two a second still gets them wound up on time.
    const dt = Math.min(0.6, Math.max(0, (now - this.last) / 1000));
    this.last = now;
    // Behind the full-size one there's nothing to see.
    if ("held" in document.documentElement.dataset) return;
    this.t += dt;
    // The line brings the thread, so the scroll winds them, and unwinds them on the way back.
    const top = this.canvas.getBoundingClientRect().top / window.innerHeight;
    this.up += (clamp01((0.95 - top) / 0.7) - this.up) * (1 - Math.exp(-dt * 7));
    const { near } = this;
    near.on += (near.to - near.on) * (1 - Math.exp(-dt * 7));
    near.x += (near.tx - near.x) * (1 - Math.exp(-dt * 14));
    near.y += (near.ty - near.y) * (1 - Math.exp(-dt * 14));
    // From once they're all wound up, and well up the screen. Once begun it finishes, wherever they've been scrolled to.
    if (this.shown > 0 || (this.up > 0.97 && this.all.every((o) => o.here > 0.97))) this.shown += dt;
    this.all.forEach((o, n) => {
      const at = clamp01((this.shown - 0.5 - n * NEXT) / LOOSEN);
      o.loose += ((this.met ? 0 : Math.sin(at * Math.PI) ** 2) - o.loose) * (1 - Math.exp(-dt * 10));
      o.keen += ((n === this.keen ? 1 : 0) - o.keen) * (1 - Math.exp(-dt * 6));
      // One after another, left to right.
      const wound = clamp01((this.up - n * 0.16) / 0.6);
      if (n !== this.taken) o.here += (wound - o.here) * (1 - Math.exp(-dt * 6));
      o.turn += dt * (0.16 + 0.5 * o.keen) * (n % 2 ? -1 : 1);
    });
    this.draw();
  };

  private draw() {
    const { c, fib, k, near, t, tones } = this;
    const box = this.canvas.getBoundingClientRect();
    const at = { x: near.x - box.left, y: near.y - box.top, on: near.on };
    for (const o of this.all) {
      // It winds itself up out of loose loops.
      const r = this.radius(o) * (1 + 0.5 * (1 - smooth(this.wound(o))) ** 2);
      o.ball.curve(t, r, o.turn, this.tilt(o), o.x, o.y);
      o.ball.place(at, r / o.ball.reach);
    }
    if (fib) {
      fib.clear(this.W, this.H, k);
      this.run.clear();
      this.cord((...p) => this.run.curve(...p));
      fib.bundle(this.run, t, { rad: 3.5, strands: 12, alpha: 0.95 * this.lead(), seed: 9 });
      for (const o of this.all) {
        if (o.here < 0.01) continue;
        const { ball } = o;
        const there = smooth(this.wound(o));
        fib.bundle(ball, t, { rad: this.radius(o) * 0.105, strands: this.W < 600 ? 20 : 30, alpha: Math.min(1, there * 1.6), upto: ball.points * there, keen: o.keen, seed: o.seed });
        fib.letters(ball, smooth(clamp01(this.wound(o) * 1.8 - 0.8)) * (0.9 + 0.3 * o.keen), Math.min(1, (o.r / ball.reach) * 1.2));
      }
      return;
    }
    if (!c) return;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.canvas.width, this.canvas.height);
    c.setTransform(k, 0, 0, k, 0, 0);
    c.strokeStyle = tones.thread;
    c.lineWidth = 1.5;
    c.globalAlpha = 0.75 * this.lead();
    c.beginPath();
    this.cord((x0, y0, ...p) => {
      c.moveTo(x0, y0);
      c.bezierCurveTo(...p);
    });
    c.stroke();
    for (const o of this.all) {
      if (!o.here) continue;
      const { ball } = o;
      const there = smooth(this.wound(o));
      c.setTransform(k, 0, 0, k, 0, 0);
      c.lineWidth = 1;
      c.globalAlpha = (0.42 + 0.3 * o.keen) * there;
      c.stroke(ball.line());
      c.globalAlpha = (0.26 + 0.2 * o.keen) * there;
      c.beginPath();
      c.moveTo(ball.px[ball.end], ball.py[ball.end]);
      for (let i = ball.end + 1; i < ball.points; i += 2) c.lineTo(ball.px[i], ball.py[i]);
      c.stroke();
      const fine = Math.min(1, (o.r / ball.reach) * 1.2);
      for (let g = 0; g < ball.n; g++) {
        const a = ball.gl[g] * there;
        if (a < 0.02) continue;
        c.globalAlpha = Math.min(1, a * (0.86 + 0.3 * o.keen));
        ball.stamp(c, g, k, false, fine);
      }
    }
  }

  /** The one thread: from knot to knot, slack between them, and off to the line. */
  private cord(curve: (...p: [number, number, number, number, number, number, number, number]) => void) {
    const { all, W } = this;
    all.forEach((o, n) => {
      const next = all[n + 1];
      const { ball } = o;
      const last = ball.points - 1;
      const x0 = o.here ? ball.px[last] : o.x;
      const y0 = o.here ? ball.py[last] : o.y;
      const x1 = next ? (next.here ? next.ball.gx[0] : next.x) : W;
      const y1 = next ? (next.here ? next.ball.gy[0] : next.y) : o.y + this.H * 0.16;
      const sag = 26 + 8 * Math.sin(this.t * 0.9 + n);
      const gap = x1 - x0;
      if (next) curve(x0, y0, x0 + gap * 0.35, y0 + sag, x1 - gap * 0.35, y1 + sag, x1, y1);
      // Into the line the way the line itself bends: along, then down.
      else curve(x0, y0, x0 + gap * 0.55, y0 + sag * 0.5, W - 1, y0 + sag * 0.5, W - 1, y1);
    });
  }

  private lead() {
    return this.still ? 1 : smooth(clamp01(this.up * 1.8));
  }

  dispose() {
    this.fib?.dispose();
    cancelAnimationFrame(this.raf);
    this.watch?.disconnect();
    this.size?.disconnect();
    window.removeEventListener("resize", this.resized);
    window.removeEventListener("pointermove", this.move);
  }
}
