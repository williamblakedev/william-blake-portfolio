// The home page's canvas, kept between visits. Opening WebGL stops the page for
// about a tenth of a second and compiling can take longer, so both happen once.

const OPTIONS: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" };

/** How far the body is turned right now, how far the signal has run through it and where it's cut, and how much of it to show while its lines are elsewhere (unfold.ts). */
export const pose = { turn: 0, signal: 1, cut: 1, show: 1, /** The power line: how far the signal is down its first pole (0 to 1), and which pole is broken. */ grid: 1, pole: 1 };

/** The sunset without its poles, and how far down the screen its horizon was. */
export type Sky = { picture: HTMLCanvasElement; y: number };
/** Takes one, while the home page is drawing it (shot.ts). */
export const lens: { sky: (() => Sky | null) | null } = { sky: null };

let kept: HTMLCanvasElement | null = null;

export const open = (canvas: HTMLCanvasElement) => canvas.getContext("webgl2", OPTIONS);

/** True if the next canvas is ready to draw on. */
export const hasCanvas = () => !!kept && open(kept)?.isContextLost() === false;

export function takeCanvas(): HTMLCanvasElement {
  if (kept && hasCanvas()) return kept;
  kept = document.createElement("canvas");
  kept.className = "pointer-events-none fixed inset-0 z-0 h-full w-full";
  kept.setAttribute("aria-hidden", "true");
  return kept;
}

/** Out of sight while something else stands in for it (shot.ts). */
export function hideCanvas(hidden: boolean) {
  if (kept) kept.style.visibility = hidden ? "hidden" : "";
}

/** Off the page, and down to one pixel so it holds almost no memory. */
export function leaveCanvas(canvas: HTMLCanvasElement) {
  canvas.remove();
  canvas.width = canvas.height = 1;
}

/** Someone is pointing at a link home. Only the code: opening WebGL here would hold up the click. */
export function fetchEngine() {
  void import("./engine").catch(() => {});
  void import("./light").catch(() => {});
}
