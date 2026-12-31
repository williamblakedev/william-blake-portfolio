import Link from "next/link";
import { site } from "@/content/site";
import { Proof } from "@/components/Proof";
import { StartProject } from "@/components/StartProject";

export function Services() {
  const { services } = site;

  return (
    <section id="services" aria-labelledby="services-title">
        <div className="near-text">
        <p className="label text-signal">{services.eyebrow}</p>
        <h1 id="services-title" className="display mt-6 max-w-[18ch] text-[clamp(2.4rem,1.4rem+3.4vw,5rem)] text-ink">
          {services.title}
        </h1>
        <p className="prose-body mt-8 max-w-[44rem]">{services.intro}</p>
        </div>

        <ol className="mt-24">
          {services.offers.map((offer) => {
            const [verb, rest] = offer.name.split(": ");
            return (
              <li key={offer.name} data-line="rule" className="far-row">
                <div>
                  <h2>
                    <span className="display block text-[clamp(2.6rem,1.4rem+4vw,5rem)] text-ink">{verb}</span>
                    <span className="sr-only">: </span>
                    <span className="mt-4 block font-display text-[1.375rem] font-semibold tracking-tight text-ink first-letter:uppercase [font-variation-settings:'wdth'_108]">{rest}</span>
                  </h2>
                  <p className="mt-4 max-w-[40rem] text-[1.125rem] leading-relaxed text-ink-2">{offer.description}</p>
                  <p className="readout mt-5 text-ink-3">{offer.examples.join("  /  ")}</p>
                  {"link" in offer && (
                    <p className="mt-5 text-[1.0625rem]">
                      <Link href={offer.link.href} className="link">
                        {offer.link.label}
                      </Link>
                    </p>
                  )}
                </div>
                <Proof {...offer.proof} />
              </li>
            );
          })}
        </ol>

        <StartProject steps />
    </section>
  );
}
