import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  HalfFloatType,
  LinearFilter,
  Mesh,
  NoBlending,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  WebGLRenderTarget,
  type WebGLRenderer,
} from "three";

// Light that spreads. The lines are drawn into a high-range buffer, blurred
// down and back up through a chain of smaller ones, and added on top.

const LEVELS = 5;

const vertex = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = position.xy * 0.5 + 0.5;
  gl_Position = vec4(position.xy, 0.0, 1.0);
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
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private tri: Mesh;
  private base: WebGLRenderTarget;
  private mips: WebGLRenderTarget[] = [];
  private downMat: ShaderMaterial;
  private upMat: ShaderMaterial;
  private outMat: ShaderMaterial;

  /** Needs float render targets; without them the caller draws straight to screen. */
  static supported(renderer: WebGLRenderer) {
    return renderer.extensions.has("EXT_color_buffer_float") || renderer.extensions.has("EXT_color_buffer_half_float");
  }

  constructor(private renderer: WebGLRenderer) {
    const target = () =>
      new WebGLRenderTarget(1, 1, { type: HalfFloatType, minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false });
    this.base = target();
    for (let i = 0; i < LEVELS; i++) this.mips.push(target());
    const pass = (fragmentShader: string, uniforms: ShaderMaterial["uniforms"]) =>
      new ShaderMaterial({ vertexShader: vertex, fragmentShader, uniforms, depthTest: false, depthWrite: false, blending: NoBlending });
    this.downMat = pass(down, { uTex: { value: null }, uPx: { value: new Vector2() } });
    this.upMat = pass(up, { uTex: { value: null }, uPx: { value: new Vector2() } });
    this.upMat.blending = AdditiveBlending;
    this.upMat.transparent = true;
    this.outMat = pass(composite, { uTex: { value: this.base.texture }, uGlow: { value: this.mips[0].texture }, uTick: { value: 0 } });
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    this.tri = new Mesh(g, this.downMat);
    this.tri.frustumCulled = false;
    this.scene.add(this.tri);
  }

  /** The buffer the lines are drawn into. */
  get target() {
    return this.base;
  }

  /** Start compiling every pass now, for the target it will draw to. */
  compile() {
    const passes: [ShaderMaterial, WebGLRenderTarget | null][] = [
      [this.downMat, this.mips[0]],
      [this.upMat, this.mips[0]],
      [this.outMat, null],
    ];
    const done = passes.map(([mat, to]) => {
      this.tri.material = mat;
      this.renderer.setRenderTarget(to);
      return this.renderer.compileAsync(this.scene, this.camera);
    });
    this.renderer.setRenderTarget(null);
    return Promise.all(done);
  }

  resize(w: number, h: number) {
    this.base.setSize(w, h);
    for (const m of this.mips) {
      w = Math.max(1, Math.round(w / 2));
      h = Math.max(1, Math.round(h / 2));
      m.setSize(w, h);
    }
  }

  private pass(mat: ShaderMaterial, to: WebGLRenderTarget | null) {
    this.tri.material = mat;
    this.renderer.setRenderTarget(to);
    this.renderer.render(this.scene, this.camera);
  }

  render(scene: Scene, camera: OrthographicCamera, tick: number) {
    const r = this.renderer;
    // Only light goes in the buffer; the page colour is added at the end.
    r.setClearColor(0x000000, 1);
    r.setRenderTarget(this.base);
    r.render(scene, camera);

    r.autoClear = false;
    let from = this.base;
    for (const m of this.mips) {
      this.downMat.uniforms.uTex.value = from.texture;
      this.downMat.uniforms.uPx.value.set(1 / from.width, 1 / from.height);
      this.pass(this.downMat, m);
      from = m;
    }
    for (let i = LEVELS - 1; i > 0; i--) {
      const m = this.mips[i];
      this.upMat.uniforms.uTex.value = m.texture;
      this.upMat.uniforms.uPx.value.set(1 / m.width, 1 / m.height);
      this.pass(this.upMat, this.mips[i - 1]);
    }
    this.outMat.uniforms.uTick.value = tick;
    this.pass(this.outMat, null);
    r.autoClear = true;
  }

  dispose() {
    this.base.dispose();
    this.mips.forEach((m) => m.dispose());
    this.tri.geometry.dispose();
    [this.downMat, this.upMat, this.outMat].forEach((m) => m.dispose());
  }
}
