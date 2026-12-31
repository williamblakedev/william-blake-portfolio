import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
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
  "font-display text-2xl font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]";
const text = "text-[1.05rem] leading-relaxed text-ink-2";

export default function AboutPage() {
  const { aboutPage: about } = site;

  return (
    <main id="main" className="page-col page-top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <p className="label text-signal">{about.eyebrow}</p>
      <h1 className="display mt-6 max-w-[18ch] text-[clamp(2.4rem,1.6rem+3.4vw,5rem)] text-ink">{about.title}</h1>
      <div className="mt-10 grid gap-10 md:grid-cols-[minmax(0,1fr)_14rem]">
        <p className="prose-body">{about.intro}</p>
        <Image
          data-line="edge"
          src={site.headshot.src}
          alt={site.headshot.alt}
          width={1200}
          height={1200}
          sizes="14rem"
          className="aspect-square w-56 object-cover"
        />
      </div>

      <div data-line="rule" className="mt-20 grid border-t border-rule min-[1200px]:grid-cols-2">
        {about.sections.map((section, i) => (
          <section
            key={section.title}
            className={`border-b border-rule py-10 min-[1200px]:pr-12 ${i % 2 === 1 ? "min-[1200px]:border-l min-[1200px]:pl-12" : ""}`}
          >
            <h2 className={heading}>{section.title}</h2>
            <p className={`mt-4 ${text}`}>{section.body}</p>
          </section>
        ))}
      </div>

      <section aria-labelledby="about-projects" className="mt-20">
        <h2 id="about-projects" className={heading}>
          {about.projects.title}
        </h2>
        <ul className="mt-8 grid gap-10 min-[1200px]:grid-cols-2">
          {about.projects.items.map((item) => (
            <li key={item.name}>
              <h3 className="font-display text-xl font-bold tracking-tight text-ink">{item.name}</h3>
              <p className={`mt-3 ${text}`}>{item.description}</p>
              <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-base">
                <a href={item.href} className="link" target="_blank" rel="noreferrer">
                  Code<span className="sr-only"> for {item.name}</span>
                </a>
                <Link href={item.more.href} className="link">
                  {item.more.label}
                  <span className="sr-only">: {item.name}</span>
                </Link>
                {"listings" in item &&
                  item.listings.map((listing) => (
                    <a key={listing.href} href={listing.href} className="link" target="_blank" rel="noreferrer">
                      {listing.label}
                      <span className="sr-only">: {item.name}</span>
                    </a>
                  ))}
              </p>
            </li>
          ))}
        </ul>
        <p className="mt-10 text-base">
          <Link href="/writing" className="link">
            All writing
          </Link>
        </p>
      </section>

      <div className="mt-20 grid gap-10 md:grid-cols-[minmax(0,1fr)_14rem]">
        <section aria-labelledby="about-profiles">
          <h2 id="about-profiles" className={heading}>
            {about.profiles.title}
          </h2>
          <p className={`mt-4 ${text}`}>{about.profiles.intro}</p>
          <ul className="mt-8 border-t border-rule">
            {profiles.map((profile) => (
              <li key={profile.href} className="border-b border-rule">
                <a
                  href={profile.href}
                  className="flex min-h-14 flex-wrap items-center justify-between gap-x-6 title-link"
                  target="_blank"
                  rel="me noreferrer"
                >
                  <span>{profile.label}</span>
                  <span className="text-ink-2">{profile.handle}</span>
                </a>
              </li>
            ))}
          </ul>
        </section>
        <Image
          data-line="edge"
          src={site.hero.photo}
          alt={site.hero.photoAlt}
          width={480}
          height={600}
          sizes="14rem"
          className="aspect-[4/5] w-56 object-cover"
        />
      </div>
    </main>
  );
}
