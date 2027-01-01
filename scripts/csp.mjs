// After `next build`: puts each ready-made page's own Content Security Policy at the top of its <head>,
// and each script's hash on its tag, so a changed file doesn't run. (Next's own option for that is experimental and misses some.)
import { createHash } from "node:crypto";
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { basename, join } from "node:path";
import { policy } from "../src/lib/csp.mjs";

// On Vercel, its own step inside `next build` has already moved the pages to .next/output.
const roots = [".next/server/app", ".next/output"].filter((root) => existsSync(root));
// The demos are copied there too. Theirs is a header (next.config.ts).
const DEMOS = /(^|[\\/])(clinx|isncsci)[\\/]index\.html$/;
let done = 0;

// Where the built scripts are, by name. The names come from their contents, so they're unique.
const files = new Map();
for (const root of [".next/static", ".next/output/static/_next"].filter((root) => existsSync(root)))
  for (const entry of await readdir(root, { recursive: true })) if (entry.endsWith(".js")) files.set(basename(entry), join(root, entry));
const hashed = new Map();
async function integrity(src) {
  if (!hashed.has(src)) {
    const file = files.get(basename(src.split("?")[0]));
    if (!file) throw new Error(`Can't find ${src} to hash it`);
    hashed.set(src, `sha384-${createHash("sha384").update(await readFile(file)).digest("base64")}`);
  }
  return hashed.get(src);
}
async function withIntegrity(html) {
  // Preloads too: without the same hash, the browser throws the preloaded copy away.
  const tags = new Set([...html.matchAll(/<script src="\/_next\/[^>]*>|<link [^>]*as="script"[^>]*>/g)].map(([tag]) => tag));
  for (const tag of tags) if (!tag.includes(" integrity=")) html = html.replaceAll(tag, tag.replace(/(?:src|href)="([^"]*)"/, `$& integrity="${await integrity(tag.match(/(?:src|href)="([^"]*)"/)[1])}"`));
  return html;
}

const all = (await Promise.all(roots.map(async (root) => (await readdir(root, { recursive: true })).map((entry) => join(root, entry))))).flat();
// If a page crashes, Next draws this one's contents into it, styles included.
const crash = all.find((file) => /_global-error[^\\/]*\.html$/.test(file));
const also = crash ? (await readFile(crash, "utf8")).match(/<style\b[^>]*>[\s\S]*?<\/style>/g)?.join("") : "";
for (const file of all) {
  if (!file.endsWith(".html") || DEMOS.test(file)) continue;
  const html = await withIntegrity(await readFile(file, "utf8"));
  if (html.includes('http-equiv="Content-Security-Policy"')) continue;
  const head = html.indexOf("<head>");
  if (head < 0) throw new Error(`${file} has no <head>`);
  const at = head + "<head>".length;
  // Straight after the charset, which has to be in the first 1024 bytes.
  const charset = html.slice(at).match(/^<meta charSet="utf-8"\/>/i)?.[0].length ?? 0;
  await writeFile(file, `${html.slice(0, at + charset)}<meta http-equiv="Content-Security-Policy" content="${policy(html, { also })}"/>${html.slice(at + charset)}`);
  done++;
}
if (!done) throw new Error("No pages found to protect");
console.log(`Content Security Policy written into ${done} pages, with ${hashed.size} scripts hashed`);
