import type { Metadata } from "next";
import { FavouriteLink } from "@/components/FavouriteLink";
import { PostRow } from "@/components/PostRow";
import { site } from "@/content/site";
import { posts } from "@/content/writing";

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
        Notes on applied AI: how models fail, how to test them, and what I build around them. Follow by{" "}
        <a href="/rss.xml" className="link">
          RSS
        </a>
        , or <FavouriteLink>add this site to your favourites</FavouriteLink> on Google.
      </p>
      <ul className="mt-16">
        {posts.map((post) => (
          <li key={post.slug}>
            <PostRow post={post} level={2} />
          </li>
        ))}
      </ul>
    </main>
  );
}
