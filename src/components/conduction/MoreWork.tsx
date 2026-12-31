import { site } from "@/content/site";
import { Ask } from "./Ask";
import { Quiz } from "./Quiz";
import { Rail } from "./Rail";

// Newest first. The sections above cover the other projects, so they aren't repeated here.
const ORDER = ["isncsci-mcp", "Trivia on Tap"];

export function MoreWork() {
  const projects = ORDER.map((n) => site.projects.find((p) => p.name === n)).filter((p) => p !== undefined);
  return (
    <section id="more" aria-labelledby="more-title" className="relative pt-[8vh]">
      <Rail />
      <div className="col-wide">
        <h2 id="more-title" data-light="text" className="display rise text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
          {site.conduction.more.title}
        </h2>
        <ol className="mt-12">
          {projects.map((p) => (
            <li key={p.name} className="rise">
              <article data-light="rule" data-branch="rule" className="far-row">
                <div>
                  <h3 className="display text-[clamp(2.2rem,1.1rem+4vw,5.6rem)] text-ink">
                    <a href={p.href} target="_blank" rel="noreferrer" className="group title-link">
                      {p.name}
                      <span aria-hidden="true" className="ml-3 inline-block text-[0.45em] tracking-normal text-ink-3 transition-[translate,color] group-hover:translate-x-2 group-hover:text-signal">
                        ↗
                      </span>
                    </a>
                  </h3>
                  <p className="mt-4 max-w-[40rem] text-[1.125rem] leading-relaxed text-ink-2">{p.description}</p>
                  {p.name === "isncsci-mcp" ? <Ask /> : <Quiz />}
                </div>
                <div className="past-line">
                  <p className="label text-signal">
                    {p.status} · {p.year}
                  </p>
                  <p className="mt-3 text-[1.0625rem] leading-relaxed text-ink">{p.role}</p>
                  <p className="readout mt-3 leading-relaxed text-ink-3">{p.stack.join(" / ")}</p>
                  {"demo" in p && (
                    <a href={p.demo} className="link mt-2 inline-flex min-h-11 items-center text-base">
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
