import Link from "next/link";
import { ViewTransition } from "react";
import { formatDate, posts } from "@/content/writing";
import { Paper } from "./Paper";

/** About how many ordinary characters wide a figure is. Posts publish themselves, so any word has to fit. */
const widthOf = (figure: string) => Math.max(4, [...figure].reduce((n, c) => n + (/[A-Zmw%]/.test(c) ? 1.45 : 1), 0));

/** The latest posts, printed: each one's number on the near side of the line, and what it's about on the far side. */
export function LatestWriting() {
  return (
    <Paper id="writing" labelledBy="writing-title" kind="paper" className="is-short scroll-mt-[-8vh]">
      <div className="col-wide">
        <h2 id="writing-title" className="display rise text-[clamp(2.3rem,1.6rem+2.8vw,4.4rem)] text-ink">
          Latest writing
        </h2>
        <ol className="mt-10">
          {posts.slice(0, 3).map((post) => (
            <li key={post.slug} className="rise">
              <article data-branch="rule" className="print-row group">
                {/* The title says it too, so screen readers skip it. */}
                <p className="print-figure display" aria-hidden="true" style={{ "--n": widthOf(post.figure) } as React.CSSProperties}>
                  {post.figure}
                </p>
                <div className="past-line">
                  <h3 className="font-display text-[clamp(1.35rem,1.1rem+0.6vw,1.7rem)] leading-[1.12] font-bold tracking-tight text-ink [font-variation-settings:'wdth'_108]">
                    <Link href={`/writing/${post.slug}`} className="title-link print-link">
                      <ViewTransition name={`post-${post.slug}`} share="title" default="none">
                        <span className="inline-block">{post.title}</span>
                      </ViewTransition>
                    </Link>
                  </h3>
                  <p className="readout mt-4 text-ink-2">
                    <time dateTime={post.published}>{formatDate(post.published)}</time>
                  </p>
                </div>
              </article>
            </li>
          ))}
        </ol>
        <p className="rise mt-8 text-base">
          <Link href="/writing" className="link">
            All posts
          </Link>
        </p>
      </div>
    </Paper>
  );
}
