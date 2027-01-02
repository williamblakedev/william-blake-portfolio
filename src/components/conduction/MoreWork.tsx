import Link from "next/link";
import { Claim, WorkingCard } from "@/components/Working";
import { site } from "@/content/site";
import { Caught } from "./Caught";
import { Gap } from "./Gap";
import { Quiz } from "./Quiz";
import { Rail } from "./Rail";

// Newest first. The sections above cover the other projects, so they aren't repeated here.
const ORDER = ["Misread detector", "isncsci-mcp", "Trivia on Tap"];

/** The claims here that show their working. */
const WORKING: Record<string, string> = { "Misread detector": "misread-model", "isncsci-mcp": "isncsci-errors" };

/** And the ones the line acts out. */
const SHOWN: Record<string, React.ReactNode> = { "Misread detector": <Caught />, "isncsci-mcp": <Gap />, "Trivia on Tap": <Quiz /> };

export function MoreWork() {
  const projects = ORDER.map((n) => site.projects.find((p) => p.name === n)).filter((p) => p !== undefined);
  return (
    <section id="more" aria-labelledby="more-title" className="relative pt-[6vh]">
      <Rail />
      {/* An older address for this section. */}
      <span id="projects" className="absolute top-0" />
      <div className="col-wide">
        <h2 id="more-title" data-light="text" className="display rise text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
          {site.conduction.more.title}
        </h2>
        <ol className="mt-8">
          {projects.map((p) => (
            <li key={p.name} className="rise">
              <article data-light="rule" data-branch="rule" className="far-row is-short">
                <div className="relative">
                  <h3 className="display text-[clamp(1.8rem,1.1rem+2.2vw,3.4rem)] text-ink">
                    <a href={p.href} target="_blank" rel="noreferrer" className="title-link">
                      {p.name}
                    </a>
                  </h3>
                  <p className="mt-3 max-w-[40rem] text-[1.125rem] leading-relaxed text-ink-2">
                    {WORKING[p.name] ? <Claim id={WORKING[p.name]} text={p.description} /> : p.description}
                  </p>
                  {WORKING[p.name] ? <WorkingCard id={WORKING[p.name]} /> : null}
                  {SHOWN[p.name]}
                </div>
                <div className="past-line">
                  <p className="label text-ink">
                    {p.status}, {p.year}
                  </p>
                  <p className="readout mt-2 leading-relaxed text-ink-3">{p.stack.join(", ")}</p>
                  {"demo" in p && (
                    <Link href={p.demo} className="way mt-1 mr-7">
                      Score an exam
                    </Link>
                  )}
                  {"post" in p && (
                    <Link href={p.post} className="link mt-1 inline-flex min-h-11 items-center text-base">
                      How it works
                    </Link>
                  )}
                  {"npm" in p && (
                    <a href={p.npm} className="way is-side mt-1" target="_blank" rel="noreferrer">
                      npm
                    </a>
                  )}
                  {"play" in p && (
                    <Link href={p.play} className="way mt-1">
                      Play a quick round
                    </Link>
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
