import type { MetadataRoute } from "next";
import { site } from "@/content/site";
import { posts } from "@/content/writing";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    {
      url: site.url,
      // The home page also lists the latest posts.
      lastModified: [site.updated.home, posts[0].published].sort()[1],
      changeFrequency: "monthly",
      priority: 1,
      images: [`${site.url}/images/william-grad.jpg`, `${site.url}/images/health-nz.jpg`],
    },
    {
      url: `${site.url}/about`,
      lastModified: site.updated.about,
      changeFrequency: "monthly",
      priority: 0.8,
      images: [`${site.url}${site.headshot.src}`, `${site.url}${site.hero.photo}`],
    },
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
    { url: `${site.url}/work/health-nz`, lastModified: site.updated.work, images: [`${site.url}/images/health-nz.jpg`] },
    { url: `${site.url}/work/top-energy`, lastModified: site.updated.work },
    { url: `${site.url}/isncsci`, lastModified: site.updated.isncsci },
    { url: `${site.url}/clinx`, lastModified: site.updated.clinx },
    { url: `${site.url}/writing`, lastModified: posts[0].published },
    ...posts.map((post) => ({
      url: `${site.url}/writing/${post.slug}`,
      lastModified: post.published,
    })),
  ];
}
