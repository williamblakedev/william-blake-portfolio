import type { RefObject } from "react";
import { Rail } from "./Rail";

type ChapterProps = {
  id: string;
  index: string;
  name: string;
  org: string;
  role: string;
  dates: string;
  title: string;
  body: readonly string[];
  sectionRef: RefObject<HTMLElement | null>;
  elRef: RefObject<HTMLDivElement | null>;
  /** DOM drawn on top of the figure: labels, readouts, controls. */
  overlay?: React.ReactNode;
  /** A panel at the foot of the figure. The stage grows on phones to fit it. */
  dock?: React.ReactNode;
  children?: React.ReactNode;
  /** For a chapter with less to read, so its figure doesn't outstay the words. */
  short?: boolean;
  /** On phones, hold the figure still while the signal runs through it. */
  pin?: boolean;
};

export function Chapter({
  id,
  index,
  name,
  org,
  role,
  dates,
  title,
  body,
  sectionRef,
  elRef,
  overlay,
  dock,
  children,
  short,
  pin,
}: ChapterProps) {
  const headingId = `${id}-title`;
  return (
    <section
      id={id}
      ref={sectionRef}
      aria-labelledby={headingId}
      data-chapter={`${index} ${name}`}
      className={`relative max-[899px]:scroll-mt-16 ${short ? "min-[900px]:min-h-[155vh]" : "min-[900px]:min-h-[180vh]"}`}
    >
      <div className={`stage-col ${dock ? "has-dock" : ""} ${pin ? "is-pinned" : ""} ${short ? "is-short" : ""}`}>
        <div ref={elRef} className="stage-sticky">
          {overlay}
          {dock ? <div className="stage-dock">{dock}</div> : null}
        </div>
      </div>

      <div className="max-[899px]:relative">
        {/* On phones the figure sits above the text, so a rail carries the line past the words. */}
        <Rail className="min-[900px]:hidden" />
      <div className="col-text pt-10 pb-[7vh] min-[900px]:pt-[20vh] min-[900px]:pb-[16vh]">
        <header className="rise">
          <p className="label flex items-baseline gap-3 text-signal">
            <span className="readout text-signal">{index}</span>
            <span>{name}</span>
          </p>
          <p className="mt-6 font-display text-[0.95rem] font-semibold tracking-tight text-ink [font-variation-settings:'wdth'_105]">
            {org}
          </p>
          <p className="mt-1 text-[0.95rem] text-ink-2">
            {role} <span className="text-ink-3">·</span> <span className="whitespace-nowrap">{dates}</span>
          </p>
          <h2
            id={headingId}
            data-light="text"
            className="display mt-10 text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink"
          >
            {title}
          </h2>
        </header>
        <div className="prose-body mt-10 max-w-[36rem]">
          {body.map((p, i) => (
            <p key={i} className="rise" style={{ "--d": `${i * 60}ms` } as React.CSSProperties}>
              {p}
            </p>
          ))}
        </div>
        {children}
      </div>
      </div>
    </section>
  );
}

export function Stack({ items }: { items: readonly string[] }) {
  return (
    <p className="readout mt-10 leading-loose text-ink-2">
      {items.map((s, i) => (
        <span key={s}>
          {i > 0 ? <span className="px-2 text-ink-3">/</span> : null}
          {s}
        </span>
      ))}
    </p>
  );
}
