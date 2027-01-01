import Image from "next/image";
import Link from "next/link";
import { big, CaseHead, meta, text } from "@/components/work/CaseHead";
import { Sheet } from "@/components/work/Sheet";
import { healthNz as c } from "@/content/work";
import { site } from "@/content/site";

const description =
  "How a team of five AUT students, led by William Blake, built Health New Zealand an app for its paper spinal cord exams: what was slow, how it works and what was hard.";

export const metadata = meta(c, `Health New Zealand spinal cord exam app — ${site.name}`, description);

export default function HealthNzPage() {
  return (
    <main id="main" className="col-wide page-top">
      <CaseHead study={c} description={description}>
        <Sheet />
      </CaseHead>

      <section aria-labelledby="before" className="near-text mt-32">
        <h2 id="before" className={big}>
          {c.before.title}
        </h2>
        {c.before.body.map((p) => (
          <p key={p} className={`mt-6 max-w-[40rem] ${text}`}>
            {p}
          </p>
        ))}
      </section>

      <section aria-labelledby="asked" className="near-text mt-28">
        <h2 id="asked" className={big}>
          {c.asked.title}
        </h2>
        <p className="process !mt-7">{c.asked.lead}</p>
      </section>

      <section aria-labelledby="choices" className="mt-28">
        <h2 id="choices" className={big}>
          {c.choices.title}
        </h2>
        <ul className="mt-12">
          {c.choices.items.map((item) => (
            <li key={item.title} data-line="rule" className="far-row">
              <h3 className="display text-[clamp(1.8rem,1.1rem+2.2vw,3.2rem)] text-ink">{item.title}</h3>
              <p className={`past-line ${text}`}>{item.body}</p>
            </li>
          ))}
        </ul>
      </section>

      <figure className="mt-24">
        <Image src="/images/health-nz.jpg" alt={site.conduction.nerve.photoAlt} width={2048} height={1152} sizes="(min-width: 900px) 92vw, 90vw" className="over-line photo path-photo" />
        <figcaption className="readout mt-3 text-ink-3">{c.photoCaption}</figcaption>
      </figure>

      <section aria-labelledby="part" className="near-text mt-24">
        <h2 id="part" className={big}>
          {c.part.title}
        </h2>
        {c.part.body.map((p) => (
          <p key={p} className={`mt-6 max-w-[40rem] ${text}`}>
            {p}
          </p>
        ))}
      </section>

      <section aria-labelledby="hard" className="near-text mt-28">
        <h2 id="hard" className={big}>
          {c.hard.title}
        </h2>
        <p className="process !mt-7">{c.hard.lead}</p>
        <p className={`mt-6 max-w-[40rem] ${text}`}>{c.hard.body}</p>
      </section>

      <div className="near-text mt-28">
        <p className={`max-w-[36rem] ${text}`}>{c.next.body}</p>
        {/* Not a page in this app: a file with its own code. */}
        <a href={c.next.href} data-line-end="link" className="go mt-6">
          {c.next.label}
        </a>
        <p className="mt-8 text-[1.0625rem]">
          <Link href="/work/top-energy" className="link inline-flex min-h-11 items-center">
            Next: Top Energy’s power poles
          </Link>
        </p>
      </div>
    </main>
  );
}
