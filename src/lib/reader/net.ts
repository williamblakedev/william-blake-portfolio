// The misread detector's reader, in plain JavaScript: four convolutions, a GRU each way, and a score for each character.
// It's small enough (327,278 parameters) not to need a machine learning runtime, which would be forty times its size.
// Trained in PyTorch; the weights are in public/model/reader.bin, one byte each, with a scale for every row.

export const CHARS = "0123456789./-";
const HIDDEN = 96;
const CLASSES = CHARS.length + 1;
/** The picture it reads is always this tall. */
export const TALL = 32;
const CONVS = [
  { from: 1, to: 32, halve: true },
  { from: 32, to: 64, halve: true },
  { from: 64, to: 96, halve: false },
  { from: 96, to: 96, halve: false },
];

type Gru = { wi: Float32Array; wh: Float32Array; bi: Float32Array; bh: Float32Array };
export type Net = { convs: { w: Float32Array; b: Float32Array }[]; ahead: Gru; back: Gru; out: { w: Float32Array; b: Float32Array } };

export function load(buffer: ArrayBuffer): Net {
  let at = 0;
  const floats = (n: number) => {
    const f = new Float32Array(buffer, at, n);
    at += n * 4;
    return f;
  };
  const matrix = (rows: number, cols: number) => {
    const scale = floats(rows);
    const q = new Int8Array(buffer, at, rows * cols);
    at += Math.ceil((rows * cols) / 4) * 4;
    const m = new Float32Array(rows * cols);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) m[r * cols + c] = q[r * cols + c] * scale[r];
    return m;
  };
  const convs = CONVS.map(({ from, to }) => ({ w: matrix(to, from * 9), b: floats(to) }));
  const gru = (): Gru => ({ wi: matrix(HIDDEN * 3, 192), wh: matrix(HIDDEN * 3, HIDDEN), bi: floats(HIDDEN * 3), bh: floats(HIDDEN * 3) });
  return { convs, ahead: gru(), back: gru(), out: { w: matrix(CLASSES, HIDDEN * 2), b: floats(CLASSES) } };
}

/** A 3 by 3 convolution with its edges padded, then ReLU, then the larger of each pair of rows (and of columns, if `halve`). */
function conv(x: Float32Array, w: number, h: number, from: number, to: number, k: Float32Array, b: Float32Array, halve: boolean) {
  const pw = w + 2;
  const padded = new Float32Array(from * pw * (h + 2));
  for (let c = 0; c < from; c++) for (let y = 0; y < h; y++) padded.set(x.subarray((c * h + y) * w, (c * h + y + 1) * w), (c * (h + 2) + y + 1) * pw + 1);
  const ow = halve ? w >> 1 : w;
  const oh = h >> 1;
  const out = new Float32Array(to * ow * oh);
  const sum = new Float32Array(w * h);
  for (let o = 0; o < to; o++) {
    sum.fill(b[o]);
    for (let c = 0; c < from; c++) {
      const q = (o * from + c) * 9;
      const k0 = k[q], k1 = k[q + 1], k2 = k[q + 2], k3 = k[q + 3], k4 = k[q + 4], k5 = k[q + 5], k6 = k[q + 6], k7 = k[q + 7], k8 = k[q + 8];
      for (let y = 0; y < h; y++) {
        let i = (c * (h + 2) + y) * pw;
        let s = y * w;
        for (const end = s + w; s < end; s++, i++) {
          sum[s] +=
            k0 * padded[i] + k1 * padded[i + 1] + k2 * padded[i + 2] +
            k3 * padded[i + pw] + k4 * padded[i + pw + 1] + k5 * padded[i + pw + 2] +
            k6 * padded[i + 2 * pw] + k7 * padded[i + 2 * pw + 1] + k8 * padded[i + 2 * pw + 2];
        }
      }
    }
    for (let y = 0; y < oh; y++) {
      for (let i = 0; i < ow; i++) {
        const p = y * 2 * w + (halve ? i * 2 : i);
        let m = Math.max(0, sum[p], sum[p + w]);
        if (halve) m = Math.max(m, sum[p + 1], sum[p + w + 1]);
        out[(o * oh + y) * ow + i] = m;
      }
    }
  }
  return { x: out, w: ow, h: oh };
}

const sigmoid = (v: number) => 1 / (1 + Math.exp(-v));

function gru(g: Gru, x: Float32Array, steps: number, reverse: boolean, out: Float32Array, offset: number) {
  const size = 192;
  const hid = new Float32Array(HIDDEN);
  const a = new Float32Array(HIDDEN * 3);
  const r = new Float32Array(HIDDEN * 3);
  for (let n = 0; n < steps; n++) {
    const t = reverse ? steps - 1 - n : n;
    for (let j = 0; j < HIDDEN * 3; j++) {
      let s = g.bi[j];
      for (let i = 0; i < size; i++) s += g.wi[j * size + i] * x[t * size + i];
      a[j] = s;
      let m = g.bh[j];
      for (let i = 0; i < HIDDEN; i++) m += g.wh[j * HIDDEN + i] * hid[i];
      r[j] = m;
    }
    for (let j = 0; j < HIDDEN; j++) {
      const reset = sigmoid(a[j] + r[j]);
      const update = sigmoid(a[j + HIDDEN] + r[j + HIDDEN]);
      hid[j] = (1 - update) * Math.tanh(a[j + HIDDEN * 2] + reset * r[j + HIDDEN * 2]) + update * hid[j];
    }
    out.set(hid, t * HIDDEN * 2 + offset);
  }
}

export type Reading = {
  /** What it reads. */
  text: string;
  /** How likely it thinks that exact text is, 0 to 1. */
  sure: number;
  /** For each character, the slice of the picture it was read from, 0 to 1 across, and how sure it was there. */
  from: { at: number; p: number }[];
  /** The network's 192 memory values at every slice. */
  memory: Float32Array;
  steps: number;
};

/** `x` is the picture, 32 high and a multiple of 32 wide, with ink as 1 and paper as 0. */
export function read(net: Net, x: Float32Array, width: number): Reading {
  let f = { x, w: width, h: TALL };
  CONVS.forEach(({ from, to, halve }, i) => (f = conv(f.x, f.w, f.h, from, to, net.convs[i].w, net.convs[i].b, halve)));
  const steps = f.w;
  const seq = new Float32Array(steps * 192);
  for (let t = 0; t < steps; t++) for (let i = 0; i < 192; i++) seq[t * 192 + i] = f.x[i * steps + t];
  const memory = new Float32Array(steps * HIDDEN * 2);
  gru(net.ahead, seq, steps, false, memory, 0);
  gru(net.back, seq, steps, true, memory, HIDDEN);

  const logp = new Float32Array(steps * CLASSES);
  for (let t = 0; t < steps; t++) {
    let top = -Infinity;
    for (let c = 0; c < CLASSES; c++) {
      let s = net.out.b[c];
      for (let i = 0; i < HIDDEN * 2; i++) s += net.out.w[c * HIDDEN * 2 + i] * memory[t * HIDDEN * 2 + i];
      logp[t * CLASSES + c] = s;
      top = Math.max(top, s);
    }
    let sum = 0;
    for (let c = 0; c < CLASSES; c++) sum += Math.exp(logp[t * CLASSES + c] - top);
    for (let c = 0; c < CLASSES; c++) logp[t * CLASSES + c] -= top + Math.log(sum);
  }

  // The likeliest character at each slice. Repeats are one character, and 0 means none.
  const ids: number[] = [];
  const from: Reading["from"] = [];
  let before = 0;
  for (let t = 0; t < steps; t++) {
    let best = 0;
    for (let c = 1; c < CLASSES; c++) if (logp[t * CLASSES + c] > logp[t * CLASSES + best]) best = c;
    const p = Math.exp(logp[t * CLASSES + best]);
    if (best && best !== before) {
      ids.push(best);
      from.push({ at: (t + 0.5) / steps, p });
    } else if (best && p > from[from.length - 1].p) from[from.length - 1] = { at: (t + 0.5) / steps, p };
    before = best;
  }
  return { text: ids.map((i) => CHARS[i - 1]).join(""), sure: Math.exp(-cost(logp, steps, ids)), from, memory, steps };
}

const either = (a: number, b: number) => {
  const m = Math.max(a, b);
  return m === -Infinity ? m : m + Math.log1p(Math.exp(Math.min(a, b) - m));
};

/** Minus the log of the chance of this exact text, counting every way of spacing it out over the slices (CTC). */
function cost(logp: Float32Array, steps: number, ids: number[]) {
  const ext = [0, ...ids.flatMap((i) => [i, 0])];
  let a = ext.map((id, s) => (s < 2 ? logp[id] : -Infinity));
  for (let t = 1; t < steps; t++) {
    a = ext.map((id, s) => {
      let v = a[s];
      if (s > 0) v = either(v, a[s - 1]);
      if (s > 1 && id && id !== ext[s - 2]) v = either(v, a[s - 2]);
      return v + logp[t * CLASSES + id];
    });
  }
  const n = ext.length;
  return -(n > 1 ? either(a[n - 1], a[n - 2]) : a[0]);
}
