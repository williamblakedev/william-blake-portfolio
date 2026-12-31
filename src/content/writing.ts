import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { Marked } from "marked";
import { parsePost } from "@/lib/frontmatter.mjs";

/** Posts are typed with straight quotes. In print they curl. A piece can start just after a link or code, so an 's there is still an apostrophe. */
function curl(text: string): string {
  return text
    .replace(/(^|[\s([—])"/g, "$1“")
    .replace(/"/g, "”")
    .replace(/(^|[\s([—“])'(?=\S)(?!(?:s|t|d|m|re|ve|ll)\b)/g, "$1‘")
    .replace(/'/g, "’");
}

// Only words: code is a different kind of token, so it's left as typed.
const markdown = new Marked({
  walkTokens(token) {
    if (token.type === "text" && !("tokens" in token && token.tokens)) token.text = curl(token.text);
  },
});

const dir = join(process.cwd(), "content/writing");

// Each post is one file, content/writing/<slug>.md: a header, then the text. Newest first.
export const posts = readdirSync(dir)
  .filter((file) => file.endsWith(".md"))
  .map((file) => {
    const post = parsePost(readFileSync(join(dir, file), "utf8"), file);
    return { slug: file.slice(0, -3), ...post, title: curl(post.title), description: curl(post.description), search: curl(post.search) };
  })
  .sort((a, b) => b.published.localeCompare(a.published) || a.slug.localeCompare(b.slug));

export type Post = (typeof posts)[number];

export function getPost(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug);
}

/** Only for our own Markdown files: the HTML isn't sanitised. */
export function renderPost(post: Post): string {
  return markdown.parse(post.body, { async: false });
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-NZ", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
}
