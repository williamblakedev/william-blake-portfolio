import { site } from "@/content/site";
import { posts, renderPost } from "@/content/writing";

export const dynamic = "force-static";

const escapeXml = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Feed readers and DEV's importer have no base URL, so site links must be absolute.
const cdata = (html: string) =>
  `<![CDATA[${html.replace(/href="\//g, `href="${site.url}/`).replaceAll("]]>", "]]]]><![CDATA[>")}]]>`;

export function GET() {
  const items = posts.map((post) => {
    const url = `${site.url}/writing/${post.slug}`;
    return `    <item>
      <title>${escapeXml(post.title)}</title>
      <link>${url}</link>
      <guid>${url}</guid>
      <pubDate>${new Date(post.published).toUTCString()}</pubDate>
      <description>${escapeXml(post.description)}</description>
      <content:encoded>${cdata(renderPost(post))}</content:encoded>
    </item>`;
  });

  const feed = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>${site.name}: writing</title>
    <link>${site.url}/writing</link>
    <description>Notes on applied AI: how models fail, how to test them, and what I build around them.</description>
    <language>en-nz</language>
    <atom:link href="${site.url}/rss.xml" rel="self" type="application/rss+xml"/>
${items.join("\n")}
  </channel>
</rss>
`;
  return new Response(feed, { headers: { "Content-Type": "application/rss+xml; charset=utf-8" } });
}
