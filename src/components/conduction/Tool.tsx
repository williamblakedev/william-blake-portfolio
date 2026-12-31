import { site } from "@/content/site";
import { Film } from "./Film";
import { Rail } from "./Rail";

/** The exam sheet from the nerve chapter, being used. */
export function Tool() {
  const { tool } = site.conduction.nerve;
  return (
    <section aria-label={tool.title} className="relative pt-[4vh] pb-[10vh]">
      <Rail />
      <div className="col-wide over-line rise">
        <Film name="isncsci" title="the exam sheet" label={tool.film} />
        <div className="film-notes">
          <p className="max-w-[34rem] text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-snug text-ink">{tool.body}</p>
          <p className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <a href="/isncsci" className="approval-btn is-yes inline-flex items-center">
              {tool.cta}
            </a>
            <a href={site.conduction.nerve.href} className="link inline-flex min-h-11 items-center text-base" target="_blank" rel="noreferrer">
              Source on GitHub
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
