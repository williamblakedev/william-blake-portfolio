import { site } from "@/content/site";
import { Rail } from "./Rail";
import { Reading } from "./Reading";

export function Clinx() {
  const { clinx } = site.conduction;
  const project = site.projects.find((p) => p.name === "Clinx")!;
  return (
    <section id="clinx" aria-labelledby="clinx-title" className="relative py-[7vh] max-[899px]:scroll-mt-16 min-[900px]:py-[18vh]">
      <Rail kind="clinx" />
      <div className="relative">
        <div className="col-text">
          <p className="label rise text-signal">{clinx.label}</p>
          <h2 id="clinx-title" data-light="text" className="display rise mt-6 text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
            {clinx.title}
          </h2>
          <p className="rise prose-body mt-8">{project.description}</p>
          <p className="rise mt-8 flex flex-wrap items-center gap-x-8 gap-y-2">
            <a href="/clinx" className="approval-btn is-yes inline-flex items-center">
              {clinx.cta}
            </a>
            <a href={project.href} className="link text-base" target="_blank" rel="noreferrer">
              Source on GitHub
            </a>
          </p>
          <p className="rise readout mt-6 leading-relaxed text-ink-3">{project.stack.join(" / ")}</p>
        </div>
        <Reading />
      </div>
    </section>
  );
}
