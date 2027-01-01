import type { Metadata } from "next";
import { Archivo, JetBrains_Mono, Newsreader } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { Carry } from "@/components/Carry";
import { Footer } from "@/components/Footer";
import { Nav } from "@/components/Nav";
import { PageLine } from "@/components/PageLine";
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
});

// Its italic, for a few lines and for emphasis in posts. Apart, so pages without any don't wait for it.
const newsreaderItalic = Newsreader({
  variable: "--font-newsreader-italic",
  subsets: ["latin"],
  axes: ["opsz"],
  style: "italic",
  preload: false,
});

// Code only, so only pages with code fetch it.
const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  preload: false,
});

const title = `${site.name} — ${site.title}, Auckland`;
const description =
  "Software engineer in Auckland, New Zealand, building LLM agents, apps and data pipelines with Python, TypeScript, SQL and Next.js. See the projects and live demos.";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  alternates: { canonical: "/" },
  title,
  description,
  authors: [{ name: site.name }],
  // Lets Google show the full-width image in Search and Discover.
  robots: { "max-image-preview": "large" },
  keywords: [
    "William Blake",
    "Software Engineer",
    "Auckland",
    "Applied AI",
    "AI engineering",
    "LLM evaluation",
    "Document extraction",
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
  givenName: "William",
  familyName: "Blake",
  alternateName: site.handle,
  jobTitle: site.experience[0].role,
  description: "Software engineer in Auckland, New Zealand, working on applied AI.",
  // There's a more famous one.
  disambiguatingDescription: "Software engineer in Auckland, New Zealand. Not the English poet and artist (1757–1827).",
  hasOccupation: {
    "@type": "Occupation",
    name: "Software Engineer",
    occupationLocation: { "@type": "City", name: "Auckland" },
    skills: site.skillGroups.flatMap((group) => group.items).join(", "),
  },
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
    "Applied AI",
    "AI engineering",
    "LLM agents",
    "LLM evaluation",
    "Prompt injection",
    "Machine learning",
    "Optical character recognition",
    "Document extraction",
    "Model Context Protocol",
    "SQL",
    "Python",
    "TypeScript",
  ],
  sameAs: [...profiles.map((profile) => profile.href), "https://pypi.org/user/williamblakedev/", "https://gravatar.com/williamblakedev"],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en-NZ"
      data-scroll-behavior="smooth"
      className={`${archivo.variable} ${newsreader.variable} ${newsreaderItalic.variable} ${jetbrains.variable} h-full`}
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
        <div className="relative">
          <PageLine />
          {children}
        </div>
        <Footer />
        <Carry />
        <Analytics />
      </body>
    </html>
  );
}
