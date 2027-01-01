// The home page's canvas, kept between visits. Opening WebGL stops the page for
// about a tenth of a second and compiling can take longer, so both happen once.

const OPTIONS: WebGLContextAttributes = { alpha: false, antialias: false, depth: false, stencil: false, powerPreference: "high-performance" };

/** How far the body is turned right now, how far the signal has run through it and where it's cut, and how much of it to show while its lines are elsewhere (unfold.ts). */
export const pose = { turn: 0, signal: 1, cut: 1, show: 1 };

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
