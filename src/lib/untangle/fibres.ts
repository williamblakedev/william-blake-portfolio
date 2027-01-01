// The thread the knots are made of: a bundle of the hero's fibres, with the
// words riding on it. Ball works out where everything is; this only draws it.

import { Program } from "@/lib/conduction/gl";

/** A path for fibres to follow, in px. `pe` is how far each point has gone from knot to drawing; `gap` marks a point with no thread leading to it. */
export type Strand = { px: Float32Array; py: Float32Array; pz: Float32Array; at: Float32Array; pe: Float32Array; gap: Uint8Array; /** How much of it shows at each point, if not all. */ fade?: Float32Array; /** How hot it runs at each point, from pale wire to bright orange. */ heat?: Float32Array; points: number };
export type Letters = { n: number; gx: Float32Array; gy: Float32Array; ga: Float32Array; gs: Float32Array; gl: Float32Array; cellOf: Uint16Array; cell: number; atlas: HTMLCanvasElement; cols: number };
export type Bundle = { /** px, where it's a knot. */ rad: number; strands: number; alpha: number; /** How much of it is there, from its start. */ upto?: number; /** px, where it's a drawing. */ thick?: number; /** And from where. */ from?: number; keen?: number; seed?: number };

const COLS = 1024;

const strandVertex = /* glsl */ `
uniform sampler2D uPath;
uniform vec2 uRes;
uniform float uPoints;
uniform float uRad;
uniform float uThick;
uniform float uTime;
uniform float uSeed;
uniform float uK;
varying float vSide;
varying float vHw;
varying float vZ;
varying float vAt;
varying float vE;
varying vec2 vSeed;
varying float vFade;
varying float vHeat;
flat out float vGap;

ivec2 spot(int i, int row) { return ivec2(i % ${COLS}, (i / ${COLS}) * 2 + row); }
float hash(float n) { return fract(sin(mod(n, 97.0) * 12.9898) * 437.585); }

void main() {
  int last = int(uPoints) - 1;
  int i = gl_VertexID / 2;
  vec4 p = texelFetch(uPath, spot(i, 0), 0);
  vec4 q = texelFetch(uPath, spot(i, 1), 0);
  // Either side, but never across a gap: a corner there would bend the end of a stroke.
  vec4 a = q.y > 0.5 ? p : texelFetch(uPath, spot(max(i - 1, 0), 0), 0);
  vec4 b = i < last && texelFetch(uPath, spot(i + 1, 1), 0).y < 0.5 ? texelFetch(uPath, spot(i + 1, 0), 0) : p;
  vec2 along = b.xy - a.xy;
  along = length(along) > 1e-3 ? normalize(along) : vec2(1.0, 0.0);
  vec2 n = vec2(-along.y, along.x);
  float s = float(gl_InstanceID) + uSeed * 31.0;
  float r1 = hash(s + 1.0);
  float r2 = hash(s * 1.7 + 5.0);
  float angle = r2 * 6.2831 + p.w * (0.006 + 0.012 * r1) + uTime * (0.1 + 0.1 * r1)
    // Wound closer in the drawing, where there's less of it to see.
    + q.x * 2.4 * sin(p.w * 0.022 + r2 * 9.0);
  // Loose in the knot, drawn tight in the drawing.
  float r = mix(uRad * sqrt(r1) * (1.0 + 0.12 * sin(p.w * 0.03 + r2 * 40.0)), uThick * (1.0 + 0.35 * q.w) * mix(0.6, 1.45, clamp(p.z * 0.5 + 0.5, 0.0, 1.0)) * sqrt(r1), q.x);
  float side = float(gl_VertexID % 2) * 2.0 - 1.0;
  float z = clamp(p.z + sin(angle) * mix(0.22, 0.5, q.x), -1.1, 1.1);
  float hw = 0.55 + 0.35 * r2 + 0.15 * q.x + 0.75 / uK;
  vec2 at = p.xy + n * (cos(angle) * r + side * hw);
  gl_Position = vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - at.y / uRes.y * 2.0, 0.0, 1.0);
  vSide = side * hw;
  vHw = hw;
  vZ = z;
  vAt = p.w;
  vE = q.x;
  vSeed = vec2(r1, r2);
  vFade = q.z;
  vHeat = q.w;
  vGap = q.y;
}
`;

const strandFragment = /* glsl */ `
uniform float uTime;
uniform float uAlpha;
uniform float uKeen;
uniform float uStrands;
uniform float uK;
uniform vec3 uInk;
uniform vec3 uAmber;
varying float vSide;
varying float vHw;
varying float vZ;
varying float vAt;
varying float vE;
varying vec2 vSeed;
varying float vFade;
varying float vHeat;
flat in float vGap;

void main() {
  if (vGap > 0.5) discard;
  float edge = 1.0 - smoothstep(vHw - 1.5 / uK, vHw, abs(vSide));
  float near = smoothstep(-1.1, 1.0, vZ);
  // Something bright runs along some of them, as it does in the hero.
  float run = fract(vAt / 620.0 - uTime * (0.07 + 0.07 * vSeed.x) + vSeed.y * 7.0);
  float hot = smoothstep(0.86, 0.99, run) * step(0.55, vSeed.x);
  vec3 col = mix(uAmber * 0.42, uInk, near);
  // What's made of it is pale wire with a little warmth in it, lit from the front. The part in trouble burns, wherever it is.
  vec3 pale = mix(mix(uAmber, uInk, 0.35) * 0.4, mix(uInk * 0.92, uAmber, step(0.8, vSeed.y) * 0.6), near);
  float beat = 0.9 + 0.1 * sin(uTime * 3.1);
  vec3 drawn = mix(pale, mix(uAmber * 1.15, uInk, 0.55 * step(0.86, vSeed.y)) * beat, vHeat);
  col = mix(col, drawn, vE);
  col = mix(col, mix(uAmber * 1.15, uInk, vE), hot);
  float knot = (0.13 + 0.2 * vSeed.y) * mix(0.2, 1.25, near * near) * (1.0 + 1.8 * hot + 0.5 * uKeen);
  // In the drawing they lie on top of each other, so each gives less.
  float a = edge * uAlpha * vFade * mix(knot, (1.0 - pow(0.004, 1.0 / uStrands)) * mix(mix(0.3, 1.9, near * near), 2.1, vHeat) * (1.0 + hot), vE);
  gl_FragColor = vec4(col * a, a * mix(0.6, 1.0, vE));
}
`;

const letterVertex = /* glsl */ `
attribute vec4 aAt; // x, y, which way, how big
attribute vec4 aHow; // glyph, light, dark
uniform vec2 uRes;
uniform float uCell; // px a cell covers at full size
uniform float uCols;
uniform vec2 uCells;
varying vec2 vUv;
varying vec3 vHow;
void main() {
  vec2 k = vec2(float(gl_VertexID % 2), float(gl_VertexID / 2));
  vec2 p = (k - 0.5) * uCell * aAt.w;
  float c = cos(aAt.z);
  float s = sin(aAt.z);
  vec2 at = aAt.xy + vec2(p.x * c - p.y * s, p.x * s + p.y * c);
  gl_Position = vec4(at.x / uRes.x * 2.0 - 1.0, 1.0 - at.y / uRes.y * 2.0, 0.0, 1.0);
  // From the middle of the cell: some GPUs make 7.0 / 7.0 a little less than 1, which is the row above.
  float row = floor((aHow.x + 0.5) / uCols);
  vUv = (vec2(aHow.x - row * uCols, row) + k) / uCells;
  vHow = aHow.yzw;
}
`;

const letterFragment = /* glsl */ `
uniform sampler2D uAtlas;
uniform vec3 uInk;
uniform vec3 uDark;
varying vec2 vUv;
varying vec3 vHow;
void main() {
  float a = texture2D(uAtlas, vUv).a * vHow.x;
  // A little shade round each one, so it sits in front of the fibres and not among them.
  float shade = min(1.0, texture2D(uAtlas, vUv, 3.0).a * 2.1) * 0.8 * smoothstep(0.35, 0.9, vHow.x) * (1.0 - vHow.y);
  gl_FragColor = vec4(mix(uInk, uDark, vHow.y) * a, max(a, shade));
}
`;

const rgb = (css: string): [number, number, number] => {
  const c = document.createElement("canvas").getContext("2d", { willReadFrequently: true })!;
  c.fillStyle = css;
  c.fillRect(0, 0, 1, 1);
  const [r, g, b] = c.getImageData(0, 0, 1, 1).data;
  return [r / 255, g / 255, b / 255];
};

export class Fibres {
  private strand!: Program;
  private letter!: Program;
  private path!: WebGLTexture;
  private room = 0;
  private data = new Float32Array(0);
  private atlases = new Map<HTMLCanvasElement, { texture: WebGLTexture; drawn: number }>();
  private vao!: WebGLVertexArrayObject;
  private bare!: WebGLVertexArrayObject;
  private buffer!: WebGLBuffer;
  private quads = new Float32Array(0);
  private ink: [number, number, number];
  private dark: [number, number, number];
  private amber: [number, number, number];
  private res = [1, 1];
  private k = 1;
  private lost = false;

  /** Null where there's no WebGL2, and the thread is drawn flat instead. If it's there but fails, nothing is drawn and everything else carries on. */
  static on(canvas: HTMLCanvasElement, tones: { light: string; dark: string; thread: string }, again?: () => void) {
    const gl = canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
    if (!gl) return null;
    try {
      return new Fibres(canvas, gl, tones, again);
    } catch {
      return null;
    }
  }

  private constructor(
    private canvas: HTMLCanvasElement,
    private gl: WebGL2RenderingContext,
    tones: { light: string; dark: string; thread: string },
    /** Called when it can draw again after losing the GPU. */
    private again?: () => void,
  ) {
    this.ink = rgb(tones.light);
    this.dark = rgb(tones.dark);
    this.amber = rgb(tones.thread);
    this.make();
    canvas.addEventListener("webglcontextlost", this.gone);
    canvas.addEventListener("webglcontextrestored", this.back);
  }

  private gone = (e: Event) => {
    e.preventDefault();
    this.lost = true;
  };

  private back = () => {
    this.atlases.clear();
    this.room = 0;
    try {
      this.make();
    } catch {
      return;
    }
    this.lost = false;
    this.again?.();
  };

  private make() {
    const { gl } = this;
    this.strand = new Program(gl, strandVertex, strandFragment, []);
    this.letter = new Program(gl, letterVertex, letterFragment, ["aAt", "aHow"]);
    if (gl.isContextLost()) return;
    this.strand.finish();
    this.letter.finish();
    this.path = gl.createTexture();
    this.bare = gl.createVertexArray();
    this.vao = gl.createVertexArray();
    this.buffer = gl.createBuffer();
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 32, i * 16);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  }

  /** Start a frame. */
  clear(W: number, H: number, k: number) {
    const { gl } = this;
    this.res = [W, H];
    this.k = k;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }

  bundle(s: Strand, t: number, { rad, strands, alpha, from = 0, upto = s.points, keen = 0, seed = 0, thick = 2 }: Bundle) {
    const count = Math.floor(upto) - from;
    if (this.lost || alpha < 0.004 || count < 2) return;
    const { gl } = this;
    const rows = Math.ceil(s.points / COLS);
    if (this.data.length < rows * 2 * COLS * 4) this.data = new Float32Array(rows * 2 * COLS * 4);
    const d = this.data;
    for (let i = 0; i < s.points; i++) {
      const o = (Math.floor(i / COLS) * 2 * COLS + (i % COLS)) * 4;
      d[o] = s.px[i];
      d[o + 1] = s.py[i];
      d[o + 2] = s.pz[i];
      d[o + 3] = s.at[i];
      d[o + COLS * 4] = s.pe[i];
      d[o + COLS * 4 + 1] = s.gap[i];
      d[o + COLS * 4 + 2] = s.fade ? s.fade[i] : 1;
      d[o + COLS * 4 + 3] = s.heat ? s.heat[i] : 0;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.path);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    if (this.room < rows) {
      this.room = rows;
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, COLS, rows * 2, 0, gl.RGBA, gl.FLOAT, null);
      for (const p of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, p, gl.NEAREST);
    }
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, COLS, rows * 2, gl.RGBA, gl.FLOAT, d);
    this.strand.use({ uRes: this.res, uPoints: Math.min(s.points, Math.floor(upto)), uRad: rad, uThick: thick, uTime: t, uSeed: seed, uK: this.k, uAlpha: alpha, uKeen: keen, uStrands: strands, uInk: this.ink, uAmber: this.amber });
    this.strand.texture("uPath", 0, this.path);
    gl.bindVertexArray(this.bare);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, from * 2, count * 2, strands);
  }

  /** The words. `scale` is the size the atlas was drawn at; `dark` says which ones lie on paper. */
  letters(b: Letters & { inked: number }, alpha: number, scale: number, dark?: (g: number) => boolean) {
    if (this.lost) return;
    const { gl } = this;
    let a = this.atlases.get(b.atlas);
    gl.activeTexture(gl.TEXTURE0);
    if (!a) this.atlases.set(b.atlas, (a = { texture: gl.createTexture(), drawn: -1 }));
    gl.bindTexture(gl.TEXTURE_2D, a.texture);
    if (a.drawn !== b.inked) {
      a.drawn = b.inked;
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, b.atlas);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }
    if (this.quads.length < b.n * 8) this.quads = new Float32Array(b.n * 8);
    const q = this.quads;
    let n = 0;
    for (let g = 0; g < b.n; g++) {
      const light = Math.min(1, b.gl[g] * alpha);
      if (light < 0.015) continue;
      q[n++] = b.gx[g];
      q[n++] = b.gy[g];
      q[n++] = b.ga[g];
      q[n++] = b.gs[g] / scale;
      q[n++] = b.cellOf[g];
      q[n++] = light;
      q[n++] = dark?.(g) ? 1 : 0;
      q[n++] = 0;
    }
    if (!n) return;
    gl.bindVertexArray(this.vao);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    gl.bufferData(gl.ARRAY_BUFFER, q.subarray(0, n), gl.DYNAMIC_DRAW);
    this.letter.use({ uRes: this.res, uCell: b.cell / this.k, uCols: b.cols, uCells: [b.atlas.width / b.cell, b.atlas.height / b.cell], uInk: this.ink, uDark: this.dark });
    this.letter.texture("uAtlas", 0, a.texture);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n / 8);
  }

  dispose() {
    const { gl, canvas } = this;
    canvas.removeEventListener("webglcontextlost", this.gone);
    canvas.removeEventListener("webglcontextrestored", this.back);
    for (const a of this.atlases.values()) gl.deleteTexture(a.texture);
    gl.deleteTexture(this.path);
    gl.deleteBuffer(this.buffer);
    gl.deleteVertexArray(this.vao);
    gl.deleteVertexArray(this.bare);
    gl.deleteProgram(this.strand.handle);
    gl.deleteProgram(this.letter.handle);
  }
}

/** A plain run of thread, for the bits between knots. */
export class Cord implements Strand {
  px: Float32Array;
  py: Float32Array;
  pz: Float32Array;
  at: Float32Array;
  pe: Float32Array;
  gap: Uint8Array;
  points = 0;

  constructor(readonly most: number) {
    [this.px, this.py, this.pz, this.at, this.pe] = Array.from({ length: 5 }, () => new Float32Array(most));
    this.gap = new Uint8Array(most);
  }

  clear() {
    this.points = 0;
    return this;
  }

  /** One more point. `z` is how near it is, -1 to 1. */
  to(x: number, y: number, z = 0.5, e = 0, gap = false) {
    const i = this.points;
    if (i >= this.most) return this;
    this.px[i] = x;
    this.py[i] = y;
    this.pz[i] = z;
    this.pe[i] = e;
    this.gap[i] = gap ? 1 : 0;
    this.at[i] = i ? this.at[i - 1] + Math.hypot(x - this.px[i - 1], y - this.py[i - 1]) : 0;
    this.points++;
    return this;
  }

  /** A curve from where it has got to. */
  curve(x0: number, y0: number, x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, e = 0, steps = 40) {
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const u = 1 - t;
      this.to(u ** 3 * x0 + 3 * u * u * t * x1 + 3 * u * t * t * x2 + t ** 3 * x3, u ** 3 * y0 + 3 * u * u * t * y1 + 3 * u * t * t * y2 + t ** 3 * y3, 0.6, e, !i);
    }
    return this;
  }
}
