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
varying vec2 vUv;

float hash(vec2 p) {
  uvec2 q = uvec2(p) * uvec2(1597334673u, 3812015801u);
  uint n = (q.x ^ q.y) * 1597334673u;
  n ^= n >> 15;
  n *= 2246822519u;
  n ^= n >> 13;
  return float(n) / 4294967295.0;
}

void main() {
  vec3 page = vec3(11.0, 10.0, 8.0) / 255.0;
  vec3 c = page + texture2D(uTex, vUv).rgb + texture2D(uGlow, vUv).rgb * 0.11;
  // Leave ordinary values alone and roll the hottest ones off gently.
  vec3 over = max(c - 0.8, 0.0);
  c = min(c, 0.8) + 0.2 * (1.0 - exp(-over / 0.2));
  // Fine grain, a little stronger in the light. It also hides banding.
  float g = hash(gl_FragCoord.xy + uTick * 117.0) - 0.5;
  c += g * (0.012 + 0.05 * min(max(c.r, c.b), 0.6));
  gl_FragColor = vec4(c, 1.0);
}
`;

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

  /** `draw` paints the lines. Only light goes in the buffer; the page colour is added at the end. */
  render(draw: () => void, tick: number, width: number, height: number) {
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

    gl.disable(gl.BLEND);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, width, height);
    this.out.use({ uTick: tick });
    this.out.texture("uTex", 0, base.texture);
    this.out.texture("uGlow", 1, mips[0].texture);
    this.tri.draw();
  }

  dispose() {
    [this.base, ...this.mips, this.tri, ...this.programs].forEach((x) => x.dispose());
  }
}
