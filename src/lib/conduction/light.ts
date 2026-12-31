// Light from the signal, falling on the page. Any element marked `data-light`
// gets a ready-made lit layer on top. Each frame only moves or fades that
// layer, so the browser never has to repaint the text under it.

/** Where the signal is, in viewport px. */
export type Signal = { x: number; y: number };

type Lit = {
  el: HTMLElement;
  layer: HTMLElement;
  rect: DOMRect | null;
  /** The signal from the element's corner, and the element's box. Only writes: positions are read in `measure`. */
  place(dx: number, dy: number, box: DOMRect): void;
};

const span = (className: string, parent?: HTMLElement) => {
  const s = document.createElement("span");
  s.className = className;
  parent?.append(s);
  return s;
};

/** The heading again in the light's colour. The words are CSS content, so find, copy and screen readers skip them. */
function copyOf(el: HTMLElement, parent: HTMLElement) {
  const copy = span("lit-copy", parent);
  copy.dataset.t = (el.textContent ?? "").trim();
  return copy;
}

const move = (el: HTMLElement, x: number, y: number) => {
  // Whole pixels, or the moving copy of the text would blur.
  el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
};

/** A heading: a soft window slides over a lit copy, which slides back by the same amount and so stays put. */
function pool(el: HTMLElement, layer: HTMLElement): Lit["place"] {
  const view = span("lit-pool", layer);
  const copy = copyOf(el, view);
  let set = -1;
  return (dx, dy, { width }) => {
    // The copy has to wrap exactly where the heading does.
    if (width !== set) {
      set = width;
      copy.style.width = `${width}px`;
    }
    move(view, dx, dy);
    move(copy, -Math.round(dx), -Math.round(dy));
  };
}

/** A hairline: brightest beside the signal, and fading as it moves away up or down. */
function rule(_el: HTMLElement, layer: HTMLElement): Lit["place"] {
  layer.classList.add("lit-rule");
  const glow = span("lit-blob", layer);
  return (dx, dy) => {
    move(glow, dx, 0);
    const d = Math.min(1, Math.abs(dy) / 220);
    glow.style.opacity = ((1 - d * d) ** 2).toFixed(3);
  };
}

/** A photo: light spills across it from the signal's side. */
function photo(_el: HTMLElement, layer: HTMLElement): Lit["place"] {
  const spill = span("lit-blob", span("lit-spill is-photo", layer));
  return (dx, dy) => move(spill, dx, dy);
}

/** Corner radius of a lit panel (.lit-edge's inset). Panels are square, so the light runs right into the corners. */
const CORNER = 0;

/** A framed panel: the edge catches the light, and a little spills onto the face. */
function panel(_el: HTMLElement, layer: HTMLElement): Lit["place"] {
  const spill = span("lit-blob", span("lit-spill", layer));
  // Four thin strips rather than one masked ring, which stalls Chrome the first time it's drawn.
  const [top, bottom, left, right] = ["is-top", "is-bottom", "is-left", "is-right"].map((side) =>
    span("lit-blob", span(`lit-edge ${side}`, layer)),
  );
  return (dx, dy, { width, height }) => {
    move(spill, dx, dy);
    move(top, dx - CORNER, dy);
    move(bottom, dx - CORNER, dy - height);
    move(left, dx, dy - CORNER);
    move(right, dx - width, dy - CORNER);
  };
}

const KINDS = { text: pool, panel, rule, photo };

export class Light {
  private lit: Lit[];
  private on = false;

  constructor() {
    this.lit = [...document.querySelectorAll<HTMLElement>("[data-light]")].map((el) => {
      const layer = span("lit-layer");
      layer.setAttribute("aria-hidden", "true");
      const place = KINDS[el.dataset.light as keyof typeof KINDS](el, layer);
      el.append(layer);
      return { el, layer, rect: null, place };
    });
  }

  /** Read positions. Call before anything writes to the page this frame. */
  measure(height: number) {
    for (const l of this.lit) {
      const r = l.el.getBoundingClientRect();
      l.rect = r.bottom > -100 && r.top < height + 100 ? r : null;
    }
  }

  /** Put the light where the signal is, or fade it out if there isn't one. */
  shine(signal: Signal | null) {
    if (!!signal !== this.on) {
      this.on = !!signal;
      for (const l of this.lit) l.layer.classList.toggle("is-on", this.on);
    }
    if (!signal) return;
    for (const l of this.lit) {
      if (l.rect) l.place(signal.x - l.rect.left, signal.y - l.rect.top, l.rect);
    }
  }

  dispose() {
    this.shine(null);
    const gone = this.lit;
    this.lit = [];
    // Leave time for the fade.
    setTimeout(() => gone.forEach((l) => l.layer.remove()), 500);
  }
}
