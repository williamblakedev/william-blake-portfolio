import type { Metadata } from "next";
import { Services } from "@/components/Services";
import { site } from "@/content/site";

const title = `AI assistants, MCP servers & automation for small business — ${site.name}`;
const description =
  "Custom AI assistants for small businesses in New Zealand: MCP servers that connect Claude to your tools, Claude Skills for your processes, AI-ready data, and workflow automation.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/services" },
  openGraph: { title, description, type: "website", url: "/services", locale: "en_NZ", images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

export default function ServicesPage() {
  return (
    <main id="main" className="page-col page-top">
      <Services />
    </main>
  );
}
