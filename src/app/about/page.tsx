import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { FindMe } from "@/components/FindMe";
import { Path } from "@/components/Path";
import { Questions } from "@/components/Questions";
import { Quiz } from "@/components/Quiz";
import { personId, site } from "@/content/site";

const path = "/about";
const title = `About ${site.name} — Software Engineer in Auckland`;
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
          <h1 className="display text-[clamp(2.6rem,1.4rem+4.1vw,5.6rem)] text-ink">{about.title}</h1>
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

      <Path />

      <section aria-labelledby="about-projects" className="mt-28">
        <h2 id="about-projects" className={heading}>
          {about.projects.title}
        </h2>
        <ul className="mt-12">
          {about.projects.items.map((item) => (
            <li key={item.name} data-line="rule" className="far-row">
              <div>
                <h3 className="display text-[clamp(2.4rem,1rem+5.4vw,6.4rem)] text-ink">{item.name}</h3>
              </div>
              <div className="past-line">
                <p className={text}>{item.description}</p>
                <p className="mt-4 flex flex-wrap items-start gap-x-6 text-[1.0625rem]">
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
              </div>
            </li>
          ))}
        </ul>
        <p className="mt-6 text-[1.0625rem]">
          <Link href="/writing" className="link">
            All writing
          </Link>
        </p>
      </section>

      <section aria-labelledby="about-answers" className="near-text mt-28">
        <h2 id="about-answers" className={heading}>
          {site.conduction.answers.title}
        </h2>
        <div className="mt-12">
          <Questions name="answers" level={3} items={site.conduction.answers.items} />
        </div>
      </section>

      <section id="quiz" aria-labelledby="about-quiz" className="near-text mt-28 scroll-mt-28">
        <h2 id="about-quiz" className={heading}>
          {about.quiz.title}
        </h2>
        <p className={`mt-5 max-w-[38rem] ${text}`}>{about.quiz.intro}</p>
        <Quiz />
      </section>

      <section aria-labelledby="about-profiles" className="far-row mt-28 !border-t-0">
        <div>
          <h2 id="about-profiles" className={heading}>
            {about.profiles.title}
          </h2>
          <FindMe className="process find-me" />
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
