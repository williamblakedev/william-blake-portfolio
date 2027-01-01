import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { FavouriteLink } from "@/components/FavouriteLink";
import { personId, site } from "@/content/site";
import { breadcrumbs } from "@/lib/breadcrumbs";
import { changed, formatDate, getPost, posts, related, renderPost } from "@/content/writing";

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
    // The name is left off: Google shows the site name anyway, and cuts titles at about 60 characters.
    title: post.search || title,
    description,
    keywords: [...post.tags],
    alternates: { canonical: url, types: { "application/rss+xml": "/rss.xml" } },
    openGraph: {
      title,
      description,
      type: "article",
      url,
      locale: "en_NZ",
      publishedTime: published,
      modifiedTime: changed(post),
      authors: [site.url],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PostPage({ params }: PageProps<"/writing/[slug]">) {
  const post = getPost((await params).slug);
  if (!post) notFound();

  const more = related(post);
  const url = `${site.url}/writing/${post.slug}`;
  const article = {
    "@type": "BlogPosting",
    headline: post.title,
    description: post.description,
    datePublished: post.published,
    dateModified: changed(post),
    inLanguage: "en-NZ",
    keywords: post.tags.join(", "),
    url,
    mainEntityOfPage: url,
    image: `${url}/opengraph-image`,
    author: { "@type": "Person", "@id": personId, name: site.name, url: site.url },
  };
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [article, breadcrumbs(["Writing", "/writing"], [post.title, `/writing/${post.slug}`])],
  };

  return (
    <main id="main" className="page-col page-top">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article>
        <p className="readout flex flex-wrap items-center gap-x-6 gap-y-1 text-ink-2">
          <Link href="/writing" className="way">
            All writing
          </Link>
          <time dateTime={post.published}>{formatDate(post.published)}</time>
          {post.updated ? (
            <span>
              Updated <time dateTime={post.updated}>{formatDate(post.updated)}</time>
            </span>
          ) : null}
          <Link href="/about" rel="author" className="nav-link inline-flex min-h-11 items-center">
            By {site.name}
          </Link>
        </p>
        <h1 className="display mt-6 max-w-[20ch] text-[clamp(2.2rem,1.5rem+2.8vw,4.25rem)] text-ink">
          <span data-post={post.slug} className="inline-block">
            {post.title}
          </span>
        </h1>
        <div
          className="prose-body post mt-12 max-w-[42rem]"
          // Long code scrolls sideways, so the keyboard has to be able to reach it.
          // Links to the rest of the site stay in it (Carry.tsx).
          dangerouslySetInnerHTML={{ __html: renderPost(post).replaceAll("<pre>", '<pre tabindex="0">').replaceAll(`href="${site.url}/`, 'href="/') }}
        />
        <p className="prose-body mt-12 max-w-[42rem] border-t border-rule pt-8">
          {site.byline}{" "}
          <Link href="/about" className="link">
            More about me
          </Link>
          , or <FavouriteLink>add this site to your favourites</FavouriteLink> to see more of these on Google.
        </p>
      </article>
      {more.length > 0 ? (
        <aside aria-labelledby="more-writing" data-line="rule" className="mt-20 max-w-[42rem] border-t border-rule pt-10">
          <h2 id="more-writing" className="label text-ink">
            More writing
          </h2>
          <ul className="mt-6 space-y-6">
            {more.map((other) => (
              <li key={other.slug}>
                <Link
                  href={`/writing/${other.slug}`}
                  className="font-display text-xl font-bold tracking-tight [font-variation-settings:'wdth'_112] title-link"
                >
                  {/* No data-post here: only the title at the top travels (lib/handoff.ts). */}
                  {other.title}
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
