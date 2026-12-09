"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "@/components/Providers";

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uIntro;
  uniform float uScroll;
  uniform float uPx;
  uniform vec3 uMouse;
  uniform float uMouseOn;
  uniform vec3 uWeights;
  attribute vec3 aP0;
  attribute vec3 aP1;
  attribute vec3 aP2;
  attribute vec4 aRand;
  varying float vMix;
  varying float vFade;
  varying float vRand;

  void main() {
    vec3 p = aP0 * uWeights.x + aP1 * uWeights.y + aP2 * uWeights.z;

    // Slow organic flow so the shape never sits still.
    float t = uTime * 0.35;
    p += 0.055 * vec3(
      sin(p.y * 3.1 + t + aRand.x * 6.28),
      sin(p.z * 3.1 + t * 1.3 + aRand.y * 6.28),
      sin(p.x * 3.1 + t * 0.7 + aRand.z * 6.28)
    );

    // Intro: particles spiral in from a scattered cloud.
    float ease = 1.0 - pow(1.0 - clamp(uIntro, 0.0, 1.0), 4.0);
    vec3 scatter = (aRand.xyz - 0.5) * 14.0;
    p = mix(scatter, p, ease);

    // Scroll: the form disperses as you leave the hero.
    p += (aRand.wyx - 0.5) * 6.0 * uScroll * uScroll;

    vec4 world = modelMatrix * vec4(p, 1.0);

    // Cursor repulsion in world space.
    vec3 d = world.xyz - uMouse;
    float falloff = exp(-dot(d.xy, d.xy) * 1.6) * uMouseOn;
    world.xyz += normalize(d + vec3(0.0001)) * falloff * 0.9;
    world.z += falloff * 0.6;

    vec4 mv = viewMatrix * world;
    gl_Position = projectionMatrix * mv;

    float size = (2.4 + aRand.w * 4.2) * (1.0 + falloff * 1.8);
    gl_PointSize = size * uPx * (4.2 / -mv.z);

    vMix = clamp(0.5 + 0.5 * sin(aRand.x * 6.28 + uTime * 0.4) * 0.6 + (p.y * 0.18), 0.0, 1.0);
    vFade = (1.0 - uScroll) * (0.35 + 0.65 * ease);
    vRand = aRand.w;
  }
`;

const FRAG = /* glsl */ `
  uniform vec3 uColA;
  uniform vec3 uColB;
  uniform vec3 uColC;
  uniform float uAlpha;
  varying float vMix;
  varying float vFade;
  varying float vRand;

  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float core = smoothstep(0.5, 0.0, r);
    float a = pow(core, 1.1) * uAlpha * vFade;
    vec3 col = mix(uColA, uColB, vMix);
    col = mix(col, uColC, smoothstep(0.7, 1.0, vRand) * 0.8);
    gl_FragColor = vec4(col, a);
  }
`;

function buildGeometry(count: number) {
  const p0 = new Float32Array(count * 3);
  const p1 = new Float32Array(count * 3);
  const p2 = new Float32Array(count * 3);
  const rand = new Float32Array(count * 4);

  // Deterministic PRNG so the form is identical every load.
  let s = 1337;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const golden = Math.PI * (3 - Math.sqrt(5));
  const knotPoint = (t: number, out: THREE.Vector3) => {
    const P = 2;
    const Q = 3;
    const r = Math.cos(Q * t) + 2;
    out.set(r * Math.cos(P * t), r * Math.sin(P * t), -Math.sin(Q * t));
    return out;
  };
  const k = new THREE.Vector3();
  const k2 = new THREE.Vector3();

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    rand[i * 4] = rnd();
    rand[i * 4 + 1] = rnd();
    rand[i * 4 + 2] = rnd();
    rand[i * 4 + 3] = rnd();

    // 1) Sphere shell (fibonacci) with a little thickness.
    const y = 1 - (i / (count - 1)) * 2;
    const rad = Math.sqrt(1 - y * y);
    const th = golden * i;
    const R = 2.0 * (0.96 + rnd() * 0.08);
    p0[i3] = Math.cos(th) * rad * R;
    p0[i3 + 1] = y * R;
    p0[i3 + 2] = Math.sin(th) * rad * R;

    // 2) (2,3) torus knot tube.
    const t = rnd() * Math.PI * 2;
    knotPoint(t, k).multiplyScalar(0.52);
    knotPoint(t + 0.01, k2).multiplyScalar(0.52);
    const tangent = k2.sub(k).normalize();
    const ref = Math.abs(tangent.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
    const n = new THREE.Vector3().crossVectors(tangent, ref).normalize();
    const b = new THREE.Vector3().crossVectors(tangent, n);
    const a = rnd() * Math.PI * 2;
    const tube = 0.2 * Math.sqrt(rnd());
    p1[i3] = k.x + (n.x * Math.cos(a) + b.x * Math.sin(a)) * tube;
    p1[i3 + 1] = k.y + (n.y * Math.cos(a) + b.y * Math.sin(a)) * tube;
    p1[i3 + 2] = k.z + (n.z * Math.cos(a) + b.z * Math.sin(a)) * tube;

    // 3) Three-armed spiral galaxy, tilted.
    const arm = Math.floor(rnd() * 3);
    const dist = Math.pow(rnd(), 0.7) * 2.3;
    const ang = arm * ((Math.PI * 2) / 3) + dist * 2.1 + (rnd() - 0.5) * 0.45 * (0.4 + dist * 0.3);
    const gx = Math.cos(ang) * dist;
    const gz = Math.sin(ang) * dist;
    const gy = (rnd() - 0.5) * 0.18 * (1.3 - dist * 0.4);
    const tilt = 0.9;
    p2[i3] = gx;
    p2[i3 + 1] = gy * Math.cos(tilt) - gz * Math.sin(tilt);
    p2[i3 + 2] = gy * Math.sin(tilt) + gz * Math.cos(tilt);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(p0.slice(), 3)); // bounds only
  geo.setAttribute("aP0", new THREE.BufferAttribute(p0, 3));
  geo.setAttribute("aP1", new THREE.BufferAttribute(p1, 3));
  geo.setAttribute("aP2", new THREE.BufferAttribute(p2, 3));
  geo.setAttribute("aRand", new THREE.BufferAttribute(rand, 4));
  geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 20); // never frustum-cull
  return geo;
}

const HOLD = 6.5; // seconds each form is held
const BLEND = 2.2; // seconds spent morphing

function Particles({ dark, small }: { dark: boolean; small: boolean }) {
  const group = useRef<THREE.Group>(null);
  const { viewport, gl } = useThree();
  const pointer = useRef({ x: 0, y: 0, tx: 0, ty: 0, on: 0, seen: false });
  const scroll = useRef(0);

  const geometry = useMemo(() => buildGeometry(small ? 16000 : 42000), [small]);
  const [material] = useState(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: VERT,
        fragmentShader: FRAG,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uIntro: { value: 0 },
          uScroll: { value: 0 },
          uPx: { value: 1 },
          uMouse: { value: new THREE.Vector3(99, 99, 0) },
          uMouseOn: { value: 0 },
          uWeights: { value: new THREE.Vector3(1, 0, 0) },
          uColA: { value: new THREE.Color() },
          uColB: { value: new THREE.Color() },
          uColC: { value: new THREE.Color() },
          uAlpha: { value: 1 },
        },
      }),
  );
  const mat = useRef(material);

  useEffect(() => {
    // Additive glow on dark; deeper colours with normal blending on light.
    const m = mat.current;
    m.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    m.uniforms.uColA.value.set(dark ? "#2f8dff" : "#1a56c4");
    m.uniforms.uColB.value.set(dark ? "#8ad0ff" : "#2a9bff");
    m.uniforms.uColC.value.set(dark ? "#ffffff" : "#0b1f33");
    m.uniforms.uAlpha.value = dark ? 0.95 : 0.8;
    m.needsUpdate = true;
  }, [dark]);

  useEffect(() => {
    const onMove = (e: PointerEvent) => {
      const p = pointer.current;
      p.tx = (e.clientX / window.innerWidth) * 2 - 1;
      p.ty = -((e.clientY / window.innerHeight) * 2 - 1);
      p.seen = true;
    };
    const onScroll = () => {
      scroll.current = Math.min(1, Math.max(0, window.scrollY / (window.innerHeight * 0.9)));
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
    };
  }, []);

  useEffect(() => () => {
    geometry.dispose();
    material.dispose();
  }, [geometry, material]);

  const weightsFor = (time: number, out: THREE.Vector3) => {
    const period = HOLD + BLEND;
    const idx = Math.floor(time / period) % 3;
    const local = time % period;
    const f = local < HOLD ? 0 : local - HOLD;
    const e = THREE.MathUtils.smootherstep(f / BLEND, 0, 1);
    out.set(0, 0, 0);
    const a = idx;
    const b = (idx + 1) % 3;
    out.setComponent(a, 1 - e);
    out.setComponent(b, e);
    return out;
  };

  useFrame((state, delta) => {
    const u = mat.current.uniforms;
    const time = state.clock.elapsedTime;
    const p = pointer.current;
    const wide = viewport.width / viewport.height > 1.15;

    u.uTime.value = time;
    u.uIntro.value = Math.min(1, time / 2.6);
    u.uScroll.value = scroll.current;
    u.uPx.value = gl.getPixelRatio();
    weightsFor(time, u.uWeights.value);

    // Smooth the pointer and project it onto the z=0 plane.
    const k = 1 - Math.exp(-delta * 8);
    p.x += (p.tx - p.x) * k;
    p.y += (p.ty - p.y) * k;
    p.on += ((p.seen ? 1 : 0) - p.on) * k;
    u.uMouse.value.set((p.x * viewport.width) / 2, (p.y * viewport.height) / 2, 0);
    u.uMouseOn.value = p.on;

    const g = group.current;
    if (g) {
      const targetX = wide ? viewport.width * 0.1 : 0;
      g.position.x += (targetX - g.position.x) * k;
      g.position.y = scroll.current * 0.8;
      const s = (wide ? 0.95 : 0.7) * (1 + scroll.current * 0.25);
      g.scale.setScalar(s);
      g.rotation.y = time * 0.09 + p.x * 0.35;
      g.rotation.x = -p.y * 0.2 + Math.sin(time * 0.15) * 0.08;
      g.rotation.z = scroll.current * 0.4;
    }
  });

  return (
    <group ref={group}>
      <points geometry={geometry} material={material} frustumCulled={false} />
    </group>
  );
}

export default function HeroScene3D() {
  const { theme } = useTheme();
  const wrapper = useRef<HTMLDivElement>(null);
  const small = typeof window !== "undefined" && window.matchMedia("(max-width: 768px)").matches;

  // Pause rendering entirely once the hero is off-screen.
  const frameloop = useRef<"always" | "never">("always");
  const invalidateRef = useRef<(() => void) | null>(null);
  useEffect(() => {
    const el = wrapper.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => {
      frameloop.current = entry.isIntersecting ? "always" : "never";
      invalidateRef.current?.();
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={wrapper} aria-hidden="true" className="hero-3d pointer-events-none absolute inset-0">
      <Canvas
        dpr={[1, small ? 1.5 : 2]}
        camera={{ position: [0, 0, 5], fov: 45 }}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
        frameloop="always"
        onCreated={({ gl, setFrameloop }) => {
          gl.setClearColor(0x000000, 0);
          invalidateRef.current = () => setFrameloop(frameloop.current);
        }}
      >
        <Particles dark={theme === "dark"} small={small} />
      </Canvas>
    </div>
  );
}
