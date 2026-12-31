import { site } from "@/content/site";
import { CopyEmail } from "@/components/CopyEmail";

/** How a project runs, and the email button. Shared by the services pages. */
export function StartProject() {
  const { services } = site;
  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(services.cta.subject)}&body=${encodeURIComponent(services.cta.body)}`;

  return (
    <div className="mt-20">
      <ol>
        {services.process.map((item, i) => (
          <li key={item.step} data-line="rule" className="grid grid-cols-[3rem_1fr] gap-4 border-t border-rule py-6">
            <span className="readout pt-1 text-signal">0{i + 1}</span>
            <p className="max-w-[40rem] text-[1.05rem] leading-relaxed text-ink-2">
              <span className="font-display font-semibold text-ink">{item.step}.</span> {item.detail}
            </p>
          </li>
        ))}
      </ol>
      {/* Where the line ends. */}
      <a href={mailto} data-line-end="button" className="approval-btn is-yes mt-10 inline-flex items-center">
        {services.cta.label}
      </a>
      <CopyEmail className="mt-5" withAddress />
    </div>
  );
}
