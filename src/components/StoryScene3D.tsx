"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { useTheme } from "@/components/Providers";

/*
 * One persistent scene behind the whole page, driven by scroll:
 *   stage 0  portrait  - the hero photo, rebuilt from particles
 *   stage 1  network   - it dissolves into a living system of connected nodes
 *   stage 2  signal    - the network converges into a knot at the contact section
 */

const VERT = /* glsl */ `
  uniform float uTime;
  uniform float uIntro;
  uniform float uStage;
  uniform float uDim;
  uniform float uPx;
  uniform float uScale;
  uniform float uSpacing;
  uniform float uLight;
  uniform float uActive;
  uniform float uActiveAmt;
  uniform float uMouseOn;
  uniform float uClickT;
  uniform vec4 uRect;
  uniform vec3 uMouse;
  uniform vec3 uClick;
  uniform vec2 uTilt;
  uniform vec3 uNetOff;
  uniform float uNetScale;
  uniform float uKnotScale;
  uniform mat3 uRotNet;
  uniform mat3 uRotKnot;
  uniform vec3 uKA;
  uniform vec3 uKB;

  attribute vec3 aPort;
  attribute vec3 aCol;
  attribute vec3 aNet;
  attribute vec3 aKnot;
  attribute vec3 aTint;
  attribute vec3 aInfo; // node index, kind (0 cluster / 1 edge), radial or edge t
  attribute vec4 aRand;

  varying vec3 vCol;
  varying float vAlpha;

  void main() {
    // Per-particle stagger that only exists while a transition is in flight.
    float fr = fract(uStage);
    float bell = sin(3.14159265 * fr);
    float s = clamp(uStage + (aRand.x - 0.5) * 0.9 * bell, 0.0, 2.0);
    float f1 = smoothstep(0.0, 1.0, clamp(s, 0.0, 1.0));
    float f2 = smoothstep(0.0, 1.0, clamp(s - 1.0, 0.0, 1.0));

    vec3 pP = vec3(uRect.xy + aPort.xy * uRect.zw, aPort.z * uRect.z * 0.32);
    pP.xy += uTilt * aPort.z * uRect.z * 0.18;
    vec3 pN = uRotNet * (aNet * uNetScale) + uNetOff;
    vec3 pK = uRotKnot * (aKnot * uKnotScale);

    vec3 p = mix(mix(pP, pN, f1), pK, f2);

    // Particles in flight swirl instead of travelling in straight lines.
    float transit = sin(3.14159265 * fract(s)) * step(0.0001, fract(s));
    p += transit * 0.9 * (aRand.z * 0.8 + 0.3) * vec3(
      sin(p.y * 1.7 + aRand.y * 6.28 + uTime * 0.6),
      sin(p.z * 1.7 + aRand.x * 6.28 + uTime * 0.5),
      sin(p.x * 1.7 + aRand.z * 6.28 + uTime * 0.4)
    );

    // Gentle living drift: nearly still on the portrait, freer in the network.
    float amp = 0.006 + 0.04 * max(f1, f2);
    float t = uTime * 0.35;
    p += amp * vec3(
      sin(p.y * 3.1 + t + aRand.x * 6.28),
      sin(p.z * 3.1 + t * 1.3 + aRand.y * 6.28),
      sin(p.x * 3.1 + t * 0.7 + aRand.z * 6.28)
    );

    // Intro: a scattered cloud pulls itself into the portrait.
    float ie = clamp(uIntro * 1.45 - aRand.w * 0.45, 0.0, 1.0);
    float ease = 1.0 - pow(1.0 - ie, 4.0);
    vec3 scatter = (aRand.xyz - 0.5) * vec3(18.0, 11.0, 9.0);
    p = mix(scatter, p, ease);

    // Cursor repulsion.
    vec3 d = p - uMouse;
    float fall = exp(-dot(d.xy, d.xy) * 4.0) * uMouseOn;
    p += normalize(d + vec3(0.0001)) * fall * 0.55;
    p.z += fall * 0.5;

    // Click shockwave.
    float ct = uTime - uClickT;
    if (ct > 0.0 && ct < 3.0) {
      vec2 cd = p.xy - uClick.xy;
      float ring = exp(-pow((length(cd) - ct * 3.2) * 2.6, 2.0)) * exp(-ct * 1.1);
      p.xy += normalize(cd + vec2(0.0001)) * ring * 0.7;
      p.z += ring * 0.6;
    }

    vec4 mv = viewMatrix * vec4(p, 1.0);
    gl_Position = projectionMatrix * mv;

    // Network energy: pulses travel along the links, active node glows.
    float pulse = 0.0;
    if (aInfo.y > 0.5) {
      float ph = fract(aInfo.z - uTime * 0.16 + aRand.z);
      pulse = smoothstep(0.93, 1.0, ph) + smoothstep(0.07, 0.0, ph);
    }
    float core = aInfo.y < 0.5 ? pow(1.0 - aInfo.z, 3.0) : 0.0;
    float act = uActiveAmt * (1.0 - smoothstep(0.0, 0.6, abs(aInfo.x - uActive)));
    float energy = (1.0 + 2.2 * pulse + 1.6 * act) * f1;

    float sizeP = uSpacing * 1.75;
    float sizeN = (0.011 + aRand.w * 0.02) * (1.0 + 1.5 * core + 1.2 * pulse + 1.0 * act);
    float sizeK = 0.012 + aRand.w * 0.02;
    float size = mix(mix(sizeP, sizeN, f1), sizeK, f2) * (1.0 + fall * 1.6);
    gl_PointSize = max(1.0, uPx * size * uScale / -mv.z);

    // Colour per act.
    vec3 pc = pow(aCol, vec3(0.65)) * 1.1 + vec3(0.06, 0.1, 0.17) * (1.0 - uLight);
    vec3 nc = aTint * (1.0 + 0.35 * core + 0.8 * pulse + 0.7 * act);
    vec3 kc = mix(uKA, uKB, 0.5 + 0.5 * sin(aRand.x * 6.28 + aKnot.y * 1.5 + uTime * 0.3));
    nc = mix(nc, nc * 0.55, uLight);
    vCol = mix(mix(pc, nc, f1), kc, f2);

    float netA = mix(1.0, uDim, f1);
    vAlpha = netA * (0.3 + 0.7 * ease) * clamp(0.55 + 0.45 * energy, 0.0, 1.6);
  }
`;

const FRAG = /* glsl */ `
  varying vec3 vCol;
  varying float vAlpha;

  void main() {
    float r = length(gl_PointCoord - 0.5);
    if (r > 0.5) discard;
    float a = pow(smoothstep(0.5, 0.0, r), 1.15) * vAlpha;
    gl_FragColor = vec4(vCol, a);
  }
`;

type Built = { geometry: THREE.BufferGeometry; cols: number; rows: number };

// Eight nodes: a hub (the systems I connect) and satellites around it.
const NODE_TINTS = ["#e8f6ff", "#4aa8ff", "#8ad0ff", "#8b8dff", "#5ee6d0", "#4aa8ff", "#a7c8ff", "#6fe0ff"];

function nodeLayout() {
  const nodes: { p: THREE.Vector3; r: number; w: number; tint: THREE.Color }[] = [
    { p: new THREE.Vector3(0, 0, 0), r: 0.5, w: 3, tint: new THREE.Color(NODE_TINTS[0]) },
  ];
  for (let k = 0; k < 7; k++) {
    const a = (k / 7) * Math.PI * 2 + 0.4;
    const rad = 2.2 + (k % 3) * 0.5;
    nodes.push({
      p: new THREE.Vector3(Math.cos(a) * rad * 1.3, Math.sin(a) * rad * 0.62, (((k * 1.7) % 3) - 1.5) * 0.75),
      r: 0.24 + (k % 2) * 0.07,
      w: 1,
      tint: new THREE.Color(NODE_TINTS[k + 1]),
    });
  }
  const edges: [number, number][] = [];
  for (let k = 1; k <= 7; k++) edges.push([0, k]);
  for (let k = 1; k <= 7; k += 2) edges.push([k, (k % 7) + 1]);
  edges.push([2, 5], [3, 6]);
  return { nodes, edges };
}

function buildGeometry(cols: number, rows: number, px: Uint8ClampedArray): Built {
  const count = cols * rows;
  const aPort = new Float32Array(count * 3);
  const aCol = new Float32Array(count * 3);
  const aNet = new Float32Array(count * 3);
  const aKnot = new Float32Array(count * 3);
  const aTint = new Float32Array(count * 3);
  const aInfo = new Float32Array(count * 3);
  const aRand = new Float32Array(count * 4);

  let seed = 1337;
  const rnd = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  const { nodes, edges } = nodeLayout();
  const totalW = nodes.reduce((a, n) => a + n.w, 0);
  const pickNode = () => {
    let r = rnd() * totalW;
    for (let i = 0; i < nodes.length; i++) {
      r -= nodes[i].w;
      if (r <= 0) return i;
    }
    return 0;
  };

  const knot = (t: number, out: THREE.Vector3) => {
    const r = Math.cos(3 * t) + 2;
    return out.set(r * Math.cos(2 * t), r * Math.sin(2 * t), -Math.sin(3 * t));
  };
  const k1 = new THREE.Vector3();
  const k2 = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);
  const tmp = new THREE.Color();

  for (let i = 0; i < count; i++) {
    const i3 = i * 3;
    for (let j = 0; j < 4; j++) aRand[i * 4 + j] = rnd();

    // Portrait: a jittered grid carrying the photo's own colour and relief.
    const gx = i % cols;
    const gy = Math.floor(i / cols);
    const o = (gy * cols + gx) * 4;
    const r = px[o] / 255;
    const g = px[o + 1] / 255;
    const b = px[o + 2] / 255;
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    aPort[i3] = (gx + 0.5 + (rnd() - 0.5) * 0.4) / cols - 0.5;
    aPort[i3 + 1] = 0.5 - (gy + 0.5 + (rnd() - 0.5) * 0.4) / rows;
    aPort[i3 + 2] = (lum - 0.5) * 0.6;
    aCol[i3] = r;
    aCol[i3 + 1] = g;
    aCol[i3 + 2] = b;

    // Network: dense node clusters joined by bowed filaments.
    if (rnd() < 0.5) {
      const ni = pickNode();
      const n = nodes[ni];
      const frac = Math.pow(rnd(), 1.6);
      const th = rnd() * Math.PI * 2;
      const ph = Math.acos(2 * rnd() - 1);
      const rad = n.r * (0.25 + frac * 1.6);
      aNet[i3] = n.p.x + Math.sin(ph) * Math.cos(th) * rad;
      aNet[i3 + 1] = n.p.y + Math.cos(ph) * rad;
      aNet[i3 + 2] = n.p.z + Math.sin(ph) * Math.sin(th) * rad;
      aInfo[i3] = ni;
      aInfo[i3 + 1] = 0;
      aInfo[i3 + 2] = frac;
      tmp.copy(n.tint);
      aTint[i3] = tmp.r;
      aTint[i3 + 1] = tmp.g;
      aTint[i3 + 2] = tmp.b;
    } else {
      const [a, bn] = edges[Math.floor(rnd() * edges.length)];
      const A = nodes[a];
      const B = nodes[bn];
      const t = rnd();
      const bow = Math.sin(Math.PI * t) * 0.35;
      const jx = (rnd() - 0.5) * 0.07;
      aNet[i3] = A.p.x + (B.p.x - A.p.x) * t + jx;
      aNet[i3 + 1] = A.p.y + (B.p.y - A.p.y) * t + bow + (rnd() - 0.5) * 0.07;
      aNet[i3 + 2] = A.p.z + (B.p.z - A.p.z) * t + (rnd() - 0.5) * 0.07;
      aInfo[i3] = a;
      aInfo[i3 + 1] = 1;
      aInfo[i3 + 2] = t;
      tmp.copy(A.tint).lerp(B.tint, t);
      aTint[i3] = tmp.r * 0.75;
      aTint[i3 + 1] = tmp.g * 0.75;
      aTint[i3 + 2] = tmp.b * 0.75;
    }

    // Signal: a (2,3) torus-knot tube.
    const t = rnd() * Math.PI * 2;
    knot(t, k1).multiplyScalar(0.62);
    knot(t + 0.01, k2).multiplyScalar(0.62);
    const tan = k2.sub(k1).normalize();
    const ref = Math.abs(tan.y) > 0.9 ? new THREE.Vector3(1, 0, 0) : up;
    const nrm = new THREE.Vector3().crossVectors(tan, ref).normalize();
    const bn2 = new THREE.Vector3().crossVectors(tan, nrm);
    const ang = rnd() * Math.PI * 2;
    const tube = 0.24 * Math.sqrt(rnd());
    aKnot[i3] = k1.x + (nrm.x * Math.cos(ang) + bn2.x * Math.sin(ang)) * tube;
    aKnot[i3 + 1] = k1.y + (nrm.y * Math.cos(ang) + bn2.y * Math.sin(ang)) * tube;
    aKnot[i3 + 2] = k1.z + (nrm.z * Math.cos(ang) + bn2.z * Math.sin(ang)) * tube;
  }

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array(count * 3), 3));
  geometry.setAttribute("aPort", new THREE.BufferAttribute(aPort, 3));
  geometry.setAttribute("aCol", new THREE.BufferAttribute(aCol, 3));
  geometry.setAttribute("aNet", new THREE.BufferAttribute(aNet, 3));
  geometry.setAttribute("aKnot", new THREE.BufferAttribute(aKnot, 3));
  geometry.setAttribute("aTint", new THREE.BufferAttribute(aTint, 3));
  geometry.setAttribute("aInfo", new THREE.BufferAttribute(aInfo, 3));
  geometry.setAttribute("aRand", new THREE.BufferAttribute(aRand, 4));
  geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 50);
  return { geometry, cols, rows };
}

async function samplePhoto(src: string, cols: number, rows: number) {
  const img = new Image();
  img.src = src;
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = cols;
  canvas.height = rows;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("no 2d context");
  // Match the page's object-cover framing (3:4, anchored 22% from the top).
  const target = cols / rows;
  let sw = img.naturalWidth;
  let sh = img.naturalHeight;
  let sx = 0;
  let sy = 0;
  if (sw / sh > target) {
    const nw = sh * target;
    sx = (sw - nw) * 0.5;
    sw = nw;
  } else {
    const nh = sw / target;
    sy = (sh - nh) * 0.22;
    sh = nh;
  }
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, cols, rows);
  return ctx.getImageData(0, 0, cols, rows).data;
}

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

function Particles({ built, dark }: { built: Built; dark: boolean }) {
  const { viewport, size, gl, camera } = useThree();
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
          uStage: { value: 0 },
          uDim: { value: 0.6 },
          uPx: { value: 1 },
          uScale: { value: 1000 },
          uSpacing: { value: 0.01 },
          uLight: { value: 0 },
          uActive: { value: 1 },
          uActiveAmt: { value: 0 },
          uMouseOn: { value: 0 },
          uClickT: { value: -100 },
          uRect: { value: new THREE.Vector4(2, 0, 1.5, 2) },
          uMouse: { value: new THREE.Vector3(99, 99, 0) },
          uClick: { value: new THREE.Vector3() },
          uTilt: { value: new THREE.Vector2() },
          uNetOff: { value: new THREE.Vector3() },
          uNetScale: { value: 1 },
          uKnotScale: { value: 1 },
          uRotNet: { value: new THREE.Matrix3() },
          uRotKnot: { value: new THREE.Matrix3() },
          uKA: { value: new THREE.Color() },
          uKB: { value: new THREE.Color() },
        },
      }),
  );
  const mat = useRef(material);
  const euler = useRef(new THREE.Euler());
  const m4 = useRef(new THREE.Matrix4());
  const state = useRef({
    stage: 0,
    dim: 0.6,
    active: 1,
    activeAmt: 0,
    activeTarget: -1,
    px: 0,
    py: 0,
    tx: 0,
    ty: 0,
    on: 0,
    seen: false,
    start: -1,
  });

  useEffect(() => {
    const m = mat.current;
    m.blending = dark ? THREE.AdditiveBlending : THREE.NormalBlending;
    m.uniforms.uLight.value = dark ? 0 : 1;
    m.uniforms.uKA.value.set(dark ? "#2f8dff" : "#1a56c4");
    m.uniforms.uKB.value.set(dark ? "#9fe0ff" : "#2a9bff");
    m.needsUpdate = true;
  }, [dark]);

  useEffect(() => {
    const st = state.current;
    const toWorld = (cx: number, cy: number) => {
      const wpp = viewport.height / size.height;
      return new THREE.Vector3((cx - size.width / 2) * wpp, -(cy - size.height / 2) * wpp, 0);
    };
    const onMove = (e: PointerEvent) => {
      st.tx = (e.clientX / window.innerWidth) * 2 - 1;
      st.ty = -((e.clientY / window.innerHeight) * 2 - 1);
      st.seen = true;
    };
    const onDown = (e: PointerEvent) => {
      mat.current.uniforms.uClick.value.copy(toWorld(e.clientX, e.clientY));
      mat.current.uniforms.uClickT.value = mat.current.uniforms.uTime.value;
    };
    const onOver = (e: PointerEvent) => {
      const card = (e.target as Element | null)?.closest?.("[data-project]");
      if (card) {
        st.active = 1 + Number(card.getAttribute("data-project"));
        st.activeTarget = 1;
      } else {
        st.activeTarget = 0;
      }
    };
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerover", onOver, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerover", onOver);
    };
  }, [viewport.height, size.height, size.width]);

  useEffect(
    () => () => {
      built.geometry.dispose();
      mat.current.dispose();
    },
    [built],
  );

  useFrame((frame, delta) => {
    const u = mat.current.uniforms;
    const st = state.current;
    const time = frame.clock.elapsedTime;
    if (st.start < 0) st.start = time;

    const W = window.innerWidth;
    const H = window.innerHeight;
    const sy = window.scrollY;
    const wpp = viewport.height / size.height;
    const wide = W / H > 1.1 && W >= 900;

    // Scroll -> story stage.
    const top = (id: string) => {
      const el = document.getElementById(id);
      return el ? el.getBoundingClientRect().top + sy : Infinity;
    };
    const projectsTop = top("projects");
    const skillsTop = top("skills");
    const contactTop = top("contact");
    const scrollMax = document.documentElement.scrollHeight - H;
    const endK = Math.min(contactTop - 0.3 * H, scrollMax - 0.02 * H);
    const startK = endK - 0.9 * H;
    const target = smooth((sy - 0.18 * H) / (0.75 * H)) + smooth((sy - startK) / Math.max(1, endK - startK));
    const k = 1 - Math.exp(-delta * 3.2);
    st.stage += (target - st.stage) * k;

    const yc = sy + 0.5 * H;
    let dimTarget = 0.3;
    if (yc >= projectsTop - 0.2 * H && yc < skillsTop) dimTarget = 0.65;
    if (st.stage > 1.5) dimTarget = 0.55;
    st.dim += (dimTarget - st.dim) * k;

    // Pointer.
    const kp = 1 - Math.exp(-delta * 8);
    st.px += (st.tx - st.px) * kp;
    st.py += (st.ty - st.py) * kp;
    st.on += ((st.seen ? 1 : 0) - st.on) * kp;
    st.activeAmt += (st.activeTarget - st.activeAmt) * (1 - Math.exp(-delta * 6));

    // Portrait follows the (invisible) photo frame in the DOM.
    const anchor = document.getElementById("portrait-anchor");
    if (anchor) {
      const r = anchor.getBoundingClientRect();
      u.uRect.value.set(
        (r.left + r.width / 2 - W / 2) * wpp,
        -(r.top + r.height / 2 - H / 2) * wpp,
        r.width * wpp,
        r.height * wpp,
      );
      u.uSpacing.value = (r.width * wpp) / built.cols;
    }

    u.uTime.value = time;
    u.uIntro.value = Math.min(1, (time - st.start) / 2.4);
    u.uStage.value = st.stage;
    u.uDim.value = st.dim;
    u.uPx.value = gl.getPixelRatio();
    u.uScale.value = size.height / (2 * Math.tan(((camera as THREE.PerspectiveCamera).fov * Math.PI) / 360));
    u.uActive.value = st.active;
    u.uActiveAmt.value = st.activeAmt;
    u.uMouse.value.set((st.px * viewport.width) / 2, (st.py * viewport.height) / 2, 0);
    u.uMouseOn.value = st.on;
    u.uTilt.value.set(st.px, st.py);

    u.uNetScale.value = wide ? 0.8 : 0.5;
    u.uNetOff.value.set(wide ? 0.2 : 0, -0.1 - sy * 0.0002, -1.4);
    u.uKnotScale.value = wide ? 1.05 : 0.72;

    euler.current.set(-st.py * 0.12 + Math.sin(time * 0.12) * 0.05, time * 0.05 + st.px * 0.25 + sy * 0.00035, 0);
    u.uRotNet.value.setFromMatrix4(m4.current.makeRotationFromEuler(euler.current));
    euler.current.set(0.25 + st.py * -0.15, time * 0.16 + st.px * 0.4, 0.1);
    u.uRotKnot.value.setFromMatrix4(m4.current.makeRotationFromEuler(euler.current));
  });

  return <points geometry={built.geometry} material={material} frustumCulled={false} />;
}

export default function StoryScene3D({ photo }: { photo: string }) {
  const { theme } = useTheme();
  const [built, setBuilt] = useState<Built | null>(null);
  const [small, setSmall] = useState(false);

  useEffect(() => {
    let dead = false;
    const isSmall = window.matchMedia("(max-width: 768px)").matches;
    const cols = isSmall ? 96 : 190;
    const rows = Math.round((cols * 4) / 3);
    samplePhoto(photo, cols, rows)
      .then((px) => {
        if (dead) return;
        setSmall(isSmall);
        setBuilt(buildGeometry(cols, rows, px));
      })
      .catch(() => {
        // Photo failed to load: leave the 2D fallback in place.
      });
    return () => {
      dead = true;
    };
  }, [photo]);

  // Once the particle portrait exists, hide the flat photo it replaces.
  useEffect(() => {
    if (!built) return;
    document.documentElement.dataset.story = "3d";
    return () => {
      delete document.documentElement.dataset.story;
    };
  }, [built]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10">
      <Canvas
        dpr={[1, small ? 1.5 : 1.75]}
        camera={{ position: [0, 0, 5], fov: 45 }}
        gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
        onCreated={({ gl }) => gl.setClearColor(0x000000, 0)}
      >
        {built ? <Particles built={built} dark={theme === "dark"} /> : null}
      </Canvas>
    </div>
  );
}
