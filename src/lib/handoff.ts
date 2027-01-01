// What you touched becomes the next page. Each flight takes the real lines or words
// off one page and sets them down on the next, over the top of both.

let body: typeof import("./conduction/unfold") | null = null;
let photo: typeof import("./conduction/shot") | null = null;
/** Both are fetched ahead, so a click never waits for them. */
export function ready() {
  void import("./conduction/unfold").then((m) => (body = m).prepare(), () => {});
  void import("./conduction/shot").then((m) => (photo = m).prepare(), () => {});
}

/** Case studies the home page opens into. */
export const OPENS: Record<string, (canvas: HTMLCanvasElement, to: string) => Flight | null> = {
  "/work/health-nz": (canvas, to) => body?.unfold(canvas, to) ?? null,
  "/work/top-energy": (canvas, to) => photo?.shoot(canvas, to) ?? null,
};

/** Where on the home page each of them opens from. */
const SCENES: Record<string, string> = { "/work/health-nz": "#nerve", "/work/top-energy": "#grid" };

const inView = (r: DOMRect) => r.bottom > 64 && r.top < window.innerHeight && r.width > 0;

export type Flight = {
  kind: "nerve" | "shot" | "title";
  /** The new page is in place. */
  land(back: boolean): void;
  stop(): void;
};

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
export function handoff(canvas: HTMLCanvasElement, from: string, to: string, link?: Element): Flight | null {
  if (from === "/" && OPENS[to]) return OPENS[to](canvas, to);
  // By a link only if it goes to that same scene.
  if (to === "/" && OPENS[from] && (!link || (link as HTMLAnchorElement).hash === SCENES[from])) return OPENS[from](canvas, to);
  const words = link ? link.querySelector<HTMLElement>("[data-post]") : document.querySelector<HTMLElement>("main h1 [data-post]");
  return words ? title(words) : null;
}
