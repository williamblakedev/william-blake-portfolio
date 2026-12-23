import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";
import { parsePost } from "@/lib/frontmatter.mjs";

const dir = join(process.cwd(), "content/writing");

// Each post is one file, content/writing/<slug>.md: a header, then the text. Newest first.
export const posts = readdirSync(dir)
  .filter((file) => file.endsWith(".md"))
  .map((file) => ({ slug: file.slice(0, -3), ...parsePost(readFileSync(join(dir, file), "utf8"), file) }))
  .sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));

export type Post = (typeof posts)[number];

export function getPost(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug);
}

/** Only for our own Markdown files: the HTML isn't sanitised. */
export function renderPost(post: Post): string {
  return marked.parse(post.body, { async: false });
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-NZ", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
}
