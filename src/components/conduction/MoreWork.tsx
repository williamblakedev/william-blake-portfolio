import { site } from "@/content/site";
import { Rail } from "./Rail";

// Newest first. The three chapters above cover the other projects, so they aren't repeated here.
const ORDER = ["isncsci-mcp", "Clinx", "Trivia on Tap"];

export function MoreWork() {
  const projects = ORDER.map((n) => site.projects.find((p) => p.name === n)).filter((p) => p !== undefined);
  return (
    <section id="more" aria-labelledby="more-title" className="relative py-[12vh]">
      <Rail />
      <div className="col-wide">
        <h2 id="more-title" className="display rise sweep text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
          {site.conduction.more.title}
        </h2>
        <ol className="mt-12">
          {projects.map((p) => (
            <li key={p.name} className="rise">
              <article className="ledger">
                <div>
                  <p className="readout text-ink-3">{p.year}</p>
                  <h3 className="mt-2 font-display text-[1.6rem] leading-tight font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]">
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
                </div>
                <p className="text-[1.05rem] leading-relaxed text-ink-2">{p.description}</p>
                <div className="ledger-meta">
                  <p className="label text-signal">{p.status}</p>
                  <p className="mt-3 text-[0.95rem] leading-relaxed text-ink">{p.role}</p>
                  <p className="readout mt-3 leading-relaxed text-ink-3">{p.stack.join(" / ")}</p>
                  {"demo" in p && (
                    <a href={p.demo} className="mt-2 inline-flex min-h-11 items-center text-[0.95rem] text-ink underline decoration-signal/60 underline-offset-4 hover:text-signal-hot">
                      Try it in your browser
                    </a>
                  )}
                </div>
              </article>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
