import Link from "next/link";
import { site } from "@/content/site";
import { Film } from "./Film";
import { Rail } from "./Rail";

/** The exam sheet from the nerve chapter, being used. */
export function Tool() {
  const { tool } = site.conduction.nerve;
  return (
    <section aria-label={tool.title} className="relative pt-[3vh] pb-[6vh]">
      <Rail />
      <div className="col-wide over-line rise">
        <div className="max-[899px]:hidden">
          <Film name="isncsci" title="the exam sheet" label={tool.film} />
        </div>
        {/* Its own phone layout, so it can be read on one. */}
        <div className="min-[900px]:hidden">
          <Film name="isncsci-phone" title="the exam sheet" label={tool.film} w={780} h={1328} />
        </div>
        <div className="film-notes">
          <p className="max-w-[34rem] text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-snug text-ink">{tool.body}</p>
          <p className="flex flex-wrap items-center gap-x-8 gap-y-2">
            <Link href="/isncsci" className="go">
              {tool.cta}
            </Link>
            <a href={site.conduction.nerve.href} className="way is-side" target="_blank" rel="noreferrer">
              Source on GitHub
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}
