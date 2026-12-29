import Link from "next/link";
import { site } from "@/content/site";
import { StartProject } from "@/components/StartProject";

export function Services() {
  const { services } = site;

  return (
    <section id="services" aria-labelledby="services-title" className="pt-[18vh] pb-[14vh]">
      <div className="col-wide">
        <p className="label text-signal">{services.eyebrow}</p>
        <h1 id="services-title" className="display mt-6 max-w-[18ch] text-[clamp(2.4rem,1.6rem+3.4vw,5rem)] text-ink">
          {services.title}
        </h1>
        <p className="prose-body mt-8 max-w-[40rem]">{services.intro}</p>

        <ol className="mt-20 grid border-t border-rule md:grid-cols-2">
          {services.offers.map((offer, i) => (
            <li
              key={offer.name}
              className={`border-b border-rule py-10 md:pr-12 md:last:odd:col-span-2 ${i % 2 === 1 ? "md:border-l md:pl-12" : ""}`}
            >
              <p className="readout text-signal">0{i + 1}</p>
              <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]">
                {offer.name}
              </h2>
              <p className="mt-4 text-[1.05rem] leading-relaxed text-ink-2">{offer.description}</p>
              <p className="readout mt-5 text-ink-3">{offer.examples.join("  /  ")}</p>
              {"link" in offer && (
                <p className="mt-5 text-base">
                  <Link href={offer.link.href} className="link">
                    {offer.link.label}
                  </Link>
                </p>
              )}
            </li>
          ))}
        </ol>

        <StartProject />
      </div>
    </section>
  );
}
