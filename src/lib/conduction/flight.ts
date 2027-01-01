// What every hand-over between the home page and a case study has in common: one
// timeline that can turn round halfway, the leaving page's words fading over the
// new one, and knowing when to give up. The drawing itself is each scene's own.

const SETTLE = 240;
/** Past the end of the timeline, for whatever was drawn to fade into the page. */
export const REST = 0.3;

export const clamp = (t: number) => Math.min(1, Math.max(0, t));
export const smooth = (t: number) => t * t * (3 - 2 * t);
/** Gets going quickly and takes its time to settle. */
const out = (t: number) => 1 - (1 - t ** 1.7) ** 3.4;
/** The way home is the same move the other way round, so it has to settle at the other end. */
export const ease = (t: number, home: boolean) => (home ? 1 - out(1 - t) : out(t));

export type At = { rect: DOMRect };
/** `veil`: the home page is already up underneath, and has to stay out of sight until the scene opens onto it. */
export type Moment = { p: number; alpha: number; home: boolean; landed: boolean; veil: boolean };
export type Box = { x: number; y: number; w: number; h: number };
type Leaving = { selector: string; over?: boolean; hold?: boolean };

export type Scene<H extends At, P> = {
  kind: "nerve" | "shot";
  path: string;
  /** It's a picture that covers the page, rather than lines over it. */
  solid?: boolean;
  /** Where that picture is now. */
  frame?(h: H, p: P, m: Moment): Box;
  /** How long it takes, there and back. */
  ms: [number, number];
  /** Where things are on each page now, or null if that page isn't up. */
  home(): H | null;
  page(): P | null;
  /** Whether enough of it is on screen to set off from, or to come back to. */
  leaves(h: H): boolean;
  reaches(h: H): boolean;
  returns(p: P): boolean;
  /** Called once the home page's canvas is running, until it says yes. */
  ready?(h: H): boolean;
  leaving(toPage: boolean): Leaving[];
  /** How much of its own figure the engine should draw. */
  show?(amount: number): void;
  draw(ctx: CanvasRenderingContext2D, h: H | null, p: P | null, m: Moment): void;
  done?(): void;
};

type Ghost = Leaving & { from: HTMLElement; copy: HTMLElement; rect: DOMRect };

/** A copy of what's leaving, to hold over the new page for a moment so nothing blinks out. */
function ghostOf(what: Leaving): Ghost[] {
  const el = document.querySelector<HTMLElement>(what.selector);
  if (!el) return [];
  const copy = el.cloneNode(true) as HTMLElement;
  // As it is now, even if it was still appearing: nothing in the copy plays its entrance again.
  const parts = ".rise, .org, h1, h1 + p, .case-facts > div, .worksheet, .worksheet ~ *, .worksheet-score";
  const was = el.querySelectorAll(parts);
  copy.querySelectorAll<HTMLElement>(parts).forEach((x, i) => {
    x.classList.remove("rise");
    x.style.animation = "none";
    x.style.opacity = getComputedStyle(was[i]).opacity;
  });
  copy.querySelectorAll("[id]").forEach((x) => x.removeAttribute("id"));
  copy.querySelectorAll("script").forEach((x) => x.remove());
  copy.inert = true;
  copy.ariaHidden = "true";
  copy.dataset.ghost = "";
  return [{ ...what, from: el, copy, rect: el.getBoundingClientRect() }];
}

/** Keeps a copy that's above everything off the menu bar, and off the picture when that's in front of it. */
function trim({ copy, rect: r, over }: Ghost, hole?: Box) {
  Object.assign(copy.style, { left: `${r.left}px`, top: `${r.top}px` });
  if (!over) return;
  const nav = document.querySelector("header")?.getBoundingClientRect().bottom ?? 0;
  const cut = hole ? `M${hole.x - r.left} ${hole.y - r.top}h${hole.w}v${hole.h}h${-hole.w}Z` : "";
  copy.style.clipPath = `path(evenodd, "M-9999 ${nav - r.top}H9999V9999H-9999Z${cut}")`;
}

/** Where the original last was. Under the menu bar, unless the drawing would cover it. */
function place(g: Ghost, hole?: Box) {
  const { copy, rect: r, over } = g;
  Object.assign(copy.style, { position: "fixed", left: `${r.left}px`, top: `${r.top}px`, right: "auto", bottom: "auto", width: `${r.width}px`, height: `${r.height}px`, margin: "0", zIndex: over ? "46" : "39", pointerEvents: "none" });
  trim(g, hole);
  document.body.append(copy);
}

const fade = ({ copy }: Ghost) =>
  void copy.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 150, easing: "ease-out", fill: "forwards" }).finished.then(() => copy.remove(), () => {});

type Going = Moment & { scene: unknown; h: unknown; page: unknown; to: string; ghosts: Ghost[]; held: Ghost[]; ending: boolean; end(): void };
let going: Going | null = null;
let raf = 0;

export function fly<H extends At, P>(canvas: HTMLCanvasElement, scene: Scene<H, P>, to: string) {
  const root = document.documentElement;
  const toPage = to === scene.path;
  // Turned round before it finished: carry on from here.
  const turned = going && going.scene === scene && going.to !== to ? going : null;
  if (going && !turned) going.end();
  const h = scene.home() ?? (turned?.h as H | undefined) ?? null;
  const page = scene.page() ?? (turned?.page as P | undefined) ?? null;
  if (toPage ? !h || root.dataset.gl !== "on" || (!turned && !scene.leaves(h)) : !page || !scene.returns(page)) return null;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  cancelAnimationFrame(raf);
  for (const g of [...(going?.ghosts ?? []), ...(going?.held ?? [])]) g.copy.remove();

  const end = () => {
    cancelAnimationFrame(raf);
    for (const g of [...me.ghosts, ...me.held]) g.copy.remove();
    going = null;
    scene.show?.(1);
    scene.done?.();
    delete canvas.dataset.on;
    // A full-screen canvas is a lot of memory to keep for nothing.
    canvas.width = canvas.height = 1;
  };
  // Turned round partway, a picture hides some of the page already, and that mustn't come back to be faded.
  const midway = !!scene.solid && !!turned && turned.p > 0 && turned.p < 1;
  const me = {
    scene,
    h,
    page,
    to,
    landed: false,
    p: turned?.p ?? (toPage ? 0 : 1.04),
    alpha: turned?.alpha ?? (scene.solid ? 0 : 0.5),
    home: turned?.home ?? !toPage,
    veil: turned?.veil ?? false,
    ghosts: midway && toPage ? [] : scene.leaving(toPage).filter((x) => !midway || !x.hold).flatMap(ghostOf),
    held: [] as Ghost[],
    ending: false,
    end,
  };
  going = me;
  // The picture goes over the words straight away, so their copies go over that.
  if (scene.solid && toPage) for (const g of me.ghosts) place(g);

  // Not finer than the eye can follow in motion.
  const dpr = Math.min(window.devicePixelRatio, 1.5);
  const draw = () => {
    const [w, hgt] = [Math.round(root.clientWidth * dpr), Math.round(window.innerHeight * dpr)];
    if (canvas.width !== w || canvas.height !== hgt) [canvas.width, canvas.height] = [w, hgt];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, root.clientWidth, window.innerHeight);
    scene.draw(ctx, me.h, me.page, me);
  };
  canvas.dataset.on = "";
  let last = performance.now();
  let waited = 0;
  let since = 0;
  let pace = 16;
  let ready = false;

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame);
    // One slow frame holds the motion up rather than making it jump. A slow device just gets fewer of them.
    const gap = Math.max(0, now - last);
    const dt = Math.min(gap, Math.max(34, pace * 1.25));
    pace += (gap - pace) * 0.3;
    last = now;
    const here = scene.home();
    // Back at home, the browser can take a frame or two to scroll to where it was left.
    if (here && (toPage || waited > 400 || (here.rect.bottom > 0 && here.rect.top < window.innerHeight))) me.h = here;
    me.page = scene.page() ?? me.page;
    // The page can still be scrolled while the next one loads.
    if (!me.landed) 
      for (const g of me.ghosts) {
        if (!g.from.isConnected) continue;
        g.rect = g.from.getBoundingClientRect();
        if (g.copy.isConnected) trim(g);
      }
    if (me.ending) {
      me.held.splice(0).forEach(fade);
      me.alpha -= dt / 140;
      scene.show?.(1 - Math.max(0, me.alpha));
    } else {
      me.alpha = Math.min(1, me.alpha + dt / 90);
      if (me.landed && toPage) {
        me.p += dt / scene.ms[0];
        if (me.p >= 1 + REST) return end();
      } else if (me.landed) {
        waited += dt;
        const gl = root.dataset.gl;
        // Hold still while the canvas starts. Without one, or with the figure out of sight, there's nothing to go back to.
        if (gl === "on") {
          if (!me.h || !scene.reaches(me.h)) me.ending = true;
          else if ((ready ||= scene.ready?.(me.h) ?? true)) {
            me.held.splice(0).forEach(fade);
            me.p = Math.max(0, me.p - dt / scene.ms[1]);
          }
        }
        if (ready ? gl !== "on" : waited > 1500 || (gl && gl !== "on")) me.ending = true;
        if (me.p === 0) {
          since += dt;
          me.alpha = 1 - smooth(clamp(since / SETTLE));
          scene.show?.(smooth(clamp(since / (SETTLE * 0.7))));
        }
      }
    }
    if (me.alpha <= 0 && (me.ending || me.landed)) return end();
    draw();
  };
  draw();
  raf = requestAnimationFrame(frame);

  return {
    kind: scene.kind,
    land() {
      if (going !== me) return;
      me.landed = true;
      if (scene.solid) {
        // What it was fading in over has gone.
        me.alpha = 1;
        me.veil = !toPage;
      }
      const hole = midway && me.h && me.page ? scene.frame?.(me.h, me.page, me) : undefined;
      // The engine leaves the figure out until it's back.
      scene.show?.(toPage ? 1 : 0);
      for (const g of me.ghosts) {
        if (!g.copy.isConnected) place(g, hole);
        if (g.hold) me.held.push(g);
        else fade(g);
      }
      me.ghosts = [];
    },
    /** Called off. It fades, unless another flight picks it up from here. */
    stop() {
      if (going === me) me.ending = true;
    },
  };
}
