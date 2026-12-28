import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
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

  const more = posts.filter((other) => other.slug !== post.slug).slice(0, 2);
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
          {" · "}
          <Link href="/about" rel="author" className="hover:text-ink">
            By {site.name}
          </Link>
        </p>
        <h1 className="display mt-6 max-w-[20ch] text-[clamp(2.2rem,1.5rem+2.8vw,4.25rem)] text-ink">
<ViewTransition name={`post-${post.slug}`} share="title" default="none">
<span className="inline-block">{post.title}</span>
</ViewTransition>
</h1>
        <div
          className="prose-body post mt-12 max-w-[42rem]"
          dangerouslySetInnerHTML={{ __html: renderPost(post) }}
        />
      </article>
      {more.length > 0 ? (
        <aside aria-labelledby="more-writing" className="mt-20 max-w-[42rem] border-t border-rule pt-10">
          <h2 id="more-writing" className="label text-ink-2">
            More writing
          </h2>
          <ul className="mt-6 space-y-6">
            {more.map((other) => (
              <li key={other.slug}>
                <Link
                  href={`/writing/${other.slug}`}
                  className="font-display text-xl font-bold tracking-tight text-ink transition-colors [font-variation-settings:'wdth'_112] hover:text-signal-hot"
                >
                  <ViewTransition name={`post-${other.slug}`} share="title" default="none">
<span className="inline-block">{other.title}</span>
</ViewTransition>
                </Link>
                <p className="readout mt-2 text-ink-3">
                  <time dateTime={other.published}>{formatDate(other.published)}</time>
                </p>
              </li>
            ))}
          </ul>
        </aside>
      ) : null}
    </main>
  );
}
