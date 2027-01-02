import { Background } from "@/components/conduction/Background";
import { Clinx } from "@/components/conduction/Clinx";
import { Contact } from "@/components/conduction/Contact";
import { Grid } from "@/components/conduction/Grid";
import { Hero } from "@/components/conduction/Hero";
import { Offer } from "@/components/conduction/Offer";
import { LatestWriting } from "@/components/conduction/LatestWriting";
import { MoreWork } from "@/components/conduction/MoreWork";
import { Nerve } from "@/components/conduction/Nerve";
import { ConductionRoot } from "@/components/conduction/Root";
import { Record } from "@/components/conduction/Record";
import { Systems } from "@/components/conduction/Systems";
import { Thesis } from "@/components/conduction/Thesis";
import { Tool } from "@/components/conduction/Tool";
import { Brief } from "@/components/journey/Brief";
import "@/components/journey/journey.css";
import { personId, site } from "@/content/site";

// The site name Google shows, and this page as the profile of the Person in the layout.
const homeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${site.url}/#website`,
      name: site.name,
      alternateName: ["williamblake.dev", site.handle],
      url: `${site.url}/`,
      inLanguage: "en-NZ",
    },
    {
      "@type": "ProfilePage",
      "@id": `${site.url}/#profile`,
      url: site.url,
      isPartOf: { "@id": `${site.url}/#website` },
      mainEntity: { "@type": "Person", "@id": personId, name: site.name },
    },
    // The public repos, tied to the same Person.
    ...site.projects.flatMap((p) =>
      "source" in p
        ? {
            "@type": "SoftwareSourceCode",
            name: p.name,
            description: p.description,
            codeRepository: p.href,
            programmingLanguage: p.source.language,
            license: p.source.license,
            author: { "@type": "Person", "@id": personId, name: site.name },
          }
        : [],
    ),
  ],
};

export default function Home() {
  return (
    <ConductionRoot>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(homeJsonLd).replace(/</g, "\\u003c") }}
      />
      <main id="main">
        <Hero />
        <Offer />
        <Thesis />
        <Systems />
        <Clinx />
        <Nerve />
        <Tool />
        <Grid />
        <MoreWork />
        <LatestWriting />
        <Background />
        <Record />
        <Brief />
        <Contact />
      </main>
    </ConductionRoot>
  );
}
