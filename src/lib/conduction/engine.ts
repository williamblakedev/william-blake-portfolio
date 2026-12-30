import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Mesh,
  OrthographicCamera,
  Scene,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
} from "three";
import * as F from "./figures";
import { Glow } from "./glow";
import { heroFragment, heroVertex, lineFragment, lineVertex } from "./shaders";

export type StageKind = "hero" | "rail" | "spine" | "grid" | "systems" | "terminal";

export type FrameInfo = { signal: number; visible: boolean; mobile: boolean };

/** A request travelling along one link: where it is, how bright, and how lit its server is. */
export type Flight = { id: number; at: number; light: number; glow: number };

export type StageHandle = {
  kind: StageKind;
  el: HTMLElement | null;
  /** For sticky figures: the tall section whose scroll drives the figure. */
  section: HTMLElement | null;
  params: { cut: number; flight?: Flight };
  nodes?: readonly { id: string; slow?: boolean }[];
  onLayout?: (anchors: F.Anchors, size: { w: number; h: number }) => void;
  onFrame?: (f: FrameInfo) => void;
};

type Live = {
  mesh: Mesh;
  mat: ShaderMaterial;
  w: number;
  h: number;
  lx: number;
  fig?: F.Figure;
  signal: number;
};

const INK = new Vector3(0.925, 0.9, 0.855);
const AMBER = new Vector3(1.0, 0.478, 0.18);
const HOT = new Vector3(1.0, 0.82, 0.62);

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);

function lineGeometry(polys: F.Poly[]) {
  let verts = 0;
  let tris = 0;
  for (const p of polys) {
    const n = p.pts.length / 2;
    if (n < 2) continue;
    verts += n * 2;
    tris += (n - 1) * 2;
  }
  const pos = new Float32Array(verts * 3);
  const prev = new Float32Array(verts * 3);
  const next = new Float32Array(verts * 3);
  const a = new Float32Array(verts * 4);
  const b = new Float32Array(verts * 4);
  const extra = new Float32Array(verts * 3);
  const index = new Uint32Array(tris * 3);

  let v = 0;
  let ix = 0;
  for (const p of polys) {
    const pts = p.pts;
    const n = pts.length / 2;
    if (n < 2) continue;
    const cum = new Float32Array(n);
    for (let i = 1; i < n; i++) {
      cum[i] = cum[i - 1] + Math.hypot(pts[i * 2] - pts[i * 2 - 2], pts[i * 2 + 1] - pts[i * 2 - 1]);
    }
    const total = cum[n - 1] || 1;
    const base = v;
    for (let i = 0; i < n; i++) {
      const x = pts[i * 2];
      const y = pts[i * 2 + 1];
      const px = i > 0 ? pts[i * 2 - 2] : 2 * x - pts[2];
      const py = i > 0 ? pts[i * 2 - 1] : 2 * y - pts[3];
      const nx = i < n - 1 ? pts[i * 2 + 2] : 2 * x - pts[i * 2 - 2];
      const ny = i < n - 1 ? pts[i * 2 + 3] : 2 * y - pts[i * 2 - 1];
      const z = p.z?.[i] ?? 0;
      const pz = p.z?.[i - 1] ?? z;
      const nz = p.z?.[i + 1] ?? z;
      const u = cum[i] / total;
      const sway = p.sway ? p.sway(i, n) : 0;
      for (const side of [-1, 1]) {
        pos.set([x, y, z], v * 3);
        prev.set([px, py, pz], v * 3);
        next.set([nx, ny, nz], v * 3);
        a.set([side, u, p.trig, p.speed], v * 4);
        b.set([total, p.kind, p.width, sway], v * 4);
        extra.set([p.seed ?? 0, p.turn ? 1 : 0, p.id ?? -1], v * 3);
        v++;
      }
    }
    for (let i = 0; i < n - 1; i++) {
      const q = base + i * 2;
      index.set([q, q + 1, q + 2, q + 1, q + 3, q + 2], ix);
      ix += 6;
    }
  }

  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aPrev", new BufferAttribute(prev, 3));
  g.setAttribute("aNext", new BufferAttribute(next, 3));
  g.setAttribute("aA", new BufferAttribute(a, 4));
  g.setAttribute("aB", new BufferAttribute(b, 4));
  g.setAttribute("aExtra", new BufferAttribute(extra, 3));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}

function heroGeometry(fibres: number, seg: number) {
  const verts = fibres * (seg + 1) * 2;
  const pos = new Float32Array(verts * 3);
  const seed = new Float32Array(verts * 4);
  const index = new Uint32Array(fibres * seg * 6);
  let v = 0;
  let ix = 0;
  for (let f = 0; f < fibres; f++) {
    const s = [Math.random(), Math.random(), Math.random(), Math.random()];
    const base = v;
    for (let i = 0; i <= seg; i++) {
      for (const side of [-1, 1]) {
        pos[v * 3] = i / seg;
        pos[v * 3 + 1] = side;
        seed.set(s, v * 4);
        v++;
      }
    }
    for (let i = 0; i < seg; i++) {
      const q = base + i * 2;
      index.set([q, q + 1, q + 2, q + 1, q + 3, q + 2], ix);
      ix += 6;
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("aSeed", new BufferAttribute(seed, 4));
  g.setIndex(new BufferAttribute(index, 1));
  return g;
}

export class Engine {
  private renderer: WebGLRenderer;
  private scene = new Scene();
  private camera = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private live = new Map<StageHandle, Live>();
  private raf = 0;
  private disposed = false;
  private t0 = performance.now();
  private size = { w: 0, h: 0, dpr: 0 };
  private mouse = { x: -9999, y: -9999, on: 0, target: 0 };
  private click = { x: -9999, y: -9999, t: -100 };
  private fibres: number;
  private glow: Glow | null = null;
  // Slow devices step down: first the glow goes, then the resolution.
  private quality = 2;
  private pace = { last: 0, slow: 0, n: 0 };
  // Same breakpoint as the CSS (which counts the scrollbar), so layout and engine agree.
  private phone = window.matchMedia("(max-width: 899px)");

  constructor(
    private canvas: HTMLCanvasElement,
    private handles: Set<StageHandle>,
    private lineRef: HTMLElement,
    private reduced: boolean,
  ) {
    this.renderer = new WebGLRenderer({ canvas, antialias: false, alpha: false, powerPreference: "high-performance" });
    this.renderer.setClearColor(0x0b0a08, 1);
    // Show the page colour, not black, until the shaders are ready.
    this.renderer.clear();
    if (Glow.supported(this.renderer)) this.glow = new Glow(this.renderer);
    this.fibres = this.phone.matches ? 90 : 200;
    window.addEventListener("pointermove", this.onMove, { passive: true });
    window.addEventListener("pointerdown", this.onDown, { passive: true });
    document.documentElement.addEventListener("pointerleave", this.onLeave);
    window.addEventListener("blur", this.onLeave);
  }

  /** Compiles the shaders in the background, then draws, so the first frame doesn't block the page. */
  async start() {
    for (const h of this.handles) if (h.el) this.create(h).mesh.visible = false;
    this.renderer.setRenderTarget(this.glow?.target ?? null);
    const lines = this.renderer.compileAsync(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    await Promise.all([lines, this.glow?.compile()]);
    if (this.disposed) return;
    // The clock starts at the first frame, so drop any click made on the old one.
    this.t0 = performance.now();
    this.click.t = -100;
    const loop = () => {
      this.frame();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.raf);
    window.removeEventListener("pointermove", this.onMove);
    window.removeEventListener("pointerdown", this.onDown);
    document.documentElement.removeEventListener("pointerleave", this.onLeave);
    window.removeEventListener("blur", this.onLeave);
    for (const l of this.live.values()) {
      l.mesh.geometry.dispose();
      l.mat.dispose();
    }
    this.live.clear();
    this.glow?.dispose();
    this.renderer.dispose();
  }

  private now() {
    return this.reduced ? 18 : (performance.now() - this.t0) / 1000;
  }

  private onMove = (e: PointerEvent) => {
    if (e.pointerType === "touch") return;
    this.mouse.x = e.clientX;
    this.mouse.y = e.clientY;
    this.mouse.target = 1;
  };

  private onLeave = () => {
    this.mouse.target = 0;
  };

  private onDown = (e: PointerEvent) => {
    // With time frozen the ring would never expand or fade; skip it.
    if (this.reduced) return;
    const target = e.target as Element | null;
    if (target?.closest("a, button, input, select, textarea, label")) return;
    for (const h of this.handles) {
      if (h.kind !== "hero" || !h.el) continue;
      const r = h.el.getBoundingClientRect();
      if (e.clientY >= r.top && e.clientY <= r.bottom) {
        this.click = { x: e.clientX, y: e.clientY, t: this.now() };
      }
    }
  };

  private create(h: StageHandle): Live {
    const common = {
      uRes: { value: new Vector2() },
      uOff: { value: new Vector2() },
      uTime: { value: 0 },
      uOpacity: { value: 1 },
      uInk: { value: INK },
      uAmber: { value: AMBER },
      uHot: { value: HOT },
    };
    let mat: ShaderMaterial;
    let geo: BufferGeometry;
    if (h.kind === "hero") {
      const seg = this.phone.matches ? 160 : 320;
      mat = new ShaderMaterial({
        vertexShader: heroVertex,
        fragmentShader: heroFragment,
        uniforms: {
          ...common,
          uP0: { value: new Vector2() },
          uP1: { value: new Vector2() },
          uP2: { value: new Vector2() },
          uP3: { value: new Vector2() },
          uR: { value: 60 },
          uTight: { value: 0 },
          uMouse: { value: new Vector2(-9999, -9999) },
          uMouseOn: { value: 0 },
          uClickPos: { value: new Vector2(-9999, -9999) },
          uClickT: { value: -100 },
          uSeg: { value: seg },
          uConv: { value: 5 / this.fibres },
        },
      });
      geo = heroGeometry(this.fibres, seg);
    } else {
      mat = new ShaderMaterial({
        vertexShader: lineVertex,
        fragmentShader: lineFragment,
        uniforms: {
          ...common,
          uDraw: { value: 0 },
          uSignal: { value: 0 },
          uCut: { value: 1 },
          uFault: { value: 0 },
          uFade: { value: 1 },
          uAxis: { value: 0 },
          uTurn: { value: 0 },
          uFlight: { value: new Vector4(-1, 0, 0, 0) },
        },
      });
      geo = new BufferGeometry();
    }
    mat.transparent = true;
    mat.depthTest = false;
    mat.depthWrite = false;
    mat.blending = AdditiveBlending;
    const mesh = new Mesh(geo, mat);
    mesh.frustumCulled = false;
    this.scene.add(mesh);
    const l: Live = { mesh, mat, w: -1, h: -1, lx: -1, signal: 0 };
    this.live.set(h, l);
    return l;
  }

  private build(h: StageHandle, l: Live, w: number, hgt: number, lx: number, mobile: boolean) {
    l.w = w;
    l.h = hgt;
    l.lx = lx;
    if (h.kind === "hero") {
      const u = l.mat.uniforms;
      if (mobile) {
        u.uP0.value.set(-0.12 * w, 0.8 * hgt);
        u.uP1.value.set(0.35 * w, 0.72 * hgt);
        u.uP2.value.set(lx, 0.45 * hgt);
      } else {
        u.uP0.value.set(-0.08 * w, 0.73 * hgt);
        u.uP1.value.set(0.36 * w, 0.63 * hgt);
        u.uP2.value.set(lx, 0.26 * hgt);
      }
      u.uP3.value.set(lx, hgt + 1);
      u.uR.value = Math.min(hgt * (mobile ? 0.07 : 0.085), 84);
      return;
    }
    let fig: F.Figure;
    switch (h.kind) {
      case "spine":
        fig = F.spine(w, hgt, lx);
        break;
      case "grid":
        fig = F.grid(w, hgt, lx);
        break;
      case "systems":
        fig = F.systems(w, hgt, lx, h.nodes ?? []);
        break;
      case "terminal":
        fig = F.terminal(w, hgt, lx);
        break;
      default:
        fig = F.rail(w, hgt, lx);
    }
    l.fig = fig;
    l.mesh.geometry.dispose();
    l.mesh.geometry = lineGeometry(fig.polys);
    h.onLayout?.(fig.anchors, { w, h: hgt });
  }

  /** Watch real frame times and step quality down if this device can't keep up. */
  private keepPace() {
    const now = performance.now();
    const dt = now - this.pace.last;
    this.pace.last = now;
    // Ignore the first moments and gaps from a hidden tab.
    if (now - this.t0 < 2500 || dt > 250 || this.quality === 0) return;
    this.pace.n++;
    if (dt > 24) this.pace.slow++;
    if (this.pace.n < 90) return;
    if (this.pace.slow > 45) {
      this.quality--;
      this.glow?.dispose();
      this.glow = null;
      this.renderer.setClearColor(0x0b0a08, 1);
    }
    this.pace.n = 0;
    this.pace.slow = 0;
  }

  private frame() {
    this.keepPace();
    const W = document.documentElement.clientWidth;
    const H = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, this.quality === 0 ? 1.25 : 2);
    if (W !== this.size.w || H !== this.size.h || dpr !== this.size.dpr) {
      this.size = { w: W, h: H, dpr };
      this.renderer.setPixelRatio(dpr);
      this.renderer.setSize(W, H, false);
      this.glow?.resize(this.canvas.width, this.canvas.height);
    }
    const mobile = this.phone.matches;
    const t = this.now();
    const lineX = this.lineRef.getBoundingClientRect().left;
    this.mouse.on += (this.mouse.target - this.mouse.on) * 0.08;

    for (const [h, l] of this.live) {
      if (!this.handles.has(h)) {
        this.scene.remove(l.mesh);
        l.mesh.geometry.dispose();
        l.mat.dispose();
        this.live.delete(h);
      }
    }

    for (const h of this.handles) {
      if (!h.el) continue;
      const l = this.live.get(h) ?? this.create(h);
      const r = h.el.getBoundingClientRect();
      const visible = r.bottom > -40 && r.top < H + 40 && r.width > 0 && r.height > 0;
      l.mesh.visible = visible;
      if (!visible) {
        h.onFrame?.({ signal: l.signal, visible: false, mobile });
        continue;
      }
      const lx = lineX - r.left;
      if (Math.abs(r.width - l.w) > 0.5 || Math.abs(r.height - l.h) > 0.5 || Math.abs(lx - l.lx) > 0.5) {
        this.build(h, l, r.width, r.height, lx, mobile);
      }
      const u = l.mat.uniforms;
      u.uRes.value.set(W, H);
      u.uOff.value.set(r.left, r.top);
      u.uTime.value = t;

      if (h.kind === "hero") {
        const bloom = this.reduced ? 0 : 1 - smooth(clamp01((t - 0.15) / 2.4));
        u.uTight.value = Math.max(clamp01(-r.top / r.height), bloom);
        u.uOpacity.value = this.reduced ? 1 : smooth(clamp01(t / 1.4));
        u.uMouse.value.set(this.mouse.x, this.mouse.y);
        u.uMouseOn.value = this.mouse.on;
        u.uClickPos.value.set(this.click.x, this.click.y);
        u.uClickT.value = this.click.t;
        h.onFrame?.({ signal: 1, visible: true, mobile });
        continue;
      }

      const fig = l.fig!;
      let signal: number;
      let draw: number;
      let fade = 1;
      if (h.kind === "rail" || h.kind === "terminal") {
        const head = H * 0.6;
        const span = h.kind === "terminal" && fig.anchors.end ? fig.anchors.end.y : r.height;
        signal = clamp01((head - r.top) / span);
        draw = 2;
      } else if (!mobile && h.section) {
        const s = h.section.getBoundingClientRect();
        const pIn = clamp01((H * 0.6 - s.top) / (H * 0.6));
        const p = clamp01(-s.top / Math.max(1, s.height - H));
        const pOut = clamp01((H - s.bottom) / (H * 0.4));
        signal = fig.uEntry * pIn + (fig.uExit - fig.uEntry) * p + (1 - fig.uExit) * pOut;
        draw = 1.35 * smooth(clamp01((H - s.top) / (H * 0.9)));
        fade = 1 - 0.85 * smooth(clamp01((H * 0.8 - s.bottom) / (H * 0.6)));
      } else {
        // Phone: the stage is an ordinary block above the text.
        signal = clamp01((H * 0.75 - r.top) / (r.height * 0.95));
        draw = 1.35 * smooth(clamp01((H - r.top) / (H * 0.7)));
      }
      if (this.reduced) draw = 2;
      l.signal = signal;
      u.uSignal.value = signal;
      u.uDraw.value = draw;
      u.uCut.value = h.params.cut;
      u.uFade.value = fade;
      if (fig.axis !== undefined) {
        u.uAxis.value = fig.axis;
        // The figure turns as you scroll through it, and leans a little towards the pointer.
        const lean = this.mouse.on * (this.mouse.x / W - 0.5) * 0.3;
        u.uTurn.value = this.reduced ? 0.35 : (signal - 0.5) * 1.3 + 0.1 * Math.sin(t * 0.4) + lean;
      }
      const flight = h.params.flight;
      if (flight) u.uFlight.value.set(flight.id, flight.at, flight.light, flight.glow);
      if (fig.faultU !== undefined) {
        u.uFault.value = clamp01((signal - fig.faultU) * 40);
      }
      h.onFrame?.({ signal, visible: true, mobile });
    }

    if (this.glow) this.glow.render(this.scene, this.camera, this.reduced ? 0 : Math.floor(t * 14) % 64);
    else this.renderer.render(this.scene, this.camera);
  }
}
