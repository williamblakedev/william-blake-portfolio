import { site } from "@/content/site";
import { CopyEmail } from "@/components/CopyEmail";

/** The email button, and on /services how a project runs. */
export function StartProject({ steps = false }: { steps?: boolean }) {
  const { services } = site;
  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(services.cta.subject)}&body=${encodeURIComponent(services.cta.body)}`;

  return (
    <div className="near-text mt-24">
      {steps ? (
        <ol data-line="rule" className="grid border-t border-rule sm:grid-cols-2">
          {services.process.map((item, i) => (
            <li key={item.step} className={`py-8 sm:pr-8 max-sm:not-first:border-t sm:nth-[n+3]:border-t border-rule ${i % 2 ? "sm:border-l sm:pl-8" : ""}`}>
              <p className="font-display text-[1.75rem] font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]">{item.step}</p>
              <p className="mt-2 text-[1.125rem] leading-relaxed text-ink-2">{item.detail}</p>
            </li>
          ))}
        </ol>
      ) : null}
      {/* Where the line ends. */}
      <a href={mailto} data-line-end="button" className="approval-btn is-yes mt-10 inline-flex items-center">
        {services.cta.label}
      </a>
      <CopyEmail className="mt-5" withAddress />
    </div>
  );
}
