import type { Metadata } from "next";
import Link from "next/link";
import { personId, site } from "@/content/site";
import { breadcrumbs } from "@/lib/breadcrumbs";

const path = "/cv";
const title = `${site.name} CV — Software Engineer, Auckland`;
const description =
  "CV of William Blake, a software engineer in Auckland working on applied AI: experience at Dimension Software, Health New Zealand and Top Energy, projects and skills.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, type: "profile", url: path, locale: "en_NZ", images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "ProfilePage",
      name: title,
      description,
      url: `${site.url}${path}`,
      inLanguage: "en-NZ",
      dateModified: site.updated.cv,
      isPartOf: { "@id": `${site.url}/#website` },
      mainEntity: { "@type": "Person", "@id": personId, name: site.name },
    },
    breadcrumbs(["CV", path]),
  ],
};

const big = "display text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink";
const name = "display text-[clamp(1.6rem,1.1rem+1.6vw,2.6rem)] text-ink";
const text = "text-[1.125rem] leading-relaxed text-ink-2";

// Strongest first. The home page has its own order.
const ORDER = ["Clinx", "Misread detector", "homelab-mcp", "isncsci-mcp", "Trivia on Tap"];
const projects = [...site.projects].sort((a, b) => ORDER.indexOf(a.name) - ORDER.indexOf(b.name));

type Job = (typeof site.experience)[number];

function Row({ job }: { job: Job }) {
  const more = Object.entries(site.cvPage.more).find(([org]) => job.org.startsWith(org))?.[1];
  return (
    <li data-line="rule" className="far-row">
      <div>
        <h3 className={name}>{job.org.split(" · ")[0]}</h3>
        <p className="mt-4 text-[1.125rem] text-ink">{job.role}</p>
        <p className="readout mt-2 text-ink-3">{job.dates}</p>
        {more ? (
          <Link href={more} className="link mt-3 inline-flex min-h-11 items-center text-[1.0625rem]">
            Read the case study<span className="sr-only">: {job.org.split(" · ")[0]}</span>
          </Link>
        ) : null}
      </div>
      <ul className={`past-line space-y-3 ${text}`}>
        {job.points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </li>
  );
}

/** The CV as a page, so it can be found, read on a phone and linked to. The PDF is kept out of search. */
export default function CvPage() {
  const { cvPage: cv } = site;
  return (
    <main id="main" className="col-wide page-top">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="near-text">
        <h1 className="display text-[clamp(2.6rem,1.4rem+4.1vw,5.6rem)] text-ink">{cv.title}</h1>
        <p className="prose-body mt-8">{cv.intro}</p>
        <p className="mt-6 flex flex-wrap gap-x-6 text-[1.0625rem]">
          <a href={site.cv} className="link inline-flex min-h-11 items-center" download>
            {cv.download}
          </a>
          <a href={`mailto:${site.email}`} className="link inline-flex min-h-11 items-center">
            {site.email}
          </a>
        </p>
        <p className="readout mt-4 text-ink-3">
          Updated <time dateTime={site.updated.cv}>{new Intl.DateTimeFormat("en-NZ", { dateStyle: "long", timeZone: "UTC" }).format(new Date(site.updated.cv))}</time>
        </p>
      </div>

      <section aria-labelledby="cv-experience" className="mt-28">
        <h2 id="cv-experience" className={big}>{cv.experience}</h2>
        <ul className="mt-12">
          {site.experience.filter((e) => e.kind === "work").map((job) => <Row key={job.org} job={job} />)}
        </ul>
      </section>

      <section aria-labelledby="cv-projects" className="mt-20">
        <h2 id="cv-projects" className={big}>{cv.projects}</h2>
        <ul className="mt-12">
          {projects.map((p) => {
            const page = "post" in p ? p.post : "demo" in p ? p.demo : p.play;
            return (
              <li key={p.name} data-line="rule" className="far-row is-short">
                <div>
                  <h3 className={name}>{p.name}</h3>
                  <p className={`mt-3 max-w-[40rem] ${text}`}>{p.description}</p>
                </div>
                <div className="past-line">
                  <p className="readout text-ink-2">{p.status}, {p.year}</p>
                  <p className="readout mt-2 text-ink-3">{p.stack.join(", ")}</p>
                  <p className="mt-1 flex flex-wrap gap-x-6 text-[1.0625rem]">
                    {/* The demos are files with their own code, not pages in this app. */}
                    <a href={page} className="link inline-flex min-h-11 items-center">
                      {"post" in p ? "How it works" : "Try it"}
                      <span className="sr-only">: {p.name}</span>
                    </a>
                    <a href={p.href} className="link inline-flex min-h-11 items-center" target="_blank" rel="noreferrer">
                      Code<span className="sr-only"> for {p.name}</span>
                    </a>
                  </p>
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="cv-skills" className="mt-20">
        <h2 id="cv-skills" className={big}>{cv.skills}</h2>
        <dl className="mt-12">
          {site.skillGroups.map((group) => (
            <div key={group.label} data-line="rule" className="far-row is-short">
              <dt className="org">{group.label}</dt>
              <dd className={`past-line ${text}`}>{group.items.join(", ")}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section aria-labelledby="cv-education" className="mt-20">
        <h2 id="cv-education" className={big}>{cv.education}</h2>
        <ul className="mt-12">
          {site.experience.filter((e) => e.kind === "education").map((job) => <Row key={job.org} job={job} />)}
        </ul>
      </section>
    </main>
  );
}
