import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Proof } from "@/components/Proof";
import { personId, profiles, site } from "@/content/site";

const path = "/about";
const title = `About ${site.name} (${site.handle}) — ${site.title} · Auckland`;
const description =
  "William Blake (williamblakedev) is a software engineer in Auckland, New Zealand, building LLM agents, apps and data pipelines. Projects, writing and official profiles.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, type: "profile", url: path, locale: "en_NZ", images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "ProfilePage",
  name: title,
  description,
  url: `${site.url}${path}`,
  inLanguage: "en-NZ",
  isPartOf: { "@id": `${site.url}/#website` },
  mainEntity: { "@type": "Person", "@id": personId, name: site.name },
};

const heading =
  "font-display text-[clamp(1.75rem,1.4rem+1.4vw,2.6rem)] leading-tight font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]";
const text = "text-[1.125rem] leading-relaxed text-ink-2";

export default function AboutPage() {
  const { aboutPage: about } = site;

  return (
    <main id="main" className="col-wide page-top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="over-grid">
        <div className="self-center">
          <p className="label text-signal">{about.eyebrow}</p>
          <h1 className="display mt-6 text-[clamp(2.6rem,1.4rem+4.1vw,5.6rem)] text-ink">{about.title}</h1>
          <p className="prose-body mt-10">{about.intro}</p>
        </div>
        {/* The line goes in behind the top of the photo and comes out underneath. */}
        <Image
          src={site.hero.photo}
          alt={site.hero.photoAlt}
          width={768}
          height={1024}
          sizes="(min-width: 900px) 36vw, 90vw"
          preload
          className="over-line photo aspect-[3/4] w-full object-cover"
        />
      </div>

      <section aria-labelledby="about-path" className="mt-32">
        <h2 id="about-path" className={heading}>
          {about.path.title}
        </h2>
        <ol className="mt-12">
          {site.experience.map((job) => (
            <li key={job.org} data-line="rule" className="far-row">
              <div>
                <p className="readout text-ink-3">{job.dates}</p>
                <h3 className="mt-4 font-display text-[clamp(1.7rem,1.3rem+1.6vw,2.75rem)] leading-[1.05] font-bold tracking-tight text-ink [font-variation-settings:'wdth'_115]">
                  {job.org.split(" · ")[0]}
                </h3>
                <p className="mt-3 text-[1.125rem] text-ink">{job.role}</p>
                <p className={`mt-4 max-w-[40rem] ${text}`}>{job.summary}</p>
              </div>
              <Proof {...job.proof} />
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="about-projects" className="mt-28">
        <h2 id="about-projects" className={heading}>
          {about.projects.title}
        </h2>
        <ul className="mt-12">
          {about.projects.items.map((item) => (
            <li key={item.name} data-line="rule" className="far-row">
              <div>
                <h3 className="font-display text-[clamp(1.7rem,1.3rem+1.6vw,2.75rem)] leading-[1.05] font-bold tracking-tight text-ink [font-variation-settings:'wdth'_115]">{item.name}</h3>
                <p className={`mt-4 max-w-[40rem] ${text}`}>{item.description}</p>
              </div>
              <p className="past-line flex flex-wrap items-start gap-x-6 text-[1.0625rem]">
                <Link href={item.more.href} className="link inline-flex min-h-11 items-center">
                  {item.more.label}
                  <span className="sr-only">: {item.name}</span>
                </Link>
                <a href={item.href} className="link inline-flex min-h-11 items-center" target="_blank" rel="noreferrer">
                  Code<span className="sr-only"> for {item.name}</span>
                </a>
                {"listings" in item &&
                  item.listings.map((listing) => (
                    <a key={listing.href} href={listing.href} className="link inline-flex min-h-11 items-center" target="_blank" rel="noreferrer">
                      {listing.label}
                      <span className="sr-only">: {item.name}</span>
                    </a>
                  ))}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[1.0625rem]">
          <Link href="/writing" className="link">
            All writing
          </Link>
        </p>
      </section>

      <section aria-labelledby="about-outside" className="near-text mt-28">
        <h2 id="about-outside" className={heading}>
          {about.outside.title}
        </h2>
        <p className="mt-8 font-display text-[clamp(1.5rem,1.1rem+1.7vw,2.6rem)] leading-[1.22] font-semibold tracking-tight text-ink [font-variation-settings:'wdth'_108]">
          {about.outside.body}
        </p>
      </section>

      <section aria-labelledby="about-profiles" className="far-row mt-28 !border-t-0">
        <div>
          <h2 id="about-profiles" className={heading}>
            {about.profiles.title}
          </h2>
          <p className={`mt-4 ${text}`}>{about.profiles.intro}</p>
          <ul className="mt-8 border-t border-rule">
            {profiles.map((profile) => (
              <li key={profile.href} className="border-b border-rule">
                <a
                  href={profile.href}
                  className="title-link flex min-h-16 flex-wrap items-center justify-between gap-x-6 text-[1.125rem]"
                  target="_blank"
                  rel="me noreferrer"
                >
                  <span>{profile.label}</span>
                  <span className="text-ink-2">{profile.handle}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
        <div className="past-line">
          <Image
            src={site.headshot.src}
            alt={site.headshot.alt}
            width={1200}
            height={1200}
            sizes="(min-width: 900px) 24vw, 60vw"
            className="photo aspect-square w-full max-w-[22rem] object-cover"
          />
        </div>
      </section>
    </main>
  );
}
