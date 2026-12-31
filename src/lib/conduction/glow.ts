import { Mesh, Program, Target } from "./gl";

// Light that spreads. The lines are drawn into a high-range buffer, blurred
// down and back up through a chain of smaller ones, and added on top.

const LEVELS = 5;

const vertex = /* glsl */ `
attribute vec2 position;
varying vec2 vUv;
void main() {
  vUv = position * 0.5 + 0.5;
  gl_Position = vec4(position, 0.0, 1.0);
}
`;

const down = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uPx;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uTex, vUv).rgb * 4.0;
  c += texture2D(uTex, vUv + uPx * vec2(-1.0, -1.0)).rgb;
  c += texture2D(uTex, vUv + uPx * vec2(1.0, -1.0)).rgb;
  c += texture2D(uTex, vUv + uPx * vec2(-1.0, 1.0)).rgb;
  c += texture2D(uTex, vUv + uPx * vec2(1.0, 1.0)).rgb;
  gl_FragColor = vec4(c / 8.0, 1.0);
}
`;

const up = /* glsl */ `
uniform sampler2D uTex;
uniform vec2 uPx;
varying vec2 vUv;
void main() {
  vec3 c = texture2D(uTex, vUv + uPx * vec2(-1.0, 0.0)).rgb;
  c += texture2D(uTex, vUv + uPx * vec2(1.0, 0.0)).rgb;
  c += texture2D(uTex, vUv + uPx * vec2(0.0, -1.0)).rgb;
  c += texture2D(uTex, vUv + uPx * vec2(0.0, 1.0)).rgb;
  c += (texture2D(uTex, vUv + uPx * vec2(-0.5, -0.5)).rgb
      + texture2D(uTex, vUv + uPx * vec2(0.5, -0.5)).rgb
      + texture2D(uTex, vUv + uPx * vec2(-0.5, 0.5)).rgb
      + texture2D(uTex, vUv + uPx * vec2(0.5, 0.5)).rgb) * 2.0;
  gl_FragColor = vec4(c / 12.0, 1.0);
}
`;

const composite = /* glsl */ `
uniform sampler2D uTex;
uniform sampler2D uGlow;
uniform float uTick;
uniform vec4 uPaper; // top, bottom, the line's x and the flare's height, in device px from the top left
uniform float uOpen;
uniform float uPower; // 0 while the line is broken
uniform vec3 uScreen; // width, height, device px per CSS px
varying vec2 vUv;

float hash(vec2 p) {
  uvec2 q = uvec2(p) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  n ^= n >> 15;
  n *= 2246822519u;
  n ^= n >> 13;
  return float(n) / 4294967295.0;
}

// How wide the light has opened at this height: a hair at the line, then all the way across.
float flare(float y) {
  // Past the flare it keeps widening, so a half-open sheet has no corner in it.
  float a = clamp((y - uPaper.x) / uPaper.w, 0.0, 4.0);
  float b = clamp((uPaper.y - y) / uPaper.w, 0.0, 4.0);
  return min(pow(a, 2.6) * uOpen, pow(b, 2.6));
}

void main() {
  vec3 page = vec3(11.0, 10.0, 8.0) / 255.0;
  vec3 light = texture2D(uTex, vUv).rgb;
  vec3 c = page + light + texture2D(uGlow, vUv).rgb * 0.11;
  // Leave ordinary values alone and roll the hottest ones off gently.
  vec3 over = max(c - 0.8, 0.0);
  c = min(c, 0.8) + 0.2 * (1.0 - exp(-over / 0.2));
  // Fine grain, a little stronger in the light. It also hides banding.
  float g = hash(gl_FragCoord.xy + uTick * 117.0) - 0.5;
  float sheet = 0.0;

  if (uOpen > 0.0) {
    vec2 at = vec2(gl_FragCoord.x, uScreen.y - gl_FragCoord.y);
    float px = uScreen.z;
    float side = at.x < uPaper.z ? uPaper.z : uScreen.x - uPaper.z;
    float f = flare(at.y);
    float half_ = f * (side + 60.0 * px);
    float slope = (flare(at.y + px) - flare(at.y - px)) * (side + 60.0 * px) / (2.0 * px);
    // Px inside the edge, measured across it.
    float d = (half_ - abs(at.x - uPaper.z)) / sqrt(1.0 + slope * slope);
    float in_ = f > 0.0 ? clamp(d + 0.5, 0.0, 1.0) : 0.0;
    // Paper is only as bright as the light on it.
    vec3 paper = vec3(0.945, 0.922, 0.875) * mix(0.06, 1.0, uPower);
    // The line runs on as ink.
    paper = mix(paper, vec3(0.91, 0.33, 0.04), clamp(light.r * 1.15, 0.0, 1.0));
    // It's still light at the edge.
    float hot = exp(-max(d, 0.0) / (26.0 * px));
    paper = mix(paper, vec3(1.0, 0.66, 0.36), hot * 0.85 * uPower);
    // The glow outside comes up along the line, so it has no edge of its own.
    float rise = smoothstep(0.0, 0.5, min((at.y - uPaper.x) / uPaper.w * sqrt(uOpen), (uPaper.y - at.y) / uPaper.w));
    float near = rise * (exp(min(d, 0.0) / (46.0 * px)) + 0.6 * exp(min(d, 0.0) / (9.0 * px)));
    c += vec3(1.0, 0.42, 0.13) * near * 0.5 * uPower * (1.0 - in_);
    c = mix(c, paper, in_);
    sheet = in_;
  }
  c += g * (sheet > 0.5 ? 0.022 : 0.012 + 0.05 * min(max(c.r, c.b), 0.6));
  gl_FragColor = vec4(c, sheet);
}
`;

/** The sheet the line opens into: CSS px from the top of the screen, and how far open, 0 to 1. */
export type Paper = { top: number; bottom: number; line: number; flare: number; open: number };

export class Glow {
  private tri: Mesh;
  private base: Target;
  private mips: Target[];
  private down: Program;
  private up: Program;
  private out: Program;

  /** Needs float render targets; without them the caller draws straight to screen. */
  static supported(gl: WebGL2RenderingContext) {
    return !!(gl.getExtension("EXT_color_buffer_float") ?? gl.getExtension("EXT_color_buffer_half_float"));
  }

  constructor(private gl: WebGL2RenderingContext) {
    this.base = new Target(gl);
    this.mips = Array.from({ length: LEVELS }, () => new Target(gl));
    this.down = new Program(gl, vertex, down, ["position"]);
    this.up = new Program(gl, vertex, up, ["position"]);
    this.out = new Program(gl, vertex, composite, ["position"]);
    this.tri = new Mesh(gl, [{ data: new Float32Array([-1, -1, 3, -1, -1, 3]), size: 2 }], new Uint32Array([0, 1, 2]));
  }

  get programs() {
    return [this.down, this.up, this.out];
  }

  resize(w: number, h: number) {
    this.base.resize(w, h);
    for (const m of this.mips) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      m.resize(w, h);
    }
  }

  private pass(program: Program, from: Target, to: Target) {
    to.bind();
    program.use({ uPx: [1 / from.width, 1 / from.height] });
    program.texture("uTex", 0, from.texture);
    this.tri.draw();
  }

  /** `draw` paints the lines. Only light goes in the buffer; it's added to what's on screen at the end, with the page colour. */
  render(draw: () => void, tick: number, width: number, height: number, dpr: number, paper: Paper | null, power: number) {
    const { gl, base, mips } = this;
    base.bind();
    gl.clearColor(0, 0, 0, 1);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.enable(gl.BLEND);
    draw();

    gl.disable(gl.BLEND);
    mips.forEach((m, i) => this.pass(this.down, i ? mips[i - 1] : base, m));
    gl.enable(gl.BLEND);
    for (let i = LEVELS - 1; i > 0; i--) this.pass(this.up, mips[i], mips[i - 1]);

    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    // Light adds to the sky behind it. Paper covers it.
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const p = paper ?? { top: 0, bottom: 0, line: 0, flare: 1, open: 0 };
    this.out.use({ uTick: tick, uPaper: [p.top, p.bottom, p.line, p.flare].map((v) => v * dpr), uOpen: p.open, uPower: power, uScreen: [width, height, dpr] });
    this.out.texture("uTex", 0, base.texture);
    this.out.texture("uGlow", 1, mips[0].texture);
    this.tri.draw();
    gl.blendFunc(gl.ONE, gl.ONE);
  }

  dispose() {
    [this.base, ...this.mips, this.tri, ...this.programs].forEach((x) => x.dispose());
  }
}
