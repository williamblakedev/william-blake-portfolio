// GLSL for the conduction line. Everything is drawn as screen-space ribbons
// in CSS pixels, so widths stay crisp and match the DOM exactly.

// Line kinds, shared with figures.ts:
// 0 main   the conducting line itself (lights with the signal, can be cut)
// 1 frame  structure: poles, ticks, rings (ink only)
// 2 link   conducts, then carries packets both ways
// 4 branch conducts like main, never shows the cut gap
// 6 strand conducts like a branch, but crosses into the next figure: never fades or draws in
// 7 twig   conducts like a branch, thinning out to nothing along its length
// 8 nerve  conducts like a branch, thinning out at its end
// 9 skin   the outline of a body (ink only)

export const lineVertex = /* glsl */ `
attribute vec3 position;
attribute vec3 aPrev;
attribute vec3 aNext;
attribute vec4 aA; // side, u, trig, speed
attribute vec4 aB; // len, kind, width, sway
attribute vec4 aExtra; // seed, turns with the figure, node id, radius if it is a ring

uniform vec2 uRes;
uniform vec2 uOff;
uniform float uTime;
uniform float uAxis;
uniform float uTurn;

varying float vPx;
varying float vU;
varying float vTrig;
varying float vSpeed;
varying float vLen;
varying float vKind;
varying float vCore;
varying float vSeed;
varying float vId;
varying float vDepth;

// Sways in the wind, or turns around the vertical axis. z comes back as depth.
vec3 placed(vec3 p, float amp) {
  if (aExtra.y < 0.5) return vec3(p.x, p.y + amp * sin(uTime * 1.25 + p.x * 0.011), 0.0);
  float c = cos(uTurn);
  float s = sin(uTurn);
  float dx = p.x - uAxis;
  float z = p.z * c - dx * s;
  float k = 1.0 / (1.0 - z / 1500.0);
  return vec3(uAxis + (dx * c + p.z * s) * k, p.y + z * 0.2, z);
}

void main() {
  float side = aA.x;
  vec3 here = placed(position, aB.w);
  vec2 p = here.xy;
  vec2 pr = placed(aPrev, aB.w).xy;
  vec2 nx = placed(aNext, aB.w).xy;

  vec2 dA = p - pr;
  vec2 dB = nx - p;
  float la = length(dA);
  float lb = length(dB);
  dA = la > 1e-4 ? dA / la : (lb > 1e-4 ? dB / lb : vec2(1.0, 0.0));
  dB = lb > 1e-4 ? dB / lb : dA;
  vec2 t = dA + dB;
  t = length(t) > 1e-4 ? normalize(t) : dA;
  vec2 n = vec2(-t.y, t.x);
  float miter = 1.0 / max(dot(n, vec2(-dA.y, dA.x)), 0.6);

  float core = aB.z * 0.5;
  float hw = core + 7.0;
  // Inside a small ring the ribbon stops at the centre, so it never folds over itself.
  if (aExtra.w > 0.0 && side > 0.0) hw = min(hw, aExtra.w);
  hw *= miter;
  vec2 s = uOff + p + n * side * hw;

  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);

  vPx = side * hw;
  vU = aA.y;
  vTrig = aA.z;
  vSpeed = aA.w;
  vLen = aB.x;
  vKind = aB.y;
  vCore = core;
  vSeed = aExtra.x;
  vId = aExtra.z;
  // Nearer lines are brighter, further ones sink back.
  vDepth = aExtra.y < 0.5 ? 1.0 : clamp(0.8 + here.z / 260.0, 0.3, 1.35);
}
`;

export const lineFragment = /* glsl */ `
uniform float uDraw;
uniform float uSignal;
uniform float uHead; // px along the main line: below 0 not here yet, past the end already gone by
uniform float uBase; // px of line before this figure, so the shimmer runs on unbroken
uniform vec2 uLead; // where the line fades in out of a cable, or away into one
uniform float uCut;
uniform vec2 uOut; // px along the whole line with no light in it
uniform vec3 uSnap; // where it's being broken by hand, half the gap in px, and the strain on it
uniform float uLen; // px of main line in this figure
uniform float uTime;
uniform float uOpacity;
uniform float uFade;
uniform float uWarm; // px of line that stays hot behind the signal
uniform vec4 uFlight; // node id, position along the link, brightness, node glow
uniform vec3 uInk;
uniform vec3 uAmber;
uniform vec3 uHot;

varying float vPx;
varying float vU;
varying float vTrig;
varying float vSpeed;
varying float vLen;
varying float vKind;
varying float vCore;
varying float vSeed;
varying float vId;
varying float vDepth;

bool isKind(float k) { return abs(vKind - k) < 0.5; }

void main() {
  bool isMain = isKind(0.0);
  bool conducts = isMain || isKind(2.0) || isKind(4.0) || isKind(6.0) || isKind(7.0) || isKind(8.0);
  bool always = isMain || isKind(6.0);
  float px = abs(vPx);
  float core = 1.0 - smoothstep(vCore - 0.7, vCore + 0.7, px);
  float glow = exp(-px * px / 16.0);

  // Draw-in: the pen travels along each line in order. The main line is
  // always there, so the signal is the only bright tip on it.
  float drawn = (uDraw - vTrig) * vSpeed;
  if (!always && vU > drawn) discard;

  // The cut (a simulated injury) severs the main line with a small gap.
  bool cut = uCut < 0.999;
  if (isMain && cut && abs(vU - uCut) * vLen < 7.0) discard;
  float dead = conducts && (vTrig > uCut + 0.0001 || (isMain && vU > uCut)) ? 1.0 : 0.0;

  // How far behind the signal this pixel is, in px. Negative is ahead of it.
  // A branch above the cut still fills to its end.
  float ls = (uSignal - vTrig) * vSpeed;
  float behind = isMain ? (cut ? min(uHead, uCut * vLen - 8.0) : uHead) - vU * vLen : (ls - vU) * vLen;
  float live = conducts && (isMain || ls > 0.0) ? 1.0 - dead : 0.0;
  float lit = live * smoothstep(-1.0, 1.0, behind);

  // The signal ends in a fine rounded point: past the tip, distance is measured to the tip itself.
  float body = smoothstep(0.0, 34.0, behind);
  float reach = length(vec2(px, min(behind, 0.0)));
  float r = vCore * mix(0.5, 1.0, body);
  float litCore = 1.0 - smoothstep(r - 0.7, r + 0.7, reach);
  float litGlow = exp(-reach * reach / mix(3.0, 16.0, body));
  float heat = exp(-max(behind, 0.0) / uWarm);
  // Branches cool once they are fully lit, or once the signal has left the figure.
  if (!isMain) heat *= (1.0 - smoothstep(1.0, 1.1, ls)) * (1.0 - smoothstep(0.98, 1.0, uSignal));
  float pen = always || isKind(9.0) ? 0.0 : exp(-max((drawn - vU) * vLen, 0.0) / 22.0) * step(drawn, 1.0) * smoothstep(0.12, 0.5, drawn);

  vec3 col = uInk * (0.24 * core + 0.05 * glow) * (1.0 - 0.6 * dead) * (1.0 - lit);

  if (live > 0.5 && behind > -12.0) {
    if (isKind(2.0)) {
      float slow = vSeed >= 10.0 ? 0.3 : 1.0;
      float ph = fract(vSeed);
      float a = fract(vU * vLen / 150.0 - uTime * 0.85 * slow + ph);
      float b = fract(vU * vLen / 210.0 + uTime * 0.55 * slow + ph * 1.7);
      float pa = smoothstep(0.9, 1.0, a) * (slow < 1.0 ? step(0.66, fract(vU * vLen / 450.0 - uTime * 0.25 + ph)) : 1.0);
      float pb = smoothstep(0.93, 1.0, b);
      col += lit * (uAmber * (0.32 * core + 0.08 * glow)
          + uHot * pa * (1.1 * core + 0.9 * glow)
          + uInk * pb * (0.7 * core + 0.35 * glow));
    } else {
      float shimmer = 0.86 + 0.14 * sin((uBase + vU * vLen) * 0.045 - uTime * 3.2);
      col += uAmber * (0.78 * litCore + 0.26 * litGlow) * shimmer;
    }
    col += uHot * heat * (1.2 * litCore + 1.0 * litGlow);
  }

  if (isMain && (uSnap.y > 0.0 || uSnap.z > 0.0)) {
    float off = abs(uBase + vU * vLen - uSnap.x);
    if (off < uSnap.y) discard;
    // It glows where it's about to give, and at both loose ends.
    col += uHot * uSnap.z * exp(-max(off - uSnap.y, 0.0) / 22.0) * (1.6 * core + 1.5 * glow);
  }

  if (conducts && uOut.y > uOut.x) {
    // A branch goes out when the main line does at the point that lit it.
    float along = uBase + (isMain ? vU * vLen : (vTrig + vU / max(vSpeed, 0.001)) * uLen);
    float back = uOut.x - along;
    // The light comes back to a point, like the signal's own tip.
    float tip = smoothstep(0.0, 34.0, back);
    float shape = step(0.0, back) * mix(1.0 - smoothstep(vCore * tip, vCore * tip + 0.8, px), 1.0, tip * tip);
    col *= 1.0 - 0.88 * (1.0 - shape) * step(along, uOut.y);
    col += uHot * shape * exp(-max(back, 0.0) / 110.0) * (core + glow);
  }

  col += uHot * pen * (core + glow) * 0.7;

  // One request on its way to a server, or waiting at the gate for a person.
  if (vId > -0.5 && abs(vId - uFlight.x) < 0.5) {
    if (isKind(2.0)) {
      float d = (uFlight.y - vU) * vLen;
      float comet = d >= 0.0 ? exp(-d / 34.0) : exp(-d * d / 14.0);
      col += uHot * comet * uFlight.z * lit * (1.8 * core + 1.5 * glow);
    } else {
      col += uHot * uFlight.w * (1.4 * core + 1.4 * glow);
    }
  }

  // Structure dissolves as a chapter ends; the line itself carries on.
  float fade = always ? 1.0 : uFade;
  float lead = clamp((vU - uLead.x) / (uLead.y - uLead.x), 0.0, 1.0);
  if (isKind(7.0)) fade *= pow(1.0 - vU, 1.4);
  if (isKind(8.0)) fade *= 1.0 - smoothstep(0.82, 1.0, vU);
  if (isMain) fade *= lead * lead * (3.0 - 2.0 * lead);
  gl_FragColor = vec4(col * vDepth * fade * uOpacity, 1.0);
}
`;

// The hero: a braided cable of fibres that sweeps in from the left and
// narrows into the single line that runs down the page. At the end of the
// page the same cable is turned around, and the line opens back into it.
export const heroVertex = /* glsl */ `
attribute vec2 position; // along the fibre, side
attribute vec4 aSeed;

uniform vec2 uRes;
uniform vec2 uOff;
uniform vec2 uP0;
uniform vec2 uP1;
uniform vec2 uP2;
uniform vec2 uP3;
uniform float uR;
uniform float uTime;
uniform float uTight;
uniform vec2 uMouse;
uniform float uMouseOn;
uniform vec2 uClickPos;
uniform float uClickT;
uniform float uSeg;
uniform vec4 uBreak; // where along it, how far apart the ends are, how far the fibres spread, cable radius there
uniform vec4 uTangle; // share of fibres that come loose, how far they've been pulled in, how many times they cross the screen, curl radius in px
uniform vec4 uField; // the space they tangle in, in viewport px: middle, half size
uniform vec4 uReel; // how far their place has moved from the cable to the line below it, the line's x and the signal's y in viewport px
// Words the loose fibres dim behind: left, top, right, bottom in viewport px.
uniform vec4 uWordsA;
uniform vec4 uWordsB;
uniform vec4 uWordsC;
uniform vec4 uName; // the name, which they only quieten behind

varying float vSide;
varying float vHw;
varying float vCore;
varying float vT;
varying float vZ;
varying float vNear;
varying float vRing;
varying float vLoose;
varying float vDim;
varying float vClose;
varying vec4 vSeed;

float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }

// How far off the cable this fibre is at t: 0 on it, 1 out in the tangle.
// The pull starts at the line and runs back along each fibre, some sooner than others.
float loose(float t) {
  if (hash(aSeed.x + aSeed.w * 3.0) >= uTangle.x) return 0.0;
  float pull = clamp(uTangle.y * 1.45 - 0.45 * hash(aSeed.y + 2.0), 0.0, 1.0);
  float front = mix(0.5 + 0.24 * hash(aSeed.z + 4.0), -0.02, pull);
  return smoothstep(0.0, 0.1, t) * (1.0 - smoothstep(front - 0.3, front, t)) * (1.0 - pull * pull * pull);
}

// Long sweeps back and forth across the field, with curls on the way.
vec2 tangled(float t) {
  float a = 6.2831 * hash(aSeed.x + 5.0);
  float b = 6.2831 * hash(aSeed.y + 7.0);
  float c = 6.2831 * hash(aSeed.z + 9.0);
  float turns = uTangle.z * (0.75 + 0.5 * aSeed.w);
  float drift = uTime * (0.05 + 0.05 * aSeed.z);
  vec2 sweep = vec2(
    sin(t * 6.2831 * turns + a + drift) + 0.35 * sin(t * 6.2831 * turns * 1.7 + b),
    sin(t * 6.2831 * turns * 0.71 + b - drift * 0.8) + 0.4 * sin(t * 6.2831 * turns * 1.9 + c));
  float curl = t * 6.2831 * (4.0 + 4.0 * hash(aSeed.w + 11.0)) + c + drift;
  return uField.xy + sweep * uField.zw * 0.8 + vec2(cos(curl), sin(curl)) * uTangle.w * (0.4 + aSeed.y);
}

// 1 inside a block of words, easing to 0 over 70px round it.
float over(vec4 box, vec2 p) {
  if (box.z <= box.x) return 0.0;
  vec2 off = max(max(box.xy - p, p - box.zw), 0.0);
  return 1.0 - smoothstep(0.0, 70.0, length(off));
}

vec2 bez(float t) {
  float it = 1.0 - t;
  return it * it * it * uP0 + 3.0 * it * it * t * uP1 + 3.0 * it * t * t * uP2 + t * t * t * uP3;
}

vec2 bezd(float t) {
  float it = 1.0 - t;
  return 3.0 * it * it * (uP1 - uP0) + 6.0 * it * t * (uP2 - uP1) + 3.0 * t * t * (uP3 - uP2);
}

float envelope(float t) {
  return (1.0 - smoothstep(0.42, 0.985, t)) * (0.7 + 0.3 * sin(t * 4.2 + 0.6));
}

// x, y in viewport px; z is depth in px (towards the viewer is positive).
vec3 fibre(float t) {
  vec2 c = bez(t);
  vec2 d = normalize(bezd(t) + vec2(1e-5));
  vec2 n = vec2(-d.y, d.x);
  float env = envelope(t);
  float R = uR * env * (1.0 - 0.6 * uTight);
  float rf = sqrt(aSeed.y);
  float ang = aSeed.x * 6.2831 + t * (4.0 + aSeed.z * 3.0) + uTime * (0.1 + 0.08 * aSeed.w);
  float wob = sin(t * 15.0 + aSeed.w * 40.0 + uTime * 0.8) * 0.12
            + sin(t * 6.0 - uTime * 0.45 + aSeed.z * 20.0) * 0.1;
  float r = R * rf * (1.0 + wob);
  vec2 p = uOff + c + n * r * cos(ang);
  float z = r * sin(ang);
  float free = loose(t);
  if (hash(aSeed.x + aSeed.w * 3.0) < uTangle.x) {
    // Once the cable is leaving the screen, they're reeled into the line under it instead,
    // and the last of the tangle gathers at the signal.
    p = mix(p, vec2(uReel.y, mix(uReel.z, -40.0, min(t / 0.74, 1.0))), uReel.x);
    p = mix(p, tangled(t), free);
  }

  // Round a break the fibres spread, each to the side it was on there, and leave an eye in the middle.
  float gb = (t - uBreak.x) / 0.085;
  float there = cos(aSeed.x * 6.2831 + uBreak.x * (4.0 + aSeed.z * 3.0) + uTime * (0.1 + 0.08 * aSeed.w));
  float way = there / sqrt(there * there + 0.03);
  p += n * way * uBreak.z * uBreak.w * exp(-gb * gb) * (0.45 + 1.1 * aSeed.w * aSeed.w);

  vec2 dm = p - uMouse;
  float dl = length(dm);
  // The pointer lets go of a cable that's coming apart.
  float push = uMouseOn * max(0.0, 1.0 - 3.0 * uBreak.z) * 46.0 * exp(-dl * dl / 19600.0) * smoothstep(0.0, 0.25, env);
  p += (dl > 0.001 ? dm / dl : vec2(0.0)) * push;
  return vec3(p, z);
}

void main() {
  float t = position.x;
  float side = position.y;
  float dt = 1.0 / uSeg;
  vec3 f = fibre(t);
  vec3 fp = fibre(max(t - dt, 0.0));
  vec3 fn = fibre(min(t + dt, 1.0));
  vec2 tg = fn.xy - fp.xy;
  tg = length(tg) > 1e-4 ? normalize(tg) : vec2(1.0, 0.0);
  vec2 n = vec2(-tg.y, tg.x);

  float zn = clamp(f.z / max(uR, 1.0), -1.0, 1.0);
  float core = 0.32 + 0.28 * (zn * 0.5 + 0.5);
  // Out in the tangle a few fibres are close, and most are far off.
  vLoose = loose(t);
  vClose = pow(hash(aSeed.y * 3.0 + aSeed.z + 13.0), 2.5);
  core += 0.5 * vClose * vLoose;
  float hw = core + 3.5;
  vec2 s = f.xy + n * side * hw;
  gl_Position = vec4(s.x / uRes.x * 2.0 - 1.0, 1.0 - s.y / uRes.y * 2.0, 0.0, 1.0);

  float dm = length(f.xy - uMouse);
  vNear = uMouseOn * exp(-dm * dm / 26000.0);
  float age = uTime - uClickT;
  float ring = length(f.xy - uClickPos) - age * 720.0;
  vRing = exp(-ring * ring / 500.0) * exp(-age * 1.4) * step(0.0, age);

  float words = max(over(uWordsA, f.xy), max(over(uWordsB, f.xy), over(uWordsC, f.xy)));
  vDim = 1.0 - max(0.88 * words, 0.6 * over(uName, f.xy)) * smoothstep(0.0, 0.3, vLoose);
  // A fibre that has gone into the line is the line: only what's still off it shows.
  if (hash(aSeed.x + aSeed.w * 3.0) < uTangle.x) vDim *= mix(1.0, smoothstep(0.0, 0.12, vLoose), min(uReel.x * 4.0, 1.0));

  vSide = side;
  vHw = hw;
  vCore = core;
  vT = t;
  vZ = zn;
  vSeed = aSeed;
}
`;

export const heroFragment = /* glsl */ `
uniform float uTime;
uniform float uOpacity;
uniform float uConv;
uniform float uFront; // the signal has passed everything above this t. Below 0 it's all live
uniform float uDawn; // how far along the fibres reach full brightness
uniform float uFlow; // 1 towards the line, -1 away from it
uniform vec4 uBreak;
uniform vec2 uOut; // no light between these two, along the cable
uniform vec3 uInk;
uniform vec3 uAmber;
uniform vec3 uHot;

varying float vSide;
varying float vHw;
varying float vCore;
varying float vT;
varying float vZ;
varying float vNear;
varying float vRing;
varying float vLoose;
varying float vDim;
varying float vClose;
varying vec4 vSeed;

void main() {
  float px = abs(vSide) * vHw;
  float core = 1.0 - smoothstep(vCore - 0.6, vCore + 0.6, px);
  float glow = exp(-px * px / 7.0);
  float depth = 0.5 + 0.5 * vZ;

  // Pulses ride every fibre towards the page, faster on some than others.
  float sp = 0.05 + 0.07 * vSeed.z;
  float pp = fract(uTime * sp + vSeed.w * 7.0);
  float d = pp - (uFlow > 0.0 ? vT : 1.0 - vT);
  float pulse = d >= 0.0 ? exp(-d * 22.0) : exp(d * 380.0);
  float carries = step(0.45, fract(vSeed.x * 13.7 + vSeed.y * 5.1));

  float fadeIn = smoothstep(0.0, uDawn, vT);
  // A long dawn is there to keep words readable, so it stays dim for longer.
  fadeIn *= mix(1.0, 0.25 + 0.75 * fadeIn, step(0.1, uDawn));
  // Out in the tangle it's the words' own place that dims a fibre, not how far along it is.
  fadeIn = max(fadeIn, vLoose);
  vec3 col = uInk * (0.035 + 0.075 * depth) * mix(1.0, 0.7 + 3.2 * vClose, vLoose) * (core + 0.25 * glow);
  // Some fibres run ahead of others, so the front is ragged like a frayed end, not a flat cut.
  float ragged = fract(vSeed.x * 7.3 + vSeed.w * 3.1);
  float past = vT - uFront - 0.15 * ragged * smoothstep(0.0, 0.2, uFront) * (1.0 - smoothstep(0.7, 1.0, uFront));
  float lit = smoothstep(-0.012, 0.012, past);
  col *= mix(0.45 - 0.3 * smoothstep(0.55, 0.85, vT), 1.0, lit);
  col += uAmber * pulse * lit * carries * (core + 0.6 * glow) * (0.3 + 0.55 * depth);
  col *= mix(1.0, 0.65 + 0.5 * vClose, vLoose);
  // The signal runs out along every fibre at once.
  col += (uAmber * 0.3 * exp(-max(past, 0.0) * 9.0) + uHot * 0.4 * exp(-max(past, 0.0) * 60.0)) * lit * smoothstep(0.0, 0.18, uFront) * (core + 0.5 * glow) * (0.3 + 0.7 * depth);
  col += uAmber * vNear * (core + 0.4 * glow) * 0.45;
  // The ending curls round the pointer, so a pulse there meets the whole bend at once: keep it softer.
  col += uHot * vRing * (core + glow) * (uFlow > 0.0 ? 1.4 : 0.3);
  // Where the fibres converge they stack additively; scale them back, then let
  // them go. By the end only the strand drawn with the line's own shader is left.
  if (uOut.y > uOut.x) {
    float ahead = vT + 0.04 * ragged * step(uBreak.x + 0.05, uOut.x) * (1.0 - smoothstep(0.7, 0.95, vT));
    float dark = step(uOut.x, ahead) * (1.0 - smoothstep(uOut.y - 0.01, uOut.y, vT));
    col *= 1.0 - 0.86 * dark;
    // The light coming back leads with a bright edge.
    float back = uOut.x - ahead;
    col += uHot * 0.5 * step(uBreak.x, vT) * step(0.0, back) * exp(-back * 26.0) * (core + 0.5 * glow) * (0.3 + 0.7 * depth);
  }
  if (uBreak.y > 0.0) {
    // Each fibre parts by its own amount, and joins up again in its own time.
    float own = fract(vSeed.y * 9.1 + vSeed.z * 4.7);
    float gap = smoothstep(own * 0.7, own * 0.7 + 0.3, uBreak.y) * (0.012 + 0.05 * fract(vSeed.x * 5.3 + vSeed.w * 8.9));
    float far = abs(vT - uBreak.x) - gap;
    float live = vT < uBreak.x ? 1.0 : 0.25;
    col += (uHot * exp(-max(far, 0.0) * 170.0) + uAmber * 0.5 * exp(-max(far, 0.0) * 40.0)) * live * smoothstep(0.0, 0.02, gap) * (core + 0.7 * glow) * 0.8;
    col *= smoothstep(-0.002, 0.001, far);
  }
  float tail = smoothstep(0.62, 0.97, vT);
  col *= mix(1.0, uConv, tail) * (1.0 - smoothstep(0.86, 0.985, vT));

  gl_FragColor = vec4(col * fadeIn * vDim * uOpacity, 1.0);
}
`;
