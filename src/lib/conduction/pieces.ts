// What the threads make (weave.ts). Each piece turns a state's name into threads, and says where its words go.

import { chance, Pen, strokes, type Thread, wander, widthOf, write } from "./threads";

/** Where some words sit in the box: left, top and the room they have. */
export type Mark = { x: number; y: number; w: number };
export type Made = { threads: Thread[]; marks?: Mark[] };

type Piece = {
  /** Points along each guide thread, and how many fibres follow each one. */
  points: (phone: boolean) => number;
  strands: (phone: boolean) => number[];
  gain: (phone: boolean) => number;
  /** Seconds to draw it in. */
  draw: number;
  make: (state: string, w: number, h: number, lx: number, phone: boolean) => Made;
};

// ---------------------------------------------------------------------------
// The misread detector: a hundred threads, one for each 1 in 100 misreads. The
// ones it caught write the number. The ones it missed hang loose.

const CAUGHT: Record<string, { text: string; missed: number }> = {
  familiar: { text: "97.9%", missed: 2 },
  unfamiliar: { text: "76%", missed: 24 },
};
const MOST = 24;

const caught: Piece = {
  points: (phone) => (phone ? 300 : 460),
  strands: () => [100 - MOST, ...Array<number>(MOST).fill(1)],
  gain: (phone) => (phone ? 0.27 : 0.38),
  draw: 2.2,
  make(state, w, h, lx, phone) {
    const { text, missed } = CAUGHT[state];
    const em = Math.min((w * (phone ? 0.94 : 0.86)) / widthOf("97.9%"), h * 0.84);
    const base = em * 0.66 + (phone ? 12 : 18);
    const under = base + em * (phone ? 0.17 : 0.13);
    const wide = em * 0.034 + 1;
    const start = () => new Pen(lx, 0, 1.5).curve(lx, under * 0.72, lx - 8, under, lx - 54, under, wide * 0.8);
    const number = start().line(4, under);
    number.wide = wide;
    const rope = write(number, strokes(text, 0, base, em), em * 0.03).thread;
    const threads = [rope];
    const gap = (lx - 90) / MOST;
    for (let i = 0; i < MOST; i++) {
      // The two it always misses come last, by the left edge.
      if (i < MOST - missed) {
        threads.push(rope);
        continue;
      }
      const x = lx - 84 - gap * (i + 0.5);
      const pen = start().line(x + 16, under);
      pen.wide = 0;
      pen.hot = 1;
      const drop = (h - under) * (0.45 + 0.45 * chance(i * 7.7));
      const lean = (chance(i * 3.1) - 0.5) * 22;
      pen.curve(x + 4, under, x, under + 5, x, under + 18).curve(x, under + drop * 0.5, x + lean, under + drop * 0.6, x + lean * 0.7, under + drop);
      threads.push(pen.thread);
    }
    return { threads };
  },
};

// ---------------------------------------------------------------------------
// isncsci-mcp: the exam's 28 levels on one thread. Leave one out and it parts there.

export const ROW = { top: 14, run: 68, left: 20, right: 34 };

const gap: Piece = {
  points: () => 260,
  strands: (phone) => [phone ? 20 : 34],
  gain: () => 0.5,
  draw: 1.8,
  make(state, w, _h, lx) {
    const { top, run, left, right } = ROW;
    const pen = new Pen(lx, -34, 1.5).curve(lx, top - 12, lx - 8, top, lx - 50, top, 5).line(left, top);
    const out = left + 2 - (run - top) * 0.66;
    pen.curve(out, top, out, run, left, run, 7);
    const missing = state === "whole" ? -1 : Number(state);
    const at = missing < 0 ? Infinity : left + ((w - left - right) * missing) / 27;
    const end = w - right;
    for (let x = left; x <= end; x += 3) {
      const d = x - at;
      const near = Math.exp(-Math.abs(d) / 13);
      pen.on = Math.abs(d) < 7 ? 0 : d > 0 ? 0.2 : 1;
      pen.hot = d < 0 ? Math.min(1, near * 1.5) : 0;
      pen.wide = 7 + near * 5;
      pen.to(x, run + near * (d < 0 ? 24 : 19));
    }
    return { threads: [pen.thread] };
  },
};

// ---------------------------------------------------------------------------
// Freelance: everything on one small business's plate, in one tangle. Each job
// pulls out of it into the thing I'd build.

const COUNT = 16;
/** Four scraps of each of the three jobs, in the order the words come. */
const SCRAPS = 12;
const BEND = 16;

const jobs: Piece = {
  points: (phone) => (phone ? 190 : 260),
  strands: (phone) => Array<number>(COUNT).fill(phone ? 5 : 7),
  gain: (phone) => (phone ? 0.7 : 0.62),
  draw: 2,
  make(state, w, h, lx, phone) {
    const threads: Thread[] = [];
    // In the tangle the scraps sit round it, where there's room to read them.
    const marks: Mark[] = Array.from({ length: SCRAPS }, (_, i) => {
      const col = i % (phone ? 2 : 3);
      const row = Math.floor(i / (phone ? 2 : 3));
      const rows = phone ? 6 : 4;
      return { x: w * ((phone ? 0.02 : 0.06) + col * (phone ? 0.5 : 0.31) + (chance(i * 5.3) - 0.5) * 0.05), y: h * (phone ? 0.04 + row * 0.155 + col * 0.0775 : 0.06 + (row * 0.84) / (rows - 1) + (chance(i * 2.9) - 0.5) * 0.07), w: w * 0.4 };
    });
    /** Leaves the line and runs left along a height. */
    const along = (y: number, wide = 1.6) => new Pen(lx, Math.max(0, y - 46), 1.2).curve(lx, y - 12, lx - 10, y, lx - 46, y, wide);
    const add = (...pens: Pen[]) => threads.push(...pens.map((p) => p.thread));

    if (state === "tangle") {
      for (let i = 0; i < COUNT; i++) {
        const pen = new Pen(lx, h * 0.03 + i * 1.5, 1.2);
        pen.wide = phone ? 3 : 6;
        pen.on = phone ? 0.36 : 0.5;
        add(wander(pen, w * 0.47, h * 0.52, w * (phone ? 0.37 : 0.36), h * 0.37, i * 9 + 2, 2.4 + chance(i) * 2.2));
      }
      return { threads, marks };
    }

    if (state === "invoices") {
      // A list, one line each. The one that came twice has a knot in it.
      const y = (r: number) => h * 0.2 + r * h * 0.235;
      for (let i = 0; i < COUNT; i++) {
        const r = i % 4;
        const pen = along(y(r) + (Math.floor(i / 4) - 1.5) * 1.4);
        if (r === 2) {
          const k = w * 0.5;
          const s = phone ? 9 : 13;
          const turn = (Math.floor(i / 4) - 1.5) * 1.5;
          pen.line(k + s * 6, y(r));
          pen.hot = 1;
          pen.wide = 2.4;
          pen.line(k + s * 3, y(r));
          // Twice round, and on.
          pen.curve(k - s, y(r), k - s * 2.4, y(r) - s * 2.2 + turn, k, y(r) - s * 2 + turn).curve(k + s * 2.6, y(r) - s * 1.8, k + s * 2, y(r) + s * 1.7 + turn, k, y(r) + s * 1.5 + turn);
          pen.curve(k - s * 2.4, y(r) + s * 1.3, k - s * 1.6, y(r) - s * 1.2, k + s * 0.4, y(r) - s * 0.9 + turn).curve(k + s * 1.6, y(r) - s * 0.6, k - s * 0.4, y(r), k - s * 3, y(r));
          pen.line(0, y(r));
        } else pen.line(0, pen.y);
        add(pen);
      }
      for (let i = 0; i < 4; i++) marks[i] = { x: 0, y: y(i) - (phone ? 46 : 50), w: w * (phone ? 0.93 : 0.94) };
    } else if (state === "bookings") {
      // A week: a rule along the top, a line between each day, and a box for each booking.
      const top = h * 0.1;
      const right = w * (phone ? 0.94 : 0.96);
      const col = right / 5;
      const foot = h * 0.97;
      const day = (i: number) => col * i;
      for (let i = 0; i < 6; i++) {
        const x = day(5 - i) + 1;
        const pen = along(top + i * 0.8);
        if (pen.x > x + BEND) pen.line(x + BEND, top + i * 0.8);
        add(pen.curve(x + 5, pen.y, x, pen.y + 5, x, top + BEND).line(x, foot));
      }
      // Day, then how far down.
      const booked = [[0, 0.16], [1, 0.46], [2, 0.26], [4, 0.66]];
      const tall = h * (phone ? 0.17 : 0.19);
      const box = (i: number, shift: number) => {
        const [d, t] = booked[i];
        const [x, y] = [day(d) + 7 + shift, top + (foot - top) * t + shift];
        const [r, b] = [day(d + 1) - 6 + shift, y + tall * (phone && i === 2 ? 1.5 : 1)];
        const pen = along(top);
        pen.line(Math.min(pen.x, day(d + 1) + 1), top).lift(day(d + 1), y + 2);
        pen.wide = 1.1;
        pen.hot = i === 2 ? 1 : 0;
        return pen.lift(r, y).line(x, y).line(x, b).line(r, b).line(r, y);
      };
      for (let i = 0; i < 4; i++) {
        add(box(i, 0), box(i, i === 2 ? (phone ? 5 : 9) : 0));
        const [d, t] = booked[i];
        marks[4 + i] = { x: day(d) + (phone ? (i === 2 ? 18 : 12) : 21), y: top + (foot - top) * t + (phone ? 9 : 16), w: col - (phone ? 14 : 30) };
      }
      add(along(top, 2).line(0, top), along(top, 2).line(0, top));
    } else {
      // The house, from above, with a note in each room.
      const [l, r, t, b] = [w * 0.02, w * (phone ? 0.93 : 0.9), h * 0.07, h * 0.96];
      const [mx, my] = [w * (phone ? 0.47 : 0.5), h * 0.52];
      const door = phone ? 34 : 54;
      for (let i = 0; i < COUNT; i++) {
        const o = ((i % 4) - 1.5) * 1.3;
        const pen = along(t + o);
        if (i < 6) {
          // Round the outside, leaving the front door open.
          if (i % 2) pen.line(l + o, t + o).line(l + o, b + o).line(mx - door * 0.6, b + o);
          else pen.line(r + o, t + o).line(r + o, b + o).line(mx + door * 0.6, b + o);
        } else if (i < 9) pen.line(mx + o, t + o).line(mx + o, my - door * 0.9).lift(mx + o, my + door * 0.1).line(mx + o, my + (b - my) * 0.55);
        else if (i < 12) pen.line(l + o, t + o).lift(l + o, my + o).line(mx - door * 1.3, my + o).lift(mx - door * 0.3, my + o).line(mx + o, my + o);
        else if (i < 14) pen.line(r + o, t + o).lift(r + o, my + o).line(mx + door * 1.6, my + o).lift(mx + door * 0.5, my + o).line(mx + o, my + o);
        else {
          // Under the sink: round and round.
          const [cx, cy, ring] = [w * (phone ? 0.34 : 0.37), my + (b - my) * (phone ? 0.77 : 0.7), phone ? 11 : 19];
          pen.line(r, t).lift(cx + ring, cy);
          pen.hot = 1;
          pen.wide = 2.4;
          for (let a = 0; a <= 60; a++) pen.to(cx + Math.cos(a * 0.314) * ring * (0.35 + (0.65 * a) / 60), cy + Math.sin(a * 0.314) * ring * (0.35 + (0.65 * a) / 60));
        }
        add(pen);
      }
      const pad = phone ? 12 : 26;
      const half = mx - l - pad * 1.6;
      // Kitchen, bedroom, hall, bathroom.
      marks[8] = { x: l + pad, y: my + pad, w: half };
      marks[9] = { x: l + pad, y: t + pad, w: half };
      marks[10] = { x: mx + pad, y: my + pad, w: r - mx - pad * 1.4 };
      marks[11] = { x: mx + pad, y: t + pad, w: r - mx - pad * 1.4 };
    }
    return { threads, marks };
  },
};

// ---------------------------------------------------------------------------
// The ending: everything the line has carried gathers into one address.

const address: Piece = {
  points: (phone) => (phone ? 760 : 1000),
  strands: (phone) => [phone ? 26 : 46],
  gain: (phone) => (phone ? 0.5 : 0.46),
  draw: 3.4,
  make(text, w, h, lx, phone) {
    const at = text.indexOf("@");
    // Too long for a phone, so it breaks where you'd pause to say it.
    const lines = phone ? [text.slice(0, text.indexOf(".")), text.slice(text.indexOf("."), at), text.slice(at)] : [text];
    const em = (w * (phone ? 0.97 : 0.985)) / Math.max(...lines.map((l) => widthOf(l, 0.22)));
    const pitch = em * 0.92;
    const last = h - em * 0.3;
    const base = (i: number) => last - pitch * (lines.length - 1 - i);
    const first = base(0);
    const rise = first - em * 0.75;
    const most = phone ? 24 : 44;
    const pen = new Pen(lx, 0, 1.4);
    // Out of the line, wide across the page, and back round into the first letter.
    pen.curve(lx, rise * 0.74, w * 0.72, rise * 0.8, w * 0.5, rise * 0.64, most);
    pen.curve(w * 0.225, rise * 0.44, -w * 0.1, rise * 0.5, -w * (phone ? 0.02 : 0.025), rise * 0.96 + em * 0.2, most * 0.4);
    const wide = em * 0.021 + 0.7;
    const [x, y] = strokes(lines[0], 0, first, em, 0.22)[0];
    pen.curve(-w * 0.01, first + em * 0.05, x - em * 0.25, first + em * 0.05, x, y, wide);
    lines.forEach((line, i) => write(pen, strokes(line, 0, base(i), em, 0.22), em * 0.07));
    return { threads: [pen.thread] };
  },
};

// ---------------------------------------------------------------------------
// Trivia on Tap, kept small: a question hanging loose, which the line picks up as a tick.

const quiz: Piece = {
  points: () => 120,
  strands: (phone) => [phone ? 6 : 10],
  gain: () => 0.42,
  draw: 1.4,
  make(state, w, h, lx) {
    const r = h * 0.2;
    const [x, y] = [w * 0.4, h * 0.34];
    if (state === "asked") {
      const pen = new Pen(lx, y, 1).lift(x - r, y);
      pen.wide = 1.6;
      pen.curve(x - r, y - r * 1.35, x + r, y - r * 1.35, x + r, y).curve(x + r, y + r * 0.95, x, y + r * 0.8, x, y + r * 1.9);
      return { threads: [pen.lift(x, y + r * 2.65).line(x, y + r * 2.8).thread] };
    }
    const pen = new Pen(lx, h * 0.1, 1.2).curve(lx, -h * 0.06, x + r * 3, y - r * 2.7, x + r * 1.9, y - r * 1.2, 1.8);
    return { threads: [pen.line(x - r * 0.2, y + r * 1.9).line(x - r * 1.3, y + r * 0.7).thread] };
  },
};

export const PIECES = { caught, gap, jobs, quiz, address };
export type PieceName = keyof typeof PIECES;
