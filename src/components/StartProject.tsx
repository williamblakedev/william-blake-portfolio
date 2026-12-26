import { site } from "@/content/site";
import { CopyEmail } from "@/components/CopyEmail";

/** How a project runs, and the email button. Shared by the services pages. */
export function StartProject() {
  const { services } = site;
  const mailto = `mailto:${site.email}?subject=${encodeURIComponent(services.cta.subject)}&body=${encodeURIComponent(services.cta.body)}`;

  return (
    <div className="mt-20 grid gap-10 md:grid-cols-[1fr_1fr]">
      <ol className="space-y-6">
        {services.process.map((item, i) => (
          <li key={item.step} className="grid grid-cols-[3rem_1fr] gap-4">
            <span className="readout pt-1 text-signal">0{i + 1}</span>
            <p className="text-[1.05rem] leading-relaxed text-ink-2">
              <span className="font-display font-semibold text-ink">{item.step}.</span> {item.detail}
            </p>
          </li>
        ))}
      </ol>
      <div>
        <a
          href={mailto}
          className="label inline-flex h-12 items-center rounded-full bg-signal px-7 text-bg transition-colors hover:bg-signal-hot"
        >
          {services.cta.label}
        </a>
        <CopyEmail className="mt-5" withAddress />
      </div>
    </div>
  );
}
