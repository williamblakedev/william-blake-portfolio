import { personId, site } from "@/content/site";
import { breadcrumbs } from "@/lib/breadcrumbs";

type Study = { path: string; name: string; title: string; intro: string; facts: readonly { what: string; is: string }[] };

/** The top of a case study: what it was, the facts, and something to try. */
export function CaseHead({ study, description, children }: { study: Study; description: string; children: React.ReactNode }) {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: study.title,
        about: study.name,
        description,
        url: `${site.url}${study.path}`,
        inLanguage: "en-NZ",
        datePublished: site.updated.work,
        dateModified: site.updated.work,
        author: { "@type": "Person", "@id": personId, name: site.name, url: site.url },
        isPartOf: { "@id": `${site.url}/#website` },
      },
      breadcrumbs([study.name, study.path]),
    ],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <div className="over-grid">
        <div>
          <p className="org">{study.name}</p>
          <h1 className="display mt-5 text-[clamp(2.6rem,1.4rem+4vw,5.6rem)] text-ink">{study.title}</h1>
          <p className="prose-body mt-8 max-w-[34rem]">{study.intro}</p>
          <dl className="case-facts">
            {study.facts.map((f, n) => (
              <div key={f.what} style={{ "--n": n } as React.CSSProperties}>
                <dt className="readout text-ink-3">{f.what}</dt>
                <dd className="readout text-ink">{f.is}</dd>
              </div>
            ))}
          </dl>
        </div>
        {children}
      </div>
    </>
  );
}

export const big = "display text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink";
export const text = "text-[1.125rem] leading-relaxed text-ink-2";

export function meta(study: Study, title: string, description: string) {
  return {
    title,
    description,
    alternates: { canonical: study.path },
    openGraph: { title, description, type: "article" as const, url: study.path, locale: "en_NZ", images: ["/opengraph-image"] },
    twitter: { card: "summary_large_image" as const, title, description, images: ["/opengraph-image"] },
  };
}
