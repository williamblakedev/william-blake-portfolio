import { site } from "@/content/site";
import { CopyEmail } from "@/components/CopyEmail";

/** The email button, and on /services how a project runs. */
export function StartProject({ steps = false }: { steps?: boolean }) {
  const { services } = site;
  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(services.cta.subject)}&body=${encodeURIComponent(services.cta.body)}`;

  return (
    <div className="near-text mt-24">
      {steps ? (
        <section aria-labelledby="process-title">
          <h2 id="process-title" className="label text-ink-2">
            {services.process.title}
          </h2>
          <ol className="process">
            {services.process.steps.map((step) => (
              <li key={step}>{step} </li>
            ))}
          </ol>
        </section>
      ) : null}
      {/* Where the line ends. */}
      <a href={mailto} data-line-end="link" className="go mt-10">
        {services.cta.label}
      </a>
      <CopyEmail className="mt-5" withAddress />
    </div>
  );
}
