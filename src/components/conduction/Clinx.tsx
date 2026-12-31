import { site } from "@/content/site";
import { Rail } from "./Rail";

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

/** The report passing through the line: what the page says on one side, what the scan was read as on the other. */
function Reading() {
  const { columns, rows, caption, link } = site.conduction.clinx.reading;
  return (
    <figure className="reading rise">
      <table>
        <thead>
          <tr className="label text-ink-3">
            {columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.test} className={"flag" in r ? "is-flagged" : undefined} data-reach={"flag" in r ? "" : undefined}>
              <th scope="row" data-light="rule" data-branch={"flag" in r ? "rule" : undefined}>
                {r.test}
              </th>
              <td>{r.page}</td>
              <td>
                {r.read}
                {"flag" in r ? (
                  <span className="reading-note">
                    <span className="label text-signal">{r.flag}</span>
                    <span>{r.why}</span>
                  </span>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <figcaption className="readout">
        <span>{caption}</span>
        <a href="/clinx#/reports/scan" className="link">
          {link}
        </a>
      </figcaption>
    </figure>
  );
}
