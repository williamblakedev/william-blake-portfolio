import { Mesh, Program } from "./gl";
import type { Bar } from "./figures";

// The power line's sky, and the poles that stand black against it. Drawn
// straight to the screen, under the light, so the glow never washes them out.

const skyVertex = /* glsl */ `
attribute vec2 position;
uniform vec2 uRes;
uniform vec2 uOff;
uniform vec2 uSize;
varying vec2 vAt;
void main() {
  vAt = (position * 0.5 + 0.5) * uSize;
  vec2 s = uOff + vAt;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
}
`;

const skyFragment = /* glsl */ `
uniform vec2 uSize;
uniform float uHorizon; // px from the stage's top
uniform vec2 uSun;      // where the light is strongest, px
uniform float uNight;   // 0 dusk, 1 dark
uniform float uTime;
uniform float uPower; // 0 while the line is broken
uniform vec3 uFloor; // the page's black, unless the glow is about to add it
varying vec2 vAt;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 4; i++) { v += a * noise(p); p = p * 2.03 + 17.1; a *= 0.5; }
  return v;
}

void main() {
  float k = uHorizon;
  float t = clamp(vAt.y / k, 0.0, 1.0);
  // The dark comes down from the top as the day goes.
  float e = clamp((t - uNight * 0.42) / (1.0 - uNight * 0.42), 0.0, 1.0);
  vec3 c = mix(vec3(0.0), vec3(0.20, 0.035, 0.02), smoothstep(0.06, 0.5, e));
  c = mix(c, vec3(0.74, 0.17, 0.03), smoothstep(0.38, 0.8, e));
  c = mix(c, vec3(1.0, 0.46, 0.14), smoothstep(0.68, 0.97, e));
  vec2 d = (vAt - uSun) / k;
  c += vec3(0.55, 0.34, 0.16) * exp(-dot(d * vec2(1.0, 2.6), d * vec2(1.0, 2.6)) * 5.0) * smoothstep(0.3, 1.0, e);
  // Long thin cloud, lit from underneath.
  float cl = fbm(vec2(vAt.x / k * 1.5 + uTime * 0.006, t * 9.0 - vAt.x / k * 0.7));
  float bank = smoothstep(0.48, 0.78, cl) * smoothstep(0.2, 0.55, t) * (1.0 - smoothstep(0.86, 1.0, t));
  c = mix(c, c * 0.42 + vec3(0.09, 0.012, 0.01), bank * 0.75);
  c *= 1.0 - 0.72 * uNight;

  // Two ranges of hills, then the ground, which is the page's own black.
  float x = vAt.x / k;
  float far = k * (0.945 - 0.05 * fbm(vec2(x * 2.2 + 3.0, 1.0)) - 0.02 * fbm(vec2(x * 9.0, 4.0)));
  float near = k * (1.005 - 0.045 * fbm(vec2(x * 3.1 + 11.0, 8.0)) - 0.008 * fbm(vec2(x * 40.0, 2.0)));
  c = mix(c, vec3(0.34, 0.075, 0.025) * (1.0 - 0.78 * uNight), smoothstep(-1.0, 1.0, vAt.y - far));
  c *= 1.0 - smoothstep(-0.7, 0.7, vAt.y - near);
  c += (hash(gl_FragCoord.xy + fract(uTime) * 71.0) - 0.5) * 0.028 * smoothstep(0.02, 0.2, c.r);
  gl_FragColor = vec4(max(c, 0.0) * mix(0.05, 1.0, uPower) + uFloor, 1.0);
}
`;

const barVertex = /* glsl */ `
attribute vec2 position;
attribute vec4 aBar; // unit normal, side, half width
uniform vec2 uRes;
uniform vec2 uOff;
varying float vPx;
varying float vHalf;
void main() {
  float reach = aBar.w + 1.0;
  vec2 s = uOff + position + aBar.xy * aBar.z * reach;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);
  vPx = aBar.z * reach;
  vHalf = aBar.w;
}
`;

const barFragment = /* glsl */ `
varying float vPx;
varying float vHalf;
void main() {
  // Wires thinner than a pixel fade rather than flicker.
  float a = (1.0 - smoothstep(max(vHalf, 0.5) - 0.5, max(vHalf, 0.5) + 0.5, abs(vPx))) * min(1.0, vHalf * 2.0 + 0.25);
  gl_FragColor = vec4(0.035, 0.03, 0.025, a);
}
`;

export function barMesh(gl: WebGL2RenderingContext, bars: readonly Bar[]) {
  const pos = new Float32Array(bars.length * 8);
  const bar = new Float32Array(bars.length * 16);
  const index = new Uint32Array(bars.length * 6);
  bars.forEach(([x0, y0, w0, x1, y1, w1], i) => {
    const l = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / l;
    const ny = (x1 - x0) / l;
    [[x0, y0, w0, -1], [x0, y0, w0, 1], [x1, y1, w1, -1], [x1, y1, w1, 1]].forEach(([x, y, w, side], k) => {
      pos.set([x, y], (i * 4 + k) * 2);
      bar.set([nx, ny, side, w / 2], (i * 4 + k) * 4);
    });
    const v = i * 4;
    index.set([v, v + 1, v + 2, v + 1, v + 3, v + 2], i * 6);
  });
  return new Mesh(gl, [{ data: pos, size: 2 }, { data: bar, size: 4 }], index);
}

export type Scene = { bars: Mesh; off: readonly number[]; size: readonly [number, number]; horizon: number; sun: readonly [number, number]; night: number };

export class Dusk {
  private sky: Program;
  private bar: Program;
  private quad: Mesh;

  constructor(private gl: WebGL2RenderingContext) {
    this.sky = new Program(gl, skyVertex, skyFragment, ["position"]);
    this.bar = new Program(gl, barVertex, barFragment, ["position", "aBar"]);
    this.quad = new Mesh(gl, [{ data: new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), size: 2 }], new Uint32Array([0, 1, 2, 1, 3, 2]));
  }

  get programs() {
    return [this.sky, this.bar];
  }

  draw(s: Scene, res: readonly number[], time: number, floor: readonly number[], power: number) {
    const { gl } = this;
    gl.disable(gl.CULL_FACE);
    gl.disable(gl.BLEND);
    this.sky.use({ uRes: res, uOff: s.off, uSize: s.size, uHorizon: s.horizon, uSun: s.sun, uNight: s.night, uTime: time, uFloor: floor, uPower: power });
    this.quad.draw();
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    this.bar.use({ uRes: res, uOff: s.off });
    s.bars.draw();
    gl.enable(gl.CULL_FACE);
  }

  dispose() {
    [this.sky, this.bar, this.quad].forEach((x) => x.dispose());
  }
}
