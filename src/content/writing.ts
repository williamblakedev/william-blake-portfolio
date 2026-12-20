import { readFileSync } from "node:fs";
import { join } from "node:path";
import { marked } from "marked";

// Post text lives in content/writing/<slug>.md. Newest first.
export const posts = [
  {
    slug: "isncsci-mcp-server",
    title: "Building an MCP server for spinal cord injury exams",
    description:
      "Designing an MCP tool that takes 132 clinical scores: why it accepts ranges, refuses to fill gaps, and leaves the classification to tested code.",
    published: "2026-12-20",
    tags: ["MCP", "TypeScript", "Tool design"],
  },
] as const;

export type Post = (typeof posts)[number];

export function getPost(slug: string): Post | undefined {
  return posts.find((post) => post.slug === slug);
}

/** Only for our own Markdown files: the HTML isn't sanitised. */
export function renderPost(post: Post): string {
  const file = join(process.cwd(), "content/writing", `${post.slug}.md`);
  return marked.parse(readFileSync(file, "utf8"), { async: false });
}

export function formatDate(date: string): string {
  return new Intl.DateTimeFormat("en-NZ", { dateStyle: "long", timeZone: "UTC" }).format(new Date(date));
}
