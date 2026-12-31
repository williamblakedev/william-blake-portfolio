// The cable's light on the hero name: a warm copy of the letters, masked to
// a soft band along the cable's own curve, so only what is near it catches.

const SCALE = 0.25;

export class NameLight {
  private layer: HTMLElement | null = null;
  private on = false;
  private timer = 0;

  /** Drawn a moment later, outside the frame, so it never holds up the page while it loads. */
  place(...at: Parameters<NameLight["draw"]>) {
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.draw(...at), 250);
  }

  /** `points` run along the cable in the hero's px, `reach` is how far its light carries. */
  private draw(hero: HTMLElement, points: number[], reach: number, strength: number) {
    const name = hero.querySelector<HTMLElement>("#hero-name");
    if (!name) return;
    const w = name.offsetWidth;
    const h = name.offsetHeight;
    const canvas = document.createElement("canvas");
    canvas.width = Math.ceil(w * SCALE);
    canvas.height = Math.ceil(h * SCALE);
    const c = canvas.getContext("2d");
    if (!c) return;
    let x = 0;
    let y = 0;
    for (let e: HTMLElement | null = name; e && e !== hero; e = e.offsetParent as HTMLElement | null) {
      x += e.offsetLeft;
      y += e.offsetTop;
    }
    // Wide faint strokes under narrow ones: a soft edge without a blur filter, which Safari's canvas lacks.
    c.scale(SCALE, SCALE);
    c.translate(-x, -y);
    c.lineCap = "round";
    c.lineJoin = "round";
    c.beginPath();
    for (let i = 0; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    const rings = 14;
    c.strokeStyle = `rgba(0, 0, 0, ${1 - (1 - strength) ** (1 / rings)})`;
    for (let i = 1; i <= rings; i++) {
      c.lineWidth = 2 * reach * (i / rings);
      c.stroke();
    }
    if (!this.layer) {
      this.layer = document.createElement("span");
      this.layer.className = "name-light";
      this.layer.setAttribute("aria-hidden", "true");
      // CSS content, so find, copy and screen readers only meet the name once.
      this.layer.dataset.t = "William\nBlake";
      name.append(this.layer);
    }
    const mask = `url(${canvas.toDataURL()}) 0 0 / 100% 100% no-repeat`;
    this.layer.style.setProperty("-webkit-mask", mask);
    this.layer.style.setProperty("mask", mask);
    // A frame later, so the first fade has something to start from.
    if (this.on) requestAnimationFrame(() => this.layer?.classList.toggle("is-on", this.on));
  }

  shine(on: boolean) {
    if (on === this.on) return;
    this.on = on;
    this.layer?.classList.toggle("is-on", on);
  }

  dispose() {
    clearTimeout(this.timer);
    this.layer?.remove();
    this.layer = null;
  }
}
