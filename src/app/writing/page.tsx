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
    <main id="main" className="col-wide pt-[18vh] pb-[14vh]">
      <h1 className="display text-[clamp(2.4rem,1.6rem+3.4vw,5rem)] text-ink">Writing</h1>
      <p className="prose-body mt-8 max-w-[40rem]">
        Notes on applied AI: how models fail, how to test them, and what I build around them.{" "}
        <a href="/rss.xml" className="link">
          RSS
        </a>
      </p>
      <ul className="mt-16 border-t border-rule">
        {posts.map((post) => (
          <li key={post.slug} className="border-b border-rule py-10">
            <p className="readout text-ink-3">
              <time dateTime={post.published}>{formatDate(post.published)}</time>
            </p>
            <h2 className="mt-4 font-display text-2xl font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]">
              <Link href={`/writing/${post.slug}`} className="transition-colors hover:text-signal-hot">
                <ViewTransition name={`post-${post.slug}`} share="title" default="none">
<span className="inline-block">{post.title}</span>
</ViewTransition>
              </Link>
            </h2>
            <p className="mt-4 max-w-[40rem] text-[1.05rem] leading-relaxed text-ink-2">{post.description}</p>
          </li>
        ))}
      </ul>
    </main>
  );
}
