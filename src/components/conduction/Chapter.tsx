import type { RefObject } from "react";
import { Claim, WorkingCard } from "@/components/Working";
import { Rail } from "./Rail";

type ChapterProps = {
  id: string;
  org: string;
  role: string;
  dates: string;
  title: string;
  body: readonly string[];
  /** The working for a claim in the last paragraph. Its card opens under it. */
  working?: string;
  sectionRef: RefObject<HTMLElement | null>;
  elRef: RefObject<HTMLDivElement | null>;
  /** DOM drawn on top of the figure: labels, readouts, controls. */
  overlay?: React.ReactNode;
  /** A panel at the foot of the figure. The stage grows on phones to fit it. */
  dock?: React.ReactNode;
  children?: React.ReactNode;
  /** On phones, hold the figure still while the signal runs through it. */
  pin?: boolean;
  /** On phones, say what it is before showing it. Beside each other on desktop, so the order only shows there. */
  wordsFirst?: boolean;
};

export function Chapter({
  id,
  org,
  role,
  dates,
  title,
  body,
  working,
  sectionRef,
  elRef,
  overlay,
  dock,
  children,
  pin,
  wordsFirst,
}: ChapterProps) {
  const headingId = `${id}-title`;
  // The engine follows the line in page order, so this has to be the real order and not only how it looks.
  const figure = (
    <div className={`stage-col ${dock ? "has-dock" : ""} ${pin ? "is-pinned" : ""}`}>
      <div ref={elRef} className="stage-sticky">
        {overlay}
        {dock ? <div className="stage-dock">{dock}</div> : null}
      </div>
    </div>
  );
  return (
    <section
      id={id}
      ref={sectionRef}
      aria-labelledby={headingId}
      data-chapter={org}
      className={`relative max-[899px]:scroll-mt-16 min-[900px]:min-h-[115vh] ${dock ? "stays" : ""}`}
    >
      {wordsFirst ? null : figure}
      <div className="max-[899px]:relative">
        {/* On phones the figure sits above or below the text, so a rail carries the line past the words. */}
        <Rail className="min-[900px]:hidden" />
      <div className="col-text pt-9 pb-[5vh] min-[900px]:pt-[15vh] min-[900px]:pb-[9vh]">
        <header className="rise">
          <p className="org">{org}</p>
          <p className="mt-1 text-[1.0625rem] text-ink-2">
            {role}, <span className="whitespace-nowrap">{dates}</span>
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
              {working && i === body.length - 1 ? <Claim id={working} text={p} /> : p}
            </p>
          ))}
        </div>
        {working ? <WorkingCard id={working} /> : null}
        {children}
      </div>
      </div>
      {wordsFirst ? figure : null}
    </section>
  );
}

export function Stack({ items }: { items: readonly string[] }) {
  return (
    <p className="readout mt-10 text-ink-2">{items.join(", ")}</p>
  );
}
