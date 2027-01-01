// What you touched becomes the next page. Each flight takes the real lines or words
// off one page and sets them down on the next, over the top of both.

import { pose } from "./conduction/canvas";

type Figures = typeof import("./conduction/figures");

let figures: Figures | null = null;
/** The body's shape, fetched ahead so a click never waits for it. The home page has it already. */
export function ready() {
  void import("./conduction/figures").then((m) => (figures = m), () => {});
}

const HEALTH = "/work/health-nz";
/** Points along each line. Enough for an elbow. */
const N = 26;
const TRAVEL = 620;
const FADE = 220;

const inView = (r: DOMRect) => r.bottom > 64 && r.top < window.innerHeight && r.width > 0;
const glide = (t: number) => 1 - (1 - t) ** 3;
const ease = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

/** The same line, as N points spaced evenly along it. */
function even(p: number[]): number[] {
  const at = [0];
  for (let i = 2; i < p.length; i += 2) at.push(at[at.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
  const out: number[] = [];
  for (let n = 0, k = 1; n < N; n++) {
    const d = (n / (N - 1)) * at[at.length - 1];
    while (k < at.length - 1 && at[k] < d) k++;
    const t = (d - at[k - 1]) / (at[k] - at[k - 1] || 1);
    out.push(p[2 * k - 2] + (p[2 * k] - p[2 * k - 2]) * t, p[2 * k - 1] + (p[2 * k + 1] - p[2 * k - 1]) * t);
  }
  return out;
}

/** The nerves of the right arm, C5 to T1, where they are on screen now. */
function arm(): number[][] | null {
  const stage = document.querySelector("#nerve .stage-sticky");
  const line = document.getElementById("line-ref");
  if (!figures || !stage || !line) return null;
  const r = stage.getBoundingClientRect();
  const text = parseFloat(getComputedStyle(document.documentElement).fontSize) / 16;
  const nerves = figures.arm(r.width, r.height, line.getBoundingClientRect().left - r.left, text, pose.turn);
  const ys = nerves.flatMap((p) => p.filter((_, i) => i % 2)).map((y) => y + r.top);
  // Most of it has to be on screen, or the lines would come from nowhere.
  if (Math.min(...ys) < 0 || Math.max(...ys) > window.innerHeight) return null;
  return nerves.map((p) => even(p.map((v, i) => v + (i % 2 ? r.top : r.left))));
}

/** The rule under each of the five scores, from the score back to the label: the same way round as the arm, so no line has to flip over. */
function rows(): number[][] | null {
  const all = [...document.querySelectorAll(".worksheet-row")].map((el) => el.getBoundingClientRect());
  if (all.length !== 5 || all[0].top < 64 || all[4].bottom > window.innerHeight) return null;
  return all.map((r) => even([r.right, r.bottom - 0.5, r.left, r.bottom - 0.5]));
}

export type Flight = {
  kind: "nerve" | "title";
  /** The new page is in place. */
  land(back: boolean): void;
  stop(): void;
};

function nerve(svg: SVGSVGElement, to: string): Flight | null {
  const from = to === HEALTH ? arm() : rows();
  if (!from) return null;
  const target = to === HEALTH ? rows : arm;
  const root = document.documentElement;
  const paths = [...svg.querySelectorAll<SVGPathElement>("path")];
  const began = performance.now();
  let landed = 0;
  let set = 0;
  let out = 0;
  let last = from;
  let raf = requestAnimationFrame(frame);
  svg.dataset.on = "";

  function stop() {
    cancelAnimationFrame(raf);
    delete svg.dataset.on;
  }

  function frame(now: number) {
    raf = requestAnimationFrame(frame);
    let shown = Math.min(1, (now - began) / 90);
    if (landed) {
      // Asked for every frame: going back, the page may still be finding its place.
      const goal = target();
      // Going back, hold still until the body is drawn underneath: starting the canvas takes a moment.
      if (!set && goal && (to === HEALTH || root.dataset.gl || now - landed > 900)) set = now;
      // Nowhere on screen to land.
      if (!set && !goal && !out && now - landed > (to === HEALTH ? 60 : 400)) out = now;
      if (set) {
        const t = Math.min(1, (now - set) / TRAVEL);
        last = from!.map((a, r) => {
          const b = goal?.[r];
          if (!b) return last[r];
          return a.map((v, i) => {
            // The hand leads, and each nerve sets off just after the one above.
            const late = (1 - (i >> 1) / (N - 1)) * 0.2 + r * 0.035;
            return v + (b[i] - v) * ease(Math.min(1, Math.max(0, (t - late) / 0.66)));
          });
        });
        if (!out && t === 1) out = now;
      }
      if (out) shown = 1 - glide(Math.min(1, (now - out) / FADE));
    }
    svg.style.opacity = shown.toFixed(3);
    last.forEach((p, r) => {
      let d = `M${p[0].toFixed(1)} ${p[1].toFixed(1)}`;
      for (let i = 2; i < p.length; i += 2) d += `L${p[i].toFixed(1)} ${p[i + 1].toFixed(1)}`;
      paths[r].setAttribute("d", d);
      paths[r + 5].setAttribute("d", d);
    });
    if (out && shown <= 0) stop();
  }

  return { kind: "nerve", land: () => void (landed = performance.now()), stop };
}

/** A post's title, from the list to the top of its page or back. */
function title(el: HTMLElement): Flight | null {
  const from = el.getBoundingClientRect();
  if (!inView(from)) return null;
  const post = el.dataset.post!;
  const size = parseFloat(getComputedStyle(el).fontSize);
  let run: Animation | null = null;
  let raf = 0;
  return {
    kind: "title",
    land(back) {
      const dest = document.querySelector<HTMLElement>(`main [data-post="${CSS.escape(post)}"]`);
      if (!dest) return;
      const go = () => {
        dest.style.visibility = "";
        const to = dest.getBoundingClientRect();
        if (!inView(to)) return;
        const k = size / parseFloat(getComputedStyle(dest).fontSize);
        run = dest.animate([{ transformOrigin: "0 0", transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${k})` }, { transformOrigin: "0 0", transform: "none" }], {
          duration: 520,
          easing: "cubic-bezier(0.2, 0.7, 0.1, 1)",
        });
      };
      if (!back) return go();
      // Two frames for the browser to put the page back where it was.
      dest.style.visibility = "hidden";
      raf = requestAnimationFrame(() => (raf = requestAnimationFrame(go)));
      setTimeout(() => (dest.style.visibility = ""), 200);
    },
    stop() {
      cancelAnimationFrame(raf);
      run?.cancel();
    },
  };
}

/** What can be carried from this page to that one, if anything on screen can. `link` is missing for the browser's own Back and Forward. */
export function handoff(svg: SVGSVGElement, from: string, to: string, link?: Element): Flight | null {
  if ((from === "/" && to === HEALTH) || (from === HEALTH && to === "/" && !link)) return nerve(svg, to);
  const words = link ? link.querySelector<HTMLElement>("[data-post]") : document.querySelector<HTMLElement>("main h1 [data-post]");
  return words ? title(words) : null;
}
