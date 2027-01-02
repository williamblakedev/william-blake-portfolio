import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { changed, lastChanged, posts } from "@/content/writing";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: site.url,
      // The home page also lists the latest posts.
      lastModified: [site.updated.home, lastChanged].sort()[1],
      changeFrequency: "monthly",
      priority: 1,
      images: [`${site.url}/images/william-graduation.jpg`, `${site.url}/images/health-nz-team.jpg`],
    },
    {
      url: `${site.url}/about`,
      lastModified: site.updated.about,
      changeFrequency: "monthly",
      priority: 0.8,
      images: [`${site.url}${site.headshot.src}`, `${site.url}${site.hero.photo}`],
    },
    { url: `${site.url}/cv`, lastModified: site.updated.cv, images: [`${site.url}${site.headshot.src}`] },
    {
      url: `${site.url}/services`,
      lastModified: site.updated.services,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${site.url}/services/mcp-servers`,
      lastModified: site.updated.mcpServers,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    { url: `${site.url}/work/health-nz`, lastModified: site.updated.work, images: [`${site.url}/images/health-nz-team.jpg`] },
    { url: `${site.url}/work/top-energy`, lastModified: site.updated.work },
    { url: `${site.url}/isncsci`, lastModified: site.updated.isncsci },
    { url: `${site.url}/clinx`, lastModified: site.updated.clinx },
    { url: `${site.url}/writing`, lastModified: lastChanged },
    ...posts.map((post) => ({
      url: `${site.url}/writing/${post.slug}`,
      lastModified: changed(post),
    })),
  ];
}
