import type { Metadata } from "next";
import { Services } from "@/components/Services";
import { personId, site } from "@/content/site";

const title = `AI assistants for NZ small businesses — ${site.name}`;
const description =
  "Custom AI assistants and automation for New Zealand small businesses: Claude or ChatGPT connected to your tools, with nothing changed until you approve it.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services" },
  openGraph: { title, description, type: "website", url: "/services", locale: "en_NZ", images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "Service",
  name: "AI assistants and automation for small businesses",
  description,
  url: `${site.url}/services`,
  areaServed: { "@type": "Country", name: "New Zealand" },
  provider: { "@type": "Person", "@id": personId, name: site.name, url: site.url },
};

export default function ServicesPage() {
  return (
    <main id="main" className="col-wide page-top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <Services />
    </main>
  );
}
