import Image from "next/image";
import Link from "next/link";
import { site } from "@/content/site";
import { StartProject } from "@/components/StartProject";

type OfferProps = { title: string; body: string; proof: string; links: readonly { label: string; href: string }[]; children: React.ReactNode };

/** One job: a piece of the work itself on the near side of the line, and what I do about it on the far side. */
function Offer({ title, body, proof, links, children }: OfferProps) {
  return (
    <li data-line="rule" className="far-row">
      <div>
        <h2 className="display text-[clamp(2.1rem,1.3rem+2.5vw,3.9rem)] text-balance text-ink">{title}</h2>
        <div className="example">{children}</div>
      </div>
      <div className="past-line">
        <p className="text-[1.125rem] leading-relaxed text-ink">{body}</p>
        <p className="mt-5 text-[1.0625rem] leading-relaxed text-ink-2">{proof}</p>
        {links.length ? (
          <p className="mt-3 flex flex-wrap gap-x-6 text-base">
            {links.map((link) => (
              <Link key={link.href} href={link.href} className="link inline-flex min-h-11 items-center">
                {link.label}
              </Link>
            ))}
          </p>
        ) : null}
      </div>
    </li>
  );
}

export function Services() {
  const { services } = site;
  const { ask, write, sort, read, run } = services.offers;

  return (
    <section id="services" aria-labelledby="services-title">
      <div className="near-text">
        <h1 id="services-title" className="display text-[clamp(2.3rem,0.9rem+4.2vw,5.6rem)] text-ink">
          {services.title.map((line) => (
            <span key={line} className="block text-balance">
              {line}{" "}
            </span>
          ))}
        </h1>
        <p className="mt-9 max-w-[42rem] text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-snug text-ink">{services.intro}</p>
        <p className="readout mt-6 text-ink-2">{services.note}</p>
      </div>

      <ol className="mt-24">
        <Offer {...ask}>
          <p className="ex-ask">{ask.example.ask}</p>
          <p className="ex-big ex-then">{ask.example.answer}</p>
          <p className="ex-note ex-then">{ask.example.then}</p>
        </Offer>

        <Offer {...write}>
          <p className="ex-old">
            <span className="sr-only">Before: </span>
            <s>{write.example.before}</s>
          </p>
          <p className="ex-big ex-then">
            <span className="sr-only">After: </span>
            {write.example.after}
          </p>
        </Offer>

        <Offer {...sort}>
          <ul className="ex-many">
            {sort.example.before.map((name) => (
              <li key={name}>{name}</li>
            ))}
          </ul>
          <p className="ex-one ex-then display">{sort.example.after}</p>
          <p className="ex-note ex-then">{sort.example.then}</p>
        </Offer>

        <Offer {...read}>
          <div className="ex-scan paper">
            <div>
              <Image src="/work/report.webp" alt={read.example.alt} width={1060} height={830} unoptimized />
              <span className="ex-mark" aria-hidden="true" />
            </div>
          </div>
          <div className="ex-verdict ex-then">
            <p className="label text-ink-2">{read.example.label}</p>
            <p className="display">{read.example.misread}</p>
            <p className="ex-note">{read.example.then}</p>
          </div>
        </Offer>

        <Offer {...run}>
          <ol className="ex-night">
            {run.example.rows.map((row) => (
              <li key={row.at} className={"stuck" in row ? "is-stuck" : undefined}>
                <span>{row.at}</span>
                <span>{row.did}</span>
              </li>
            ))}
          </ol>
        </Offer>
      </ol>

      <StartProject steps />
    </section>
  );
}
