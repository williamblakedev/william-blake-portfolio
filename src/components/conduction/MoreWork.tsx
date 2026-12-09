import { site } from "@/content/site";
import { Rail } from "./Rail";

// Newest first; the order reads as a ledger rather than a card grid.
const ORDER = [
  "AI tooling for an industrial data platform",
  "Clinx",
  "homelab-mcp",
  "ISNCSCI Assessment Tool",
  "Trivia on Tap",
];

export function MoreWork() {
  const projects = ORDER.map((n) => site.projects.find((p) => p.name === n)).filter((p) => p !== undefined);
  return (
    <section id="more" aria-labelledby="more-title" className="relative py-[18vh]">
      <Rail />
      <div className="col-text">
        <h2 id="more-title" className="display rise text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
          {site.conduction.more.title}
        </h2>
        <ol className="mt-14 border-t border-rule">
          {projects.map((p) => (
            <li key={p.name} className="rise border-b border-rule py-9">
              <article className="grid grid-cols-[4.5rem_1fr] gap-x-4">
                <p className="readout pt-2 text-ink-3">{p.year}</p>
                <div>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                    <h3 className="font-display text-[1.6rem] font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]">
                      {"href" in p && p.href ? (
                        <a href={p.href} target="_blank" rel="noreferrer" className="group inline-flex items-baseline gap-2 hover:text-signal-hot">
                          {p.name}
                          <span aria-hidden="true" className="text-base text-ink-3 transition-transform group-hover:translate-x-1 group-hover:text-signal">
                            ↗
                          </span>
                        </a>
                      ) : (
                        p.name
                      )}
                    </h3>
                    <p className="label text-signal">{p.status}</p>
                  </div>
                  <p className="mt-4 text-[1.05rem] leading-relaxed text-ink-2">{p.description}</p>
                  {p.highlights.length > 0 ? (
                    <ul className="mt-4 space-y-2 text-[1rem] leading-relaxed text-ink-2">
                      {p.highlights.map((h) => (
                        <li key={h} className="relative pl-5">
                          <span aria-hidden="true" className="absolute top-[0.7em] left-0 h-px w-2.5 bg-signal" />
                          {h}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                  <p className="mt-4 text-[0.95rem] leading-relaxed text-ink">{p.role}</p>
                  <p className="readout mt-4 leading-loose text-ink-3">{p.stack.join("  /  ")}</p>
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
