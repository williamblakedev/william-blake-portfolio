import { site } from "@/content/site";
import { Film } from "./Film";
import { Paper } from "./Paper";
import { Reading } from "./Reading";

/** The report is read on the paper the line opens into. */
export function Clinx() {
  const { clinx } = site.conduction;
  const project = site.projects.find((p) => p.name === "Clinx")!;

  return (
    <Paper id="clinx" labelledBy="clinx-title" kind="clinx" className="scroll-mt-[-20vh]">
        <div className="col-wide">
          <p className="label rise text-signal">{clinx.label}</p>
          <h2 id="clinx-title" className="display rise mt-6 text-[clamp(2.2rem,9.6vw,11.5rem)] text-ink">
            {clinx.title.map((line) => (
              <span key={line} className="block">
                {line}{" "}
              </span>
            ))}
          </h2>
        </div>
        <Reading />
        <div className="col-wide over-line rise mt-[11vh]">
          <div className="max-[899px]:hidden">
            <Film name="clinx" title="Clinx" label={clinx.film} />
          </div>
          {/* Its own phone layout, so it can be read on one. */}
          <div className="min-[900px]:hidden">
            <Film name="clinx-phone" title="Clinx" label={clinx.film} w={780} h={1328} />
          </div>
          <div className="film-notes">
            <p className="max-w-[34rem] text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-snug text-ink">{clinx.body}</p>
            <div>
              <p className="flex flex-wrap items-center gap-x-8 gap-y-2">
                <a href="/clinx" className="approval-btn is-yes inline-flex items-center">
                  {clinx.cta}
                </a>
                <a href={project.href} className="link inline-flex min-h-11 items-center text-base" target="_blank" rel="noreferrer">
                  Source on GitHub
                </a>
              </p>
              <p className="readout mt-4 leading-relaxed text-ink-3">{project.stack.join(" / ")}</p>
            </div>
          </div>
        </div>
    </Paper>
  );
}
