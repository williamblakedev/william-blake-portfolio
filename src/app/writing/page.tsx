import type { Metadata } from "next";
import Link from "next/link";
import { ViewTransition } from "react";
import { site } from "@/content/site";
import { formatDate, posts } from "@/content/writing";

const title = `Writing — ${site.name}, software engineer in Auckland`;
const description =
  "Notes on applied AI, how models fail and how to test them, by William Blake, a software engineer in Auckland, New Zealand.";

export const metadata: Metadata = {
  title,
  description,
  alternates: { canonical: "/writing", types: { "application/rss+xml": "/rss.xml" } },
  openGraph: { title, description, type: "website", url: "/writing", locale: "en_NZ", images: ["/opengraph-image"] },
  twitter: { card: "summary_large_image", title, description, images: ["/opengraph-image"] },
};

export default function WritingPage() {
  return (
    <main id="main" className="col-wide page-top">
      <h1 className="display text-[clamp(2.4rem,1.6rem+3.4vw,5rem)] text-ink">Writing</h1>
      <p className="prose-body mt-8 max-w-[min(40rem,var(--line-x)-var(--cx0)-4rem)]">
        Notes on applied AI: how models fail, how to test them, and what I build around them.{" "}
        <a href="/rss.xml" className="link">
          RSS
        </a>
      </p>
      <ul className="mt-16">
        {posts.map((post) => (
          <li key={post.slug}>
            <article data-line="rule" className="ledger">
              <p className="readout pt-1 text-ink-3">
                <time dateTime={post.published}>{formatDate(post.published)}</time>
              </p>
              <div>
                <h2 className="font-display text-2xl leading-tight font-bold tracking-tight [font-variation-settings:'wdth'_112]">
                  <Link href={`/writing/${post.slug}`} className="title-link">
                    <ViewTransition name={`post-${post.slug}`} share="title" default="none">
                      <span className="inline-block">{post.title}</span>
                    </ViewTransition>
                  </Link>
                </h2>
                <p className="mt-3 text-[1.05rem] leading-relaxed text-ink-2">{post.description}</p>
              </div>
              <p className="ledger-meta readout pt-1 leading-relaxed text-ink-3">{post.tags.join(" / ")}</p>
            </article>
          </li>
        ))}
      </ul>
    </main>
  );
}
