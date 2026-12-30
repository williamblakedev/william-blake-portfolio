import type { Metadata } from "next";
import { Archivo, JetBrains_Mono, Newsreader } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { ViewportVars } from "@/components/ViewportVars";
import { personId, profiles, site } from "@/content/site";
import "./globals.css";

// Display and labels: Archivo, using its width axis for the wide headlines.
const archivo = Archivo({
  variable: "--font-archivo",
  subsets: ["latin"],
  axes: ["wdth"],
});

// Reading text: a serif with optical sizes, so long copy reads like copy.
const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin"],
  axes: ["opsz"],
  style: ["normal", "italic"],
});

// Instrument readouts only.
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
});

const title = `${site.name} — ${site.title} in Auckland, New Zealand`;
const description =
  "Software engineer in Auckland, New Zealand. AI engineering and tooling over data: MCP servers and APIs on SQL and PI System data, with approvals and rollback built in. Earlier production work in healthcare and energy.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  alternates: { canonical: "/" },
  title,
  description,
  authors: [{ name: site.name }],
  keywords: [
    "William Blake",
    "Software Engineer",
    "Auckland",
    "AI engineering",
    "Model Context Protocol",
    "Data tooling",
    "Dimension Software",
    "SQL",
    "Python",
    "React",
    "TypeScript",
    "APIs",
    "MCP",
  ],
  openGraph: {
    title,
    description,
    type: "website",
    url: "/",
    locale: "en_NZ",
  },
  twitter: {
    card: "summary_large_image",
    title,
    description,
  },
};

const personJsonLd = {
  "@context": "https://schema.org",
  "@type": "Person",
  "@id": personId,
  name: site.name,
  alternateName: site.handle,
  jobTitle: site.experience[0].role,
  description: "Software engineer in Auckland, New Zealand.",
  url: site.url,
  image: `${site.url}${site.headshot.src}`,
  worksFor: { "@type": "Organization", name: site.experience[0].org },
  alumniOf: { "@type": "CollegeOrUniversity", name: "Auckland University of Technology" },
  address: {
    "@type": "PostalAddress",
    addressLocality: "Auckland",
    addressCountry: "NZ",
  },
  knowsAbout: [
    "AI engineering",
    "Model Context Protocol",
    "SQL",
    "PI System",
    "Python",
    "TypeScript",
  ],
  sameAs: [...profiles.map((profile) => profile.href), "https://gravatar.com/williamblakedev"],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-NZ"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${newsreader.variable} ${jetbrains.variable} h-full`}
      suppressHydrationWarning
    >
      <body className="min-h-full bg-bg text-ink">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(personJsonLd).replace(/</g, "\\u003c"),
          }}
        />
        <ViewportVars />
        <Nav />
        {children}
        <Footer />
        <Analytics />
      </body>
    </html>
  );
}
