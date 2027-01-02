// Threads that change shape. Each guide thread is a row of points on springs, worked out here. The fibres round it are
// drawn by the graphics card, which reads the points from a small texture, so a thousand lines cost a few kilobytes a frame.

import { Mesh, program, type Program } from "./gl";
import { chance, even, type Thread } from "./threads";

/** Values kept for each point: x, y, ink, heat, spread. */
const PER = 5;

const ATTRIBUTES = ["aAt", "aSeed"];

const vertex = /* glsl */ `
attribute vec4 aAt; // point, side, guide thread, how far along
attribute vec4 aSeed;

uniform sampler2D uPoints;
uniform vec2 uRes;
uniform vec2 uOff;
uniform float uTime;
uniform float uLast;
uniform vec2 uMouse;
uniform float uMouseOn;

varying float vSide;
varying float vHw;
varying float vCore;
varying float vU;
varying float vInk;
varying float vHeat;
varying float vDepth;
varying vec4 vSeed;

vec4 placed(float i) {
  i = clamp(i, 0.0, uLast);
  int row = int(aAt.z) * 2;
  vec4 a = texelFetch(uPoints, ivec2(int(i), row), 0);
  float spread = texelFetch(uPoints, ivec2(int(i), row + 1), 0).x;
  float u = i / uLast;
  // Each fibre keeps its own place in the bundle and winds slowly round it.
  float ang = aSeed.x * 6.2831 + u * (9.0 + aSeed.z * 6.0) + uTime * (0.16 + 0.12 * aSeed.w);
  float r = spread * sqrt(aSeed.y) * (1.0 + 0.16 * sin(u * 40.0 + aSeed.w * 40.0 + uTime * 0.9));
  vec2 p = uOff + a.xy + vec2(cos(ang), sin(ang)) * r;
  vec2 dm = p - uMouse;
  float dl = length(dm);
  p += (dl > 0.001 ? dm / dl : vec2(0.0)) * uMouseOn * (3.0 + min(spread, 24.0) * 0.8) * exp(-dl * dl / 3600.0);
  return vec4(p, sin(ang), a.z);
}

void main() {
  vec4 f = placed(aAt.x);
  vec2 tg = placed(aAt.x + 1.0).xy - placed(aAt.x - 1.0).xy;
  tg = length(tg) > 1e-4 ? normalize(tg) : vec2(1.0, 0.0);
  float core = 0.36 + 0.14 * f.z;
  float hw = core + 3.5;
  vec2 s = f.xy + vec2(-tg.y, tg.x) * aAt.y * hw;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
  vSide = aAt.y;
  vHw = hw;
  vCore = core;
  vU = aAt.w;
  vInk = f.w;
  vHeat = texelFetch(uPoints, ivec2(int(aAt.x), int(aAt.z) * 2), 0).w;
  vDepth = 0.5 + 0.5 * f.z;
  vSeed = aSeed;
}
`;

const fragment = /* glsl */ `
uniform float uTime;
uniform float uFront; // how far along the threads have been drawn, past 1 when they're done
uniform float uGain;
uniform vec3 uInk;
uniform vec3 uAmber;
uniform vec3 uHot;

varying float vSide;
varying float vHw;
varying float vCore;
varying float vU;
varying float vInk;
varying float vHeat;
varying float vDepth;
varying vec4 vSeed;

void main() {
  float px = abs(vSide) * vHw;
  float core = 1.0 - smoothstep(vCore - 0.6, vCore + 0.6, px);
  float glow = exp(-px * px / 7.0);
  // Some run ahead of the others, like a frayed end.
  float behind = uFront * 1.12 - 0.12 * fract(vSeed.x * 7.3 + vSeed.w * 3.1) - vU;
  if (behind < 0.0 || vInk < 0.02) discard;
  float pp = fract(uTime * (0.05 + 0.07 * vSeed.z) + vSeed.w * 7.0) - vU;
  float pulse = (pp >= 0.0 ? exp(-pp * 26.0) : exp(pp * 380.0)) * step(0.5, fract(vSeed.x * 13.7 + vSeed.y * 5.1));
  float body = core + 0.3 * glow;
  vec3 col = uInk * (0.07 + 0.2 * vDepth * vDepth) * body * (1.0 - vHeat);
  col += uAmber * pulse * (1.0 - vHeat) * (core + 0.6 * glow) * (0.25 + 0.4 * vDepth);
  col += uAmber * vHeat * (0.34 + 0.3 * vDepth) * (core + 0.5 * glow);
  col += uHot * exp(-behind * 60.0) * step(uFront, 1.05) * (core + glow) * 0.7;
  gl_FragColor = vec4(col * vInk * uGain, 1.0);
}
`;

export const weaveProgram = (gl: WebGL2RenderingContext) => program(gl, vertex, fragment, ATTRIBUTES);

export class Weave {
  /** 0 to 1 and a bit, as the threads are drawn in. */
  front = 0;
  private mesh: Mesh;
  private texture: WebGLTexture;
  private now: Float32Array;
  private speed: Float32Array;
  private goal: Float32Array;
  private texels: Float32Array;
  private pull: Float32Array;
  private moving = false;
  private placed = false;

  /** `strands` is how many fibres follow each guide thread. */
  constructor(
    private gl: WebGL2RenderingContext,
    private program: Program,
    private points: number,
    private strands: readonly number[],
  ) {
    const rows = strands.length;
    const size = points * rows * PER;
    this.now = new Float32Array(size);
    this.speed = new Float32Array(size);
    this.goal = new Float32Array(size);
    this.texels = new Float32Array(points * rows * 2 * 4);
    // The end on the line leads and the loose end follows, each thread in its own time.
    this.pull = new Float32Array(points * rows);
    for (let r = 0; r < rows; r++) for (let i = 0; i < points; i++) this.pull[r * points + i] = (9.5 - 4 * (i / points)) * (0.85 + 0.35 * chance(r * 3.7 + 5));
    this.mesh = this.fibres();
    this.texture = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA32F, points, rows * 2, 0, gl.RGBA, gl.FLOAT, null);
    for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST);
    for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE);
  }

  private fibres() {
    const { points, strands } = this;
    const total = strands.reduce((a, b) => a + b, 0);
    const at = new Float32Array(total * points * 8);
    const seed = new Float32Array(total * points * 8);
    const index = new Uint32Array(total * (points - 1) * 6);
    let v = 0;
    let ix = 0;
    let n = 0;
    strands.forEach((count, row) => {
      for (let s = 0; s < count; s++) {
        const own = [chance(n * 1.3 + 0.1), count > 1 ? (s + 0.5) / count : chance(n * 4.3 + 0.2), chance(n * 2.1 + 0.7), chance(n * 3.3 + 0.4)];
        n++;
        const base = v;
        for (let i = 0; i < points; i++) {
          for (const side of [-1, 1]) {
            const o = v * 4;
            at[o] = i;
            at[o + 1] = side;
            at[o + 2] = row;
            at[o + 3] = i / (points - 1);
            for (let c = 0; c < 4; c++) seed[o + c] = own[c];
            v++;
          }
        }
        for (let i = 0; i < points - 1; i++, ix += 6) {
          const q = base + i * 2;
          index.set([q, q + 1, q + 2, q + 1, q + 3, q + 2], ix);
        }
      }
    });
    return new Mesh(this.gl, [{ data: at, size: 4 }, { data: seed, size: 4 }], index);
  }

  /** Where the threads should be. They go straight there the first time, or if `still`. */
  aim(threads: readonly Thread[], still: boolean) {
    threads.forEach((t, r) => even(t, this.points, this.goal, r * this.points * PER));
    if (still || !this.placed) {
      this.now.set(this.goal);
      this.speed.fill(0);
    }
    this.placed = true;
    this.moving = true;
  }

  get restless() {
    return this.moving;
  }

  /** Moves everything on by `dt` seconds and hands it to the graphics card. Nothing to do once it's all at rest. */
  step(dt: number) {
    if (!this.moving) return;
    const { now, speed, goal, pull, texels, points } = this;
    // Small, even steps, so a slow frame can't throw the springs.
    const n = Math.max(1, Math.ceil(dt / 0.012));
    const h = dt / n;
    let most = 0;
    for (let p = 0; p < pull.length; p++) {
      const w = pull[p];
      const o = p * PER;
      for (let c = 0; c < PER; c++) {
        // Positions overshoot a little. Light and width just settle.
        const drag = c < 2 ? 1.5 * w : 2 * w;
        let x = now[o + c];
        let v = speed[o + c];
        for (let s = 0; s < n; s++) {
          v += ((goal[o + c] - x) * w * w - v * drag) * h;
          x += v * h;
        }
        now[o + c] = x;
        speed[o + c] = v;
        if (c < 2) most = Math.max(most, Math.abs(v), Math.abs(goal[o + c] - x) * 4);
      }
      const q = (((p / points) | 0) * 2 * points + (p % points)) * 4;
      texels[q] = now[o];
      texels[q + 1] = now[o + 1];
      texels[q + 2] = now[o + 2];
      texels[q + 3] = now[o + 3];
      // Fibres fly apart as they travel, and draw together as they land.
      texels[q + points * 4] = now[o + 4] + Math.min(16, Math.hypot(speed[o], speed[o + 1]) * 0.022);
    }
    if (most < 0.5) this.moving = false;
    const { gl } = this;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.texture);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, points, this.strands.length * 2, gl.RGBA, gl.FLOAT, texels);
  }

  draw(values: Record<string, number | readonly number[]>) {
    if (this.front <= 0) return;
    this.program.use({ ...values, uLast: this.points - 1, uFront: this.front });
    this.program.texture("uPoints", 0, this.texture);
    this.mesh.draw();
  }

  dispose() {
    this.mesh.dispose();
    this.gl.deleteTexture(this.texture);
  }
}
