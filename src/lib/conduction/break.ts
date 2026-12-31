// Breaking the line, in the hero's cable or on the line below it, down to the last section: press and hold, and it strains, snaps and goes
// dark all the way down. Then the fibres find a way round the gap.

export type BreakState = "whole" | "broken" | "mended";

const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v);
const smooth = (v: number) => v * v * (3 - 2 * v);

/** Seconds of holding before it snaps, how long it stays broken, and how long it takes to mend. */
const SNAP = 0.85;
const REST = 3.4;
const HELD = 4.4;
const MEND = 4.4;
/** A click is not a hold. */
const CLICK = 0.18;

/** How far the dark, or the returning light, has run in px. It gathers speed. */
const run = (s: number) => (s <= 0 ? 0 : 1400 * s + 1800 * s * s);

export class Break {
  /** Where on the cable's curve it broke. */
  at = 0.4;
  /** Broken further down instead: how far along the page's line, in px. */
  px: number | null = null;
  /** How far apart the ends are, and how far the fibres spread round the gap: 0 to 1. */
  cut = 0;
  splay = 0;
  /** Everything between these two is out, in px past the break. Equal when nothing is. */
  relit = 0;
  dark = 0;
  private phase: "idle" | "strain" | "broken" | "mend" = "idle";
  private held = false;
  private strain = 0;
  private age = 0;
  private ran = 0;
  private said: BreakState = "whole";

  /** `still` is for reduced motion: it breaks and mends at once, and only when asked. */
  constructor(
    private still: boolean,
    private tell: (state: BreakState) => void,
  ) {}

  get idle() {
    return this.phase === "idle";
  }

  /** The light is out: from the snap until it starts to come back. */
  get out() {
    return this.dark > 0 && this.relit <= 0;
  }

  press(at: number, px: number | null = null) {
    if (this.still || this.phase !== "idle") return;
    this.at = at;
    this.px = px;
    this.held = true;
    this.phase = "strain";
    this.strain = 0;
    this.age = 0;
  }

  release() {
    this.held = false;
  }

  /** The button: no holding needed. */
  trip(at: number) {
    if (this.still || this.phase === "idle" || this.phase === "strain") this.px = null;
    if (this.still) {
      const broken = this.cut > 0;
      this.at = at;
      this.cut = this.splay = broken ? 0 : 1;
      this.dark = broken ? 0 : 1e6;
      this.say(broken ? "whole" : "broken");
    } else if (this.phase === "idle" || this.phase === "strain") {
      this.at = at;
      this.snap();
    }
  }

  /** Whole again at once, for when the cable itself goes away. */
  reset() {
    this.phase = "idle";
    this.held = false;
    this.cut = this.splay = this.relit = this.dark = 0;
    this.say("whole");
  }

  private snap() {
    this.phase = "broken";
    this.age = this.ran = 0;
    this.say("broken");
  }

  private say(state: BreakState) {
    if (state === this.said) return;
    this.said = state;
    this.tell(state);
  }

  step(dt: number) {
    if (this.still || this.phase === "idle") return;
    this.age += dt;
    if (this.phase === "strain") {
      if (!this.held) this.strain -= dt / 0.35;
      else if (this.age > CLICK) this.strain += dt / SNAP;
      this.splay = 0.34 * smooth(clamp01(this.strain));
      if (this.strain >= 1) this.snap();
      else if (!this.held && this.strain <= 0) this.phase = "idle";
      return;
    }
    this.ran += dt;
    this.dark = run(this.ran);
    if (this.phase === "broken") {
      this.cut = clamp01(this.age / 0.12);
      const out = 1 - (1 - clamp01(this.age / 0.6)) ** 3;
      this.splay = Math.max(this.splay, 0.34 + 0.66 * out);
      if (this.age > (this.held ? HELD : REST)) {
        this.phase = "mend";
        this.age = 0;
      }
      return;
    }
    this.cut = 1 - clamp01(this.age / 1.3);
    this.splay = 1 - smooth(clamp01((this.age - 0.7) / (MEND - 0.9)));
    this.relit = run(this.age - 0.8);
    if (this.age > 0.9) this.say("mended");
    if (this.age < MEND) return;
    this.reset();
  }
}
