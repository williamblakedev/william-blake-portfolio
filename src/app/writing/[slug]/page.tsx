import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { personId, site } from "@/content/site";
import { formatDate, getPost, posts, renderPost } from "@/content/writing";

export const dynamicParams = false;

export function generateStaticParams() {
  return posts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: PageProps<"/writing/[slug]">): Promise<Metadata> {
  const post = getPost((await params).slug);
  if (!post) return {};
  const { title, description, published } = post;
  const url = `/writing/${post.slug}`;
  return {
    title: `${title} — ${site.name}`,
    description,
    keywords: [...post.tags],
    alternates: { canonical: url, types: { "application/rss+xml": "/rss.xml" } },
    openGraph: {
      title,
      description,
      type: "article",
      url,
      locale: "en_NZ", images: ["/opengraph-image"],
      publishedTime: published,
      authors: [site.url],
    },
    twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
  };
}

export default async function PostPage({ params }: PageProps<"/writing/[slug]">) {
  const post = getPost((await params).slug);
  if (!post) notFound();

  const url = `${site.url}/writing/${post.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.published,
    inLanguage: "en-NZ",
    keywords: post.tags.join(", "),
    url,
    mainEntityOfPage: url,
    image: `${site.url}/opengraph-image`,
    author: { "@type": "Person", "@id": personId, name: site.name, url: site.url },
  };

  return (
    <main id="main" className="col-wide pt-[18vh] pb-[14vh]">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article>
        <p className="readout text-ink-3">
          <Link href="/writing" className="text-signal hover:text-signal-hot">
            Writing
          </Link>
          {" · "}
          <time dateTime={post.published}>{formatDate(post.published)}</time>
        </p>
        <h1 className="display mt-6 max-w-[20ch] text-[clamp(2.2rem,1.5rem+2.8vw,4.25rem)] text-ink">{post.title}</h1>
        <div
          className="prose-body post mt-12 max-w-[42rem]"
          dangerouslySetInnerHTML={{ __html: renderPost(post) }}
        />
        {post.automated && (
          <p className="mt-12 max-w-[42rem] border-t border-rule pt-6 text-[1.05rem] leading-relaxed text-ink-2">
            Researched, written and published by an AI agent I set up, without my review of each post. Found a mistake?{" "}
            <a href={`mailto:${site.email}?subject=${encodeURIComponent(`Correction: ${post.title}`)}`} className="link">
              Tell me
            </a>{" "}
            and I&apos;ll fix it.
          </p>
        )}
      </article>
    </main>
  );
}
