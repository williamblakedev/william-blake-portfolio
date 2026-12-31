// The mess is made of words. Each strand is a line of raw material, too
// tangled to read. Four of them hold a result: scrolling pulls those straight
// until the noise drops off and the page's own text takes over from them.

import { Program } from "./gl";

type Box = readonly [number, number, number, number];

export type Words = {
  W: number;
  H: number;
  dpr: number;
  /** Seconds. */
  t: number;
  dt: number;
  phone: boolean;
  /** The hero's top and height, and its cable's curve in the hero's own px. */
  top: number;
  height: number;
  curve: readonly (readonly number[])[];
  radius: number;
  /** The line's x, and how far down it the signal is. */
  line: number;
  tip: number;
  /** The line is out, so nothing holds the strands. */
  slack: boolean;
  mouse: { x: number; y: number; on: number };
  /** Small words to keep clear of, and large ones to be quieter behind. */
  clear: readonly Box[];
  quiet: readonly Box[];
};

const vertex = /* glsl */ `
attribute vec2 position;
attribute vec2 aText; // px along the line of text from where its result starts, and 0 to 1 down it
attribute vec4 aInk; // which line of text, light on the raw part, light on the result, how lit by the pointer
uniform vec2 uRes;
varying vec2 vText;
varying vec4 vInk;

void main() {
  gl_Position = vec4(position.x / uRes.x * 2.0 - 1.0, 1.0 - position.y / uRes.y * 2.0, 0.0, 1.0);
  vText = aText;
  vInk = aInk;
}
`;

const fragment = /* glsl */ `
uniform sampler2D uLines;
uniform vec4 uSheet; // px across, px per line, how many lines
uniform vec4 uEnds; // how long each result is, in px
uniform vec3 uInk;
uniform vec3 uAmber;
varying vec2 vText;
varying vec4 vInk;

void main() {
  float line = floor(vInk.x + 0.5);
  float end = line < 0.5 ? uEnds.x : line < 1.5 ? uEnds.y : line < 2.5 ? uEnds.z : line < 3.5 ? uEnds.w : -100.0;
  // Explicit level: the coordinate jumps where the text starts over.
  float y = (line + clamp(vText.y, 0.02, 0.98)) / uSheet.z;
  float raw = textureLod(uLines, vec2(fract(vText.x / uSheet.x), y), 0.0).g;
  float result = textureLod(uLines, vec2(clamp(vText.x / uSheet.x, 0.0, 1.0), y), 0.0).r;
  float within = step(-6.0, vText.x) * step(vText.x, end + 6.0);
  vec3 col = mix(uInk, uAmber, vInk.w) * raw * vInk.y * (1.0 - within);
  col += uInk * result * vInk.z * within;
  gl_FragColor = vec4(col, 1.0);
}
`;

/** Points along each strand, and the px from one end to the other once it's straight. Phones have less to draw it with, and less to cross. */
const POINTS = { desk: 180, phone: 96 };
const STRAIGHT = { desk: 1500, phone: 900 };
/** Of all the strands, how many are only noise. */
const NOISE = { desk: 4, phone: 1 };
/** Where each result starts out in the tangle, as angles on its loops: across, then down. All read left to right. */
const HELD = [[-0.35, 1.05], [-0.1, -0.95], [-1, 0.7], [-0.3, 0.05]];
const FLOATS = 8;
const TURN = Math.PI * 2;

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);
const ramp = (a: number, b: number, v: number) => smooth(clamp01((v - a) / (b - a)));
/** Math.hypot is many times slower, and this runs a few thousand times a frame. */
const length = (x: number, y: number) => Math.sqrt(x * x + y * y);
/** The same tangle every visit, so it can be composed. */
const chance = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

/** 1 inside any of these, easing to 0 over `soft` px round them. */
function over(boxes: readonly Box[], x: number, y: number, soft: number) {
  let most = 0;
  for (const [l, t, r, b] of boxes) {
    if (x < l - soft || x > r + soft || y < t - soft || y > b + soft) continue;
    const d = length(Math.max(l - x, x - r, 0), Math.max(t - y, y - b, 0));
    if (d < soft) most = Math.max(most, 1 - smooth(d / soft));
  }
  return most;
}

export class Script {
  readonly program: Program;
  private vao: WebGLVertexArrayObject;
  private buffer: WebGLBuffer;
  private index: WebGLBuffer;
  private sheet: WebGLTexture;
  private data = new Float32Array(0);
  private xs = new Float32Array(POINTS.desk);
  private ys = new Float32Array(POINTS.desk);
  private along = new Float32Array(POINTS.desk);
  private points = 0;
  private strands = 0;
  private ends = [0, 0, 0, 0];
  private size = { w: 1, h: 1 };
  private key = "";
  private timer = 0;
  private born = -1;
  /** How far the strands have come loose again since the line broke. */
  private loose = 0;
  /** How much of the results is still drawn here, not by the page. */
  private ours = 1;
  private settled = false;
  private visible = false;
  private rows: HTMLElement[];

  /** `index` holds the finished results: links, each with its raw material in `data-raw`. */
  constructor(
    private gl: WebGL2RenderingContext,
    private list: HTMLElement,
  ) {
    this.rows = [...list.querySelectorAll<HTMLElement>("[data-raw]")].slice(0, 4);
    this.program = new Program(gl, vertex, fragment, ["position", "aText", "aInk"]);
    this.vao = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    this.index = gl.createBuffer();
    this.sheet = gl.createTexture();
  }

  /** Print the lines of text. Done between frames, as it takes a few ms. */
  private print(phone: boolean, dpr: number) {
    const { gl, rows } = this;
    const style = getComputedStyle(rows[0]);
    const big = parseFloat(style.fontSize);
    const k = Math.min(2, Math.max(1, dpr));
    const w = Math.min(1400, Math.floor(gl.getParameter(gl.MAX_TEXTURE_SIZE) / k), 2048);
    const h = Math.ceil(big * 1.5);
    const count = rows.length + (phone ? NOISE.phone : NOISE.desk);
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * k);
    canvas.height = Math.round(h * count * k);
    const c = canvas.getContext("2d", { alpha: false });
    if (!c) return;
    c.scale(k, k);
    c.textBaseline = "alphabetic";
    // Red for results, green for the rest: they fade separately.
    c.globalCompositeOperation = "lighter";
    const set = (px: number, weight: string) => (c.font = `${weight} ${px}px ${style.fontFamily}`);
    const base = big * 1.08;
    for (let i = 0; i < count; i++) {
      const parts = rows[i % rows.length].dataset.raw!.split("   ");
      set(phone ? 11 : Math.max(12.5, big * 0.56), "500");
      c.fillStyle = "#0f0";
      // As many parts as fit, evenly apart, so it has no seam where it starts over.
      const line: { text: string; wide: number }[] = [];
      let used = 0;
      for (let n = i; ; n++) {
        const text = parts[n % parts.length];
        const wide = c.measureText(text).width;
        if (used + wide + (line.length + 1) * big > w) break;
        line.push({ text, wide });
        used += wide;
      }
      const gap = (w - used) / line.length;
      let x = gap / 2;
      for (const { text, wide } of line) {
        c.fillText(text, x, i * h + base);
        x += wide + gap;
      }
      if (i >= rows.length) continue;
      set(big, style.fontWeight);
      if ("letterSpacing" in c) c.letterSpacing = style.letterSpacing;
      c.fillStyle = "#f00";
      c.fillText(rows[i].textContent!, 0, i * h + base);
      this.ends[i] = c.measureText(rows[i].textContent!).width;
      if ("letterSpacing" in c) c.letterSpacing = "0px";
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sheet);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    this.size = { w, h };
    this.shape(count, phone ? POINTS.phone : POINTS.desk);
    document.documentElement.dataset.script = "on";
  }

  private shape(count: number, N: number) {
    if (count === this.strands && N === this.points) return;
    this.points = N;
    const { gl } = this;
    this.strands = count;
    this.data = new Float32Array(count * N * 2 * FLOATS);
    const index = new Uint32Array(count * (N - 1) * 6);
    for (let s = 0, at = 0; s < count; s++) {
      for (let i = 0; i < N - 1; i++, at += 6) {
        const q = (s * N + i) * 2;
        index.set([q, q + 1, q + 2, q + 1, q + 3, q + 2], at);
      }
    }
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    [2, 2, 4].forEach((size, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, size, gl.FLOAT, false, FLOATS * 4, [0, 8, 16][i]);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.index);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, index, gl.STATIC_DRAW);
    gl.bindVertexArray(null);
  }

  /** Read where everything is. Call before anything writes to the page this frame. */
  update(w: Words) {
    const list = this.list.getBoundingClientRect();
    this.visible = w.top + w.height > -60 || (list.bottom > -60 && list.top < w.H + 60);
    if (!this.visible) return;
    // A phone's height changes as its address bar comes and goes, but its text doesn't.
    const key = [w.phone, w.dpr, w.W, w.phone ? 0 : w.H].join();
    if (key !== this.key && document.fonts.status === "loaded") {
      this.key = key;
      clearTimeout(this.timer);
      this.timer = window.setTimeout(() => this.print(w.phone, w.dpr), 60);
    }
    if (!this.strands) return;
    if (this.born < 0) this.born = w.t;

    this.loose = w.slack ? Math.min(1, this.loose + w.dt / 0.7) : Math.max(0, this.loose - w.dt / 1.9);
    // Straight by the time the results are in the middle of the screen.
    const first = w.H * 0.04;
    const end = Math.max(w.H * 0.45, (list.top + list.bottom) / 2 - w.top - w.H * (w.phone ? 0.6 : 0.5));
    const scrolled = clamp01((-w.top - first) / (end - first));
    const pull = scrolled * (1 - (w.slack ? 1 - (1 - this.loose) ** 3 : smooth(this.loose)));
    const settled = pull >= 1;
    if (settled !== this.settled) {
      this.settled = settled;
      this.list.toggleAttribute("data-settled", settled);
    }
    this.ours = settled ? Math.max(0, this.ours - w.dt / 0.25) : 1;
    if (this.ours > 0) this.lay(w, list, scrolled, pull);
  }

  private lay(w: Words, list: DOMRect, scrolled: number, pull: number) {
    const { xs, ys, along, data, rows, size, points: N } = this;
    const straight = w.phone ? STRAIGHT.phone : STRAIGHT.desk;
    const opening = smooth(clamp01((w.t - this.born) / 2.2));
    const mid = Math.floor(N * 0.42);
    // It hangs under the name, then gathers where the results will be.
    const cx = w.W * (w.phone ? 0.54 : 0.64);
    const heroY = w.top * 0.5 + w.height * (w.phone ? 0.68 : 0.66);
    const cy = heroY + ((list.top + list.bottom) / 2 - heroY) * scrolled;
    const ax = w.W * (w.phone ? 0.46 : 0.36);
    const ay = w.height * (w.phone ? 0.19 : 0.21);
    const places = rows.map((r) => r.getBoundingClientRect());
    const [p0, p1, p2, p3] = w.curve;
    let at = 0;

    for (let s = 0; s < this.strands; s++) {
      const result = s < rows.length;
      const c = TURN * chance(s + 61);
      const near = result ? 0.85 : chance(s + 91) ** 1.6;
      const speed = 0.07 + 0.06 * chance(s + 121);
      const drift = w.t * speed;
      const turns = (w.phone ? 0.6 : 0.62) + 0.35 * chance(s + 151);
      const held = TURN * turns * (mid / (N - 1));
      const a = result ? HELD[s][0] - held : TURN * chance(s + 1);
      const b = result ? HELD[s][1] - held * 1.35 : TURN * chance(s + 31);
      const lag = result ? 0.12 + 0.08 * s : 0.3 * chance(s + 181);
      // The last of them is only just straight when the pull is done, so don't leave that to rounding.
      const order = pull >= 1 ? 1 : clamp01((pull - lag) / (1 - (result ? 0.36 : 0.45)));
      if (!result && order >= 1) {
        // Gone into the line.
        data.fill(0, at, at + N * 2 * FLOATS);
        at += N * 2 * FLOATS;
        continue;
      }
      const beside = (chance(s + 211) - 0.5) * 1.7 * w.radius;

      for (let i = 0; i < N; i++) {
        const q = i / (N - 1);
        // Out along the cable, then loose.
        const t = q * 1.5;
        const it = 1 - Math.min(t, 0.8);
        const u = 1 - it;
        const bx = it * it * it * p0[0] + 3 * it * it * u * p1[0] + 3 * it * u * u * p2[0] + u * u * u * p3[0];
        const by = w.top + it * it * it * p0[1] + 3 * it * it * u * p1[1] + 3 * it * u * u * p2[1] + u * u * u * p3[1] + beside * (1 - u);
        const free = opening * ramp(0.06, 0.34, q);
        const sx = cx + ax * (Math.sin(q * TURN * turns + a + drift) + 0.28 * Math.sin(q * TURN * turns * 2.1 + b - drift));
        const sy = cy + ay * (Math.sin(q * TURN * turns * 1.35 + b - drift * 0.8) + 0.4 * Math.sin(q * TURN * turns * 2.3 + c + drift));
        let x = bx + (sx - bx) * free;
        let y = by + (sy - by) * free;
        // The result comes straight first, and the rest of its strand after it.
        const o = smooth(clamp01(order * 1.6 - 0.6 * Math.min(1, Math.abs(i - mid) / mid)));
        if (o > 0) {
          const fx = result ? places[s].left + ((i - mid) / (N - 1)) * straight : w.line;
          const fy = result ? (places[s].top + places[s].bottom) / 2 : w.tip - (1 - q) * 700;
          x += (fx - x) * o;
          y += (fy - y) * o;
        }
        xs[i] = x;
        ys[i] = y;
        along[i] = i ? along[i - 1] + length(x - xs[i - 1], y - ys[i - 1]) : 0;
      }

      const start = along[mid];
      const scale = result ? 1 : 0.8 + 0.3 * near;
      const half = (size.h / 2) * scale;
      const fade = result ? 1 - ramp(0.35, 1, order) : 1 - ramp(0.45, 1, order);
      for (let i = 0; i < N; i++) {
        const i0 = Math.max(0, i - 1);
        const i1 = Math.min(N - 1, i + 1);
        let tx = xs[i1] - xs[i0];
        let ty = ys[i1] - ys[i0];
        const len = length(tx, ty) || 1;
        tx /= len;
        ty /= len;
        // Letters can't follow a bend tighter than they are tall, so they thin out there.
        const ux = xs[i] - xs[i0];
        const uy = ys[i] - ys[i0];
        const vx = xs[i1] - xs[i];
        const vy = ys[i1] - ys[i];
        const turn = Math.abs(ux * vy - uy * vx) / ((length(ux, uy) || 1) * (length(vx, vy) || 1));
        const sharp = 1 - ramp(0.25, 0.75, (turn * half * 2) / len);
        const q = i / (N - 1);
        // Over the cable it's only a hint, so the light stays clean.
        const ends = (0.12 + 0.88 * ramp(0.14, 0.34, q)) * ramp(0, 0.08, q) * (1 - ramp(0.93, 1, q));
        const covered = over(w.clear, xs[i], ys[i], 46);
        const behind = over(w.quiet, xs[i], ys[i], 40);
        const lit = w.mouse.on * Math.exp(-((xs[i] - w.mouse.x) ** 2 + (ys[i] - w.mouse.y) ** 2) / 22000);
        const dim = opening * ends * sharp * (1 - 0.94 * covered) * (1 - 0.72 * behind);
        const raw = dim * fade * (0.12 + 0.26 * near + 0.5 * lit);
        const shown = this.ours * (order >= 1 ? 1 : opening * sharp * (1 - 0.94 * covered * (1 - order)) * (1 - 0.9 * behind * (1 - order)) * (0.62 + 0.26 * order));
        const d = (along[i] - start) / scale;
        for (let side = -1; side <= 1; side += 2) {
          data[at++] = xs[i] - ty * side * half;
          data[at++] = ys[i] + tx * side * half;
          data[at++] = d;
          data[at++] = (side + 1) / 2;
          data[at++] = s;
          data[at++] = raw;
          data[at++] = shown * 0.9;
          data[at++] = Math.min(1, lit * 1.2);
        }
      }
    }
  }

  draw(W: number, H: number, colours: Record<string, number[]>) {
    if (!this.visible || !this.strands || this.ours <= 0) return;
    const { gl } = this;
    this.program.use({ ...colours, uRes: [W, H], uSheet: [this.size.w, this.size.h, this.strands, 0], uEnds: this.ends });
    this.program.texture("uLines", 0, this.sheet);
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data);
    gl.drawElements(gl.TRIANGLES, this.strands * (this.points - 1) * 6, gl.UNSIGNED_INT, 0);
  }

  dispose() {
    clearTimeout(this.timer);
    delete document.documentElement.dataset.script;
    this.list.removeAttribute("data-settled");
    this.gl.deleteVertexArray(this.vao);
    this.gl.deleteBuffer(this.buffer);
    this.gl.deleteBuffer(this.index);
    this.gl.deleteTexture(this.sheet);
    this.program.dispose();
  }
}
