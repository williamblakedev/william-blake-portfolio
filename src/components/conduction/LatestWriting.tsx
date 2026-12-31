import Link from "next/link";
import { PostRow } from "@/components/PostRow";
import { posts } from "@/content/writing";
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
              <PostRow post={post} level={3} home />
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
