import Link from "next/link";
import { ViewTransition } from "react";
import { formatDate, posts } from "@/content/writing";
import { Rail } from "./Rail";

export function LatestWriting() {
  return (
    <section id="writing" aria-labelledby="writing-title" className="relative py-[8vh]">
      <Rail />
      <div className="col-wide">
        <h2 id="writing-title" data-light="text" className="display rise text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
          Latest writing
        </h2>
        <ol className="mt-12">
          {posts.slice(0, 3).map((post) => (
            <li key={post.slug} className="rise">
              <article data-light="rule" data-branch="rule" className="ledger">
                <p className="readout pt-1 text-ink-3">
                  <time dateTime={post.published}>{formatDate(post.published)}</time>
                </p>
                <div>
                  <h3 className="font-display text-[1.4rem] leading-tight font-bold tracking-tight text-ink [font-variation-settings:'wdth'_112]">
                    <Link href={`/writing/${post.slug}`} className="transition-colors hover:text-signal-hot">
                      <ViewTransition name={`post-${post.slug}`} share="title" default="none">
<span className="inline-block">{post.title}</span>
</ViewTransition>
                    </Link>
                  </h3>
                  <p className="mt-3 text-[1.05rem] leading-relaxed text-ink-2">{post.description}</p>
                </div>
                <p className="ledger-meta readout pt-1 leading-relaxed text-ink-3">{post.tags.join(" / ")}</p>
              </article>
            </li>
          ))}
        </ol>
        <p className="rise mt-10 text-base">
          <Link href="/writing" className="link">
            All posts
          </Link>
        </p>
      </div>
    </section>
  );
}
