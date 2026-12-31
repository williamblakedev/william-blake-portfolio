import Link from "next/link";
import { ViewTransition } from "react";
import { formatDate, type Post } from "@/content/writing";

/** One post in a list, led by the number or word it turns on. Shared by the home page and /writing. */
export function PostRow({ post, level, home = false }: { post: Post; level: 2 | 3; home?: boolean }) {
  const Title = `h${level}` as const;
  return (
    <article data-light={home ? "rule" : undefined} data-branch={home ? "rule" : undefined} data-line={home ? undefined : "rule"} className="post-row">
      {/* The title says it too, so screen readers skip it. */}
      <p className="post-figure display" aria-hidden="true">
        {post.figure}
      </p>
      <div>
        <Title className="font-display text-[clamp(1.45rem,1.2rem+0.8vw,1.95rem)] leading-[1.12] font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]">
          <Link href={`/writing/${post.slug}`} className="title-link">
            <ViewTransition name={`post-${post.slug}`} share="title" default="none">
              <span className="inline-block">{post.title}</span>
            </ViewTransition>
          </Link>
        </Title>
        <p className="mt-4 text-[1.125rem] leading-relaxed text-ink-2">{post.description}</p>
      </div>
      <div className="past-line readout leading-relaxed text-ink-3">
        <p>
          <time dateTime={post.published}>{formatDate(post.published)}</time>
        </p>
        <p className="mt-2">{post.tags.join(" / ")}</p>
      </div>
    </article>
  );
}
