import { site } from "@/content/site";
import { Rail } from "./Rail";

/** The hero's tangle comes straight here: four results, each the way in to the work it came from (script.ts). */
export function Thesis() {
  const { thesis } = site.conduction;
  return (
    <section aria-label="What I do" className="relative pt-[9vh] pb-[7vh] min-[900px]:pt-[7vh] min-[900px]:pb-[3vh]">
      <Rail />
      <div className="col-wide relative">
        <p className="near-text display rise text-[clamp(2.5rem,1rem+5.6vw,7.4rem)] text-ink" data-light="text" data-quiet>
          {thesis.line}
        </p>
        <nav aria-label={thesis.label} className="results" data-results>
          {thesis.results.map((r) => (
            <a key={r.href} href={r.href} className="result">
              <span className="result-from">{r.from}</span>
              <span className="result-text" data-raw={r.raw}>
                {r.text}
              </span>
            </a>
          ))}
        </nav>
      </div>
    </section>
  );
}
