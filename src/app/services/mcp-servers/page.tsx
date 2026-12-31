import type { Metadata } from "next";
import Link from "next/link";
import { Questions } from "@/components/Questions";
import { StartProject } from "@/components/StartProject";
import { TryApproval } from "@/components/TryApproval";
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
const big = "display text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink";
const text = "text-[1.125rem] leading-relaxed text-ink-2";

export default function McpServersPage() {
  const { mcpServers } = site;

  return (
    <main id="main" className="col-wide page-top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="over-grid">
      <div>
      <p className="label text-signal">{mcpServers.eyebrow}</p>
      <h1 className="display mt-6 text-[clamp(2.4rem,1.4rem+3.2vw,4.6rem)] text-ink">{mcpServers.title}</h1>
      <p className="prose-body mt-8">{mcpServers.intro}</p>
      </div>
      <TryApproval />
      </div>

      <div data-line="rule" className="near-text mt-24 grid border-t border-rule min-[1200px]:grid-cols-2">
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
        <h2 id="mcp-work" className={big}>
          {mcpServers.work.title}
        </h2>
        <p className={`mt-4 max-w-[40rem] ${text}`}>{mcpServers.work.intro}</p>
        <ul className="mt-10">
          {mcpServers.work.items.map((item) => (
            <li key={item.name} data-line="rule" className="far-row">
              <div>
                <h3 className="display text-[clamp(2.2rem,1.2rem+3.6vw,4.4rem)] text-ink">{item.name}</h3>
                <p className={`mt-5 max-w-[38rem] ${text}`}>{item.description}</p>
              </div>
              <p className="past-line flex flex-col items-start gap-1 text-[1.0625rem]">
                <Link href={item.post} className="link inline-flex min-h-11 items-center">
                  How I built it<span className="sr-only">: {item.name}</span>
                </Link>
                <a href={item.href} className="link inline-flex min-h-11 items-center" target="_blank" rel="noreferrer">
                  Code<span className="sr-only"> for {item.name}</span>
                </a>
                {item.listings.map((listing) => (
                  <a key={listing.href} href={listing.href} className="link inline-flex min-h-11 items-center" target="_blank" rel="noreferrer">
                    {listing.label}
                    <span className="sr-only">: {item.name}</span>
                  </a>
                ))}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="mcp-questions" className="mt-20">
        <h2 id="mcp-questions" className={big}>
          {mcpServers.questions.title}
        </h2>
        <div className="near-text mt-8">
          <Questions name="mcp" level={3} items={mcpServers.questions.items} />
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
