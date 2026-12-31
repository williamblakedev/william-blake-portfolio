import type { Metadata } from "next";
import Link from "next/link";
import { StartProject } from "@/components/StartProject";
import { personId, site } from "@/content/site";

const path = "/services/mcp-servers";
const title = `MCP server development in New Zealand — ${site.name}`;
const description =
  "Custom MCP servers that connect Claude or ChatGPT to your business systems, built by a software engineer in Auckland. Read-only by default, with approval before any change.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: path },
  openGraph: { title, description, type: "website", url: path, locale: "en_NZ", images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "MCP server development",
  serviceType: "MCP server development",
  description,
  url: `${site.url}${path}`,
  areaServed: { "@type": "Country", name: "New Zealand" },
  provider: { "@type": "Person", "@id": personId, name: site.name, url: site.url },
};

const heading =
  "font-display text-2xl font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]";
const text = "text-[1.05rem] leading-relaxed text-ink-2";

export default function McpServersPage() {
  const { mcpServers } = site;

  return (
    <main id="main" className="page-col page-top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <p className="label text-signal">{mcpServers.eyebrow}</p>
      <h1 className="display mt-6 max-w-[18ch] text-[clamp(2.4rem,1.6rem+3.4vw,5rem)] text-ink">{mcpServers.title}</h1>
      <p className="prose-body mt-8 max-w-[40rem]">{mcpServers.intro}</p>

      <div data-line="rule" className="mt-20 grid border-t border-rule min-[1200px]:grid-cols-2">
        {mcpServers.sections.map((section, i) => (
          <section
            key={section.title}
            className={`border-b border-rule py-10 min-[1200px]:pr-12 ${i % 2 === 1 ? "min-[1200px]:border-l min-[1200px]:pl-12" : ""}`}
          >
            <h2 className={heading}>{section.title}</h2>
            <p className={`mt-4 ${text}`}>{section.body}</p>
            <ul className={`mt-5 list-disc space-y-3 pl-5 marker:text-signal ${text}`}>
              {section.points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          </section>
        ))}
      </div>

      <section aria-labelledby="mcp-work" className="mt-20">
        <h2 id="mcp-work" className={heading}>
          {mcpServers.work.title}
        </h2>
        <p className={`mt-4 max-w-[40rem] ${text}`}>{mcpServers.work.intro}</p>
        <ul className="mt-8 grid gap-10 min-[1200px]:grid-cols-2">
          {mcpServers.work.items.map((item) => (
            <li key={item.name}>
              <h3 className="font-display text-xl font-bold tracking-tight text-ink">{item.name}</h3>
              <p className={`mt-3 ${text}`}>{item.description}</p>
              <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-base">
                <a href={item.href} className="link" target="_blank" rel="noreferrer">
                  Code<span className="sr-only"> for {item.name}</span>
                </a>
                <Link href={item.post} className="link">
                  How I built it<span className="sr-only">: {item.name}</span>
                </Link>
                {item.listings.map((listing) => (
                  <a key={listing.href} href={listing.href} className="link" target="_blank" rel="noreferrer">
                    {listing.label}<span className="sr-only">: {item.name}</span>
                  </a>
                ))}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="mcp-questions" className="mt-20">
        <h2 id="mcp-questions" className={heading}>
          {mcpServers.questions.title}
        </h2>
        <div className="mt-8">
          {mcpServers.questions.items.map((item) => (
            <div key={item.question} data-line="rule" className="border-t border-rule py-7">
              <h3 className="font-display text-xl font-bold tracking-tight text-ink">{item.question}</h3>
              <p className={`mt-3 ${text}`}>{item.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <p className="mt-16 text-base text-ink-2">
        I also build skills, AI-ready data and automation.{" "}
        <Link href="/services" className="link">
          See everything I offer
        </Link>
      </p>

      <StartProject />
    </main>
  );
}
