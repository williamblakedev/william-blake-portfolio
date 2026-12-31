import Image from "next/image";
import { site } from "@/content/site";
import { Rail } from "./Rail";

export function Clinx() {
  const { clinx } = site.conduction;
  const project = site.projects.find((p) => p.name === "Clinx")!;
  return (
    <section id="clinx" aria-labelledby="clinx-title" className="relative py-[12vh] max-[899px]:scroll-mt-16">
      <Rail />
      <div className="col-text">
        <p className="label rise text-signal">{clinx.label}</p>
        <h2 id="clinx-title" data-lit="text" className="display rise mt-6 text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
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
      {/* Opaque, so the line runs in behind the screenshot and out below it. */}
      <figure className="col-wide relative mt-14">
        <a href="/clinx#/reports/scan" data-lit="panel" className="rise block border border-rule-strong bg-bg transition-colors hover:border-signal">
          <Image
            src={clinx.image}
            alt={clinx.imageAlt}
            width={1800}
            height={790}
            sizes="(min-width: 900px) 80vw, 200vw"
            className="h-auto w-full max-[899px]:aspect-[11/10] max-[899px]:object-cover max-[899px]:object-[98%_50%]"
          />
        </a>
        <figcaption className="readout mt-3 w-fit bg-bg text-ink-3">{clinx.caption}</figcaption>
      </figure>
    </section>
  );
}
