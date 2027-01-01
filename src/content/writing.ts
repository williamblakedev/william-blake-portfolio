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

const escape = (text: string) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Only words: code is a different kind of token, so it's left as typed.
const markdown = new Marked({
  renderer: {
    // A ```steps block is a diagram of a path: one "Name: what happens there" on each line, drawn down a line of light.
    code({ text, lang }) {
      if (lang !== "steps") return false;
      const steps = text.split("\n").filter(Boolean).map((line) => {
        const at = line.indexOf(": ");
        if (at < 1) throw new Error(`a steps line needs "Name: what happens there", not "${line}"`);
        return `<li><strong>${escape(curl(line.slice(0, at)))}</strong> ${escape(curl(line.slice(at + 2)))}</li>`;
      });
      return `<ol class="steps">${steps.join("")}</ol>\n`;
    },
  },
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

/** When the text last changed. */
export const changed = (post: Post) => post.updated || post.published;

/** The day anything under /writing last changed, for the sitemap. */
export const lastChanged = posts.map(changed).sort().at(-1)!;

/** What to read next: the posts sharing most tags with this one, then the newest. */
export function related(post: Post, count = 3): Post[] {
  const shared = (other: Post) => other.tags.filter((tag) => post.tags.includes(tag)).length;
  return posts
    .filter((other) => other.slug !== post.slug)
    .sort((a, b) => shared(b) - shared(a))
    .slice(0, count);
}

/** Only for our own Markdown files: the HTML isn't sanitised. */
export function renderPost(post: Post): string {
  return markdown
    .parse(post.body, { async: false })
    // Wide tables scroll sideways on phones, so the keyboard has to be able to reach them.
    .replaceAll("<table>", '<div class="table" tabindex="0"><table>')
    .replaceAll("</table>", "</table></div>");
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-NZ", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
}
