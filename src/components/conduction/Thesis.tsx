import { site } from "@/content/site";
import { Rail } from "./Rail";

export function Thesis() {
  const { thesis } = site.conduction;
  return (
    <section aria-label="What I do" className="relative py-[9vh] min-[900px]:py-[14vh]">
      <Rail />
      <div className="col-text">
        <ol className="space-y-10">
          {thesis.lines.map((line, i) => (
            <li key={line} className="rise flex gap-5" style={{ "--d": `${i * 90}ms` } as React.CSSProperties}>
              <span className="readout mt-3 shrink-0 text-signal" aria-hidden="true">
                0{i + 1}
              </span>
              <p className="font-serif text-[clamp(1.5rem,1.2rem+1.3vw,2.6rem)] leading-[1.18] text-ink">{line}</p>
            </li>
          ))}
        </ol>
        <p className="rise label mt-16 max-w-[40ch] leading-relaxed text-ink-2" style={{ "--d": "300ms" } as React.CSSProperties}>
          {thesis.coda}
        </p>
      </div>
    </section>
  );
}
