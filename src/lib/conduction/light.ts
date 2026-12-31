// Light from the signal, falling on the page. Any element marked `data-lit`
// gets a ready-made lit layer on top. Each frame only moves or fades that
// layer, so the browser never has to repaint the text under it.

/** Where the signal is, in viewport px. */
export type Signal = { x: number; y: number };

type Lit = {
  el: HTMLElement;
  layer: HTMLElement;
  rect: DOMRect | null;
  place(dx: number, dy: number, phone: boolean): void;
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
  const words = (el.textContent ?? "").trim().split(/\s+/);
  return {
    copy,
    words: words.map((w, i) => {
      if (i) copy.append(" ");
      const s = span("lit-word", copy);
      s.dataset.t = w;
      return s;
    }),
  };
}

const move = (el: HTMLElement, x: number, y: number) => {
  // Whole pixels, or the moving copy of the text would blur.
  el.style.transform = `translate3d(${Math.round(x)}px, ${Math.round(y)}px, 0)`;
};

/** Version 1: a soft window slides over a lit copy, which slides back by the same amount and so stays put. */
function pool(el: HTMLElement, layer: HTMLElement): Lit["place"] {
  const view = span("lit-pool", layer);
  const { copy } = copyOf(el, view);
  let width = -1;
  return (dx, dy) => {
    // The copy has to wrap exactly where the heading does.
    if (el.clientWidth !== width) {
      width = el.clientWidth;
      copy.style.width = `${el.getBoundingClientRect().width}px`;
    }
    move(view, dx, dy);
    move(copy, -Math.round(dx), -Math.round(dy));
  };
}

/** Version 2: each word brightens on its own. */
function words(el: HTMLElement, layer: HTMLElement): Lit["place"] {
  const all = copyOf(el, layer).words;
  let width = -1;
  let at: [number, number][] = [];
  return (dx, dy, phone) => {
    if (el.offsetWidth !== width) {
      width = el.offsetWidth;
      at = all.map((w) => [w.offsetLeft + w.offsetWidth / 2, w.offsetTop + w.offsetHeight / 2]);
    }
    const [rx, ry] = phone ? [340, 130] : [1150, 210];
    all.forEach((w, i) => {
      const d = Math.min(1, Math.hypot((at[i][0] - dx) / rx, (at[i][1] - dy) / ry));
      w.style.opacity = ((1 - d * d) ** 2).toFixed(3);
    });
  };
}

/** A framed picture: the edge catches the light, and a little spills onto the picture. */
function panel(_el: HTMLElement, layer: HTMLElement): Lit["place"] {
  const spill = span("lit-blob", span("lit-spill", layer));
  const edge = span("lit-blob", span("lit-edge", layer));
  return (dx, dy) => {
    move(spill, dx, dy);
    move(edge, dx, dy);
  };
}

export class Light {
  private lit: Lit[];
  private on = false;

  constructor(version: "pool" | "words") {
    this.lit = [...document.querySelectorAll<HTMLElement>("[data-lit]")].map((el) => {
      const layer = span("lit-layer");
      layer.setAttribute("aria-hidden", "true");
      const make = el.dataset.lit === "panel" ? panel : version === "words" ? words : pool;
      const place = make(el, layer);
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
  shine(signal: Signal | null, phone: boolean) {
    if (!!signal !== this.on) {
      this.on = !!signal;
      for (const l of this.lit) l.layer.classList.toggle("is-on", this.on);
    }
    // PROTOTYPE: lets the tracking test read the position. Remove with ?light=.
    (window as unknown as { signalAt: Signal | null }).signalAt = signal;
    if (!signal) return;
    for (const l of this.lit) {
      if (l.rect) l.place(signal.x - l.rect.left, signal.y - l.rect.top, phone);
    }
  }

  dispose() {
    this.shine(null, false);
    const gone = this.lit;
    this.lit = [];
    // Leave time for the fade.
    setTimeout(() => gone.forEach((l) => l.layer.remove()), 500);
  }
}
