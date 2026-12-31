#!/usr/bin/env node
// The gate for publishing a post. Usage: node scripts/check-post.mjs [ref]
// Compares ref (default HEAD) with origin/main. The branch must add exactly one post and change
// nothing else. The post is read out of git, so nothing from the branch is ever run.

import { execFileSync } from "node:child_process";
import { appendFileSync } from "node:fs";
import { marked } from "marked";
import { parsePost } from "../src/lib/frontmatter.mjs";

const DIR = "content/writing/";
const ref = process.argv[2] ?? "HEAD";
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
const problems = [];
const check = (ok, message) => ok || problems.push(message);

const changes = git("diff", "--name-status", "--no-renames", `origin/main...${ref}`).trim().split("\n").filter(Boolean);
const [status, path = ""] = (changes[0] ?? "").split("\t");
if (changes.length !== 1 || status !== "A" || !/^content\/writing\/[a-z0-9]+(-[a-z0-9]+)*\.md$/.test(path)) {
  fail([`the branch must add exactly one ${DIR}<slug>.md and change nothing else. It has:\n  ${changes.join("\n  ") || "no changes"}`]);
}
if (!git("ls-tree", ref, "--", path).startsWith("100644 ")) fail([`${path} must be a regular file`]);
// The diff is against the merge base, so a branch cut before a post went out could still replace it.
if (git("ls-tree", "origin/main", "--", path)) fail([`${path} is already published`]);

let post;
try {
  post = parsePost(git("show", `${ref}:${path}`), path);
} catch (error) {
  fail([error.message]);
}
const { title, description, published, tags, figure, search, body } = post;

// Header
check(title.length <= 70, `title is ${title.length} characters, the limit is 70`);
check(description.length >= 70 && description.length <= 160, `description is ${description.length} characters, it should be 70 to 160`);
check(tags.length >= 2 && tags.length <= 5, "use 2 to 5 tags");
check(figure.length <= 8, `figure is ${figure.length} characters, the limit is 8`);
check(search.length <= 60, `search is ${search.length} characters, the limit is 60`);
const nzDay = (time) => new Intl.DateTimeFormat("en-CA", { timeZone: "Pacific/Auckland" }).format(time);
check(
  [nzDay(Date.now()), nzDay(Date.now() - 864e5)].includes(published),
  `published is ${published}, but today in Auckland is ${nzDay(Date.now())}`,
);

// Structure. Rendered HTML isn't sanitised, so raw HTML and odd link schemes stop here.
const links = [];
const prose = [];
marked.walkTokens(marked.lexer(body), (token) => {
  if (token.type === "html") problems.push(`raw HTML isn't allowed: ${token.raw.trim().slice(0, 60)}`);
  if (token.type === "image") problems.push("images aren't supported");
  if (token.type === "heading" && token.depth !== 2) problems.push(`use ## headings only: ${token.raw.trim()}`);
  if (token.type === "code" && !token.lang) problems.push("every code block needs a language");
  if (token.type === "link") links.push(token.href);
  if ((token.type === "text" || token.type === "escape") && !token.tokens) prose.push(token.text);
});
const words = prose.join(" ").split(/\s+/).filter(Boolean).length;
check(words >= 450 && words <= 1300, `the post is ${words} words, it should be 450 to 1300`);

// Things that must never go out. The header and commit message are public too. The rendered
// text is included so that formatting inside a phrase doesn't hide it.
const rendered = marked
  .parse(body, { async: false })
  .replace(/<[^>]*>/g, "")
  .replace(/&nbsp;|&#160;|&#xa0;/gi, " ");
const message = git("log", "--format=%B", `origin/main..${ref}`);
const everything = [path, title, description, tags.join(" "), figure, search, body, rendered, message].join("\n").replace(/\s+/g, " ");
const BLOCKED = [
  [/\bdimension\W*software\b|\bdimension\s+ltd\b/i, "the employer"],
  [/\b[Aa]t Dimension\b(?!\s*\d)/, "the employer"],
  [/\baveva\b|\bosisoft\b|(?<!raspberry )\bpi (?:system|web api|vision)\b|\bhistorians?\b|\bindustrial asset/i, "the employer's product area"],
  [/\b(?:sk-[\w-]{16,}|gh[pousr]_\w{20,}|github_pat_\w+|AKIA[A-Z0-9]{16}|AIza[\w-]{30,}|xox[a-z]-[\w-]+)|-----BEGIN [A-Z ]*PRIVATE KEY/, "something that looks like a secret"],
  [/\b[a-z][a-z0-9+]*:\/\/[^\s/:@]+:[^\s/@]+@/i, "a URL with a password in it"],
  [/\b(?:192\.168|10\.\d{1,3}|172\.(?:1[6-9]|2\d|3[01]))\.\d{1,3}\.\d{1,3}\b/, "a private network address"],
];
for (const [pattern, what] of BLOCKED) {
  const hit = pattern.exec(everything);
  if (hit) problems.push(`mentions ${what}: "${hit[0].slice(0, 12)}..."`);
}
const emails = [title, description, figure, search, body].join("\n").match(/[\w.+-]+@[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}/gi) ?? [];
check(emails.every((email) => /^git@|@example\.(?:com|org|net)$/i.test(email)), "contains an email address");
const filler = /\b(?:in today's (?:fast-paced|digital|ever)|ever-evolving|game.?changer|delve|in conclusion|unlock the (?:power|potential)|let's dive in)\b/i.exec(everything);
if (filler) problems.push(`filler phrase: "${filler[0]}"`);

// Unique: no reused wording, and not the same title as before.
const shingles = (text) => {
  const list = text.toLowerCase().replace(/```[\s\S]*?```/g, " ").match(/[a-z0-9']+/g) ?? [];
  return new Set(list.slice(5).map((_, i) => list.slice(i, i + 6).join(" ")));
};
const mine = shingles(body);
const existing = git("ls-tree", "--name-only", "origin/main", DIR).trim().split("\n").filter((file) => file.endsWith(".md"));
for (const file of existing) {
  const text = git("show", `origin/main:${file}`);
  if (/^title: (.*)$/m.exec(text)?.[1].trim().toLowerCase() === title.toLowerCase()) problems.push(`same title as ${file}`);
  const theirs = shingles(text);
  const shared = [...mine].filter((s) => theirs.has(s)).length / Math.max(1, Math.min(mine.size, theirs.size));
  check(shared < 0.05, `${Math.round(shared * 100)}% of the wording also appears in ${file}`);
}

// Sources: enough of them, and they have to exist.
const slugs = new Set(existing.map((file) => `/writing/${file.slice(DIR.length, -3)}`));
const external = new Set();
for (const href of links) {
  if (href.startsWith("/")) check(slugs.has(href), `internal link to a post that doesn't exist: ${href}`);
  else if (href.startsWith("https://")) external.add(href);
  else problems.push(`links must be https:// or /writing/...: ${href}`);
}
check(external.size >= 2, `link at least 2 sources, found ${external.size}`);
for (const [href, result] of await Promise.all([...external].map(async (href) => [href, await probe(href)]))) {
  if (result === "ok") continue;
  // Some sites refuse automated requests, and a sandbox may block the network. Neither proves the page
  // is missing, so outside CI only a 404 or 410 counts.
  if (/^(401|403|405|429|5\d\d)$/.test(result) || (!process.env.CI && !/^(404|410)$/.test(result))) console.warn(`warning: couldn't confirm ${href} (${result})`);
  else problems.push(`dead link: ${href} (${result})`);
}

if (problems.length) {
  report(problems);
  process.exitCode = 1; // not exit(): closing sockets can crash Node on Windows
} else {
  const slug = path.slice(DIR.length, -3);
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `path=${path}\nslug=${slug}\n`);
  console.log(`ok: ${path}, ${words} words, ${external.size} sources`);
}

async function probe(href) {
  let result = "no response";
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await fetch(href, {
        headers: { "user-agent": "Mozilla/5.0 (compatible; link-check)" },
        signal: AbortSignal.timeout(12_000),
      });
      await response.body?.cancel();
      if (response.ok) return "ok";
      result = String(response.status);
      if (response.status === 404 || response.status === 410) return result;
    } catch (error) {
      result = error.cause?.code ?? error.name;
    }
  }
  return result;
}

function report(list) {
  console.error(`Not publishable:\n- ${list.join("\n- ")}`);
}

function fail(list) {
  report(list);
  process.exit(1);
}
