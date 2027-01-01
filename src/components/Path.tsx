import Image from "next/image";
import Link from "next/link";
import { site } from "@/content/site";

function When({ role, dates }: { role: string; dates: string }) {
  return (
    <p className="mt-4 text-[1.125rem] text-ink-2">
      {role}, <span className="whitespace-nowrap">{dates}</span>
    </p>
  );
}

const name = "display text-balance text-ink";
const body = "text-[1.125rem] leading-relaxed text-ink-2";

/** How I got here, newest first. Each place gets the shape its story needs. */
export function Path() {
  const { now, health, energy, study } = site.aboutPage.path;
  const dates = (org: string) => site.experience.find((e) => e.org.startsWith(org))!.dates;
  return (
    <section aria-label="Work and study" className="mt-32">
      {/* Now: the longest story, set largest. */}
      <article data-line="rule" className="near-text border-t border-rule pt-14 pb-24">
        <h2 className={`${name} text-[clamp(2.7rem,1.2rem+5vw,6.2rem)]`}>{now.org}</h2>
        <When role={now.role} dates={dates(now.org)} />
        <p className="mt-10 max-w-[44rem] text-[clamp(1.25rem,1.1rem+0.6vw,1.6rem)] leading-snug text-ink">{now.body[0]}</p>
        <p className={`mt-6 max-w-[40rem] ${body}`}>{now.body[1]}</p>
      </article>

      {/* The team, as wide as the page. The line goes in behind them. */}
      <article className="pb-24">
        <Image src={health.photo.src} alt={health.photo.alt} width={2048} height={1152} sizes="(min-width: 900px) 92vw, 90vw" className="over-line photo path-photo" />
        <div className="far-row is-plain">
          <div>
            <h2 className={`${name} text-[clamp(2.1rem,1.3rem+2.5vw,3.9rem)]`}>{health.org}</h2>
            <When role={health.role} dates={dates(health.org)} />
          </div>
          <div className="past-line">
            <p className={body}>{health.body}</p>
            <Link href="/work/health-nz" className="link mt-3 inline-flex min-h-11 items-center text-[1.0625rem]">
              How we built it
            </Link>
          </div>
        </div>
      </article>

      {/* One number says most of it. */}
      <article data-line="rule" className="far-row">
        {/* Its heading comes first for screen readers, though the number is on the left (above it on phones). */}
        <div className="past-line order-2 self-end">
          <h2 className="org !text-[1.5rem]">{energy.org}</h2>
          <When role={energy.role} dates={dates(energy.org)} />
          <p className={`mt-5 ${body}`}>{energy.body}</p>
          <Link href="/work/top-energy" className="link mt-3 inline-flex min-h-11 items-center text-[1.0625rem]">
            How it was trained
          </Link>
        </div>
        <div className="order-1">
          <p className="display path-figure">{energy.figure}</p>
          <p className="mt-4 text-[1.25rem] leading-snug text-ink">{energy.label}</p>
        </div>
      </article>

      <article data-line="rule" className="far-row">
        <div>
          <h2 className={`${name} text-[clamp(1.8rem,1.2rem+2vw,3rem)]`}>{study.org}</h2>
          <When role={study.role} dates={dates(study.org)} />
          <p className={`mt-5 max-w-[36rem] ${body}`}>{study.body}</p>
        </div>
        <div className="past-line">
          <Image src={study.photo.src} alt={study.photo.alt} width={1920} height={960} sizes="(min-width: 900px) 50vw, 180vw" className="photo aspect-[4/5] w-full max-w-[22rem] object-cover" />
        </div>
      </article>
    </section>
  );
}
