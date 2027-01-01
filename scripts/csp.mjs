// After `next build`: puts each ready-made page's own Content Security Policy at the top of its <head>.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { policy } from "../src/lib/csp.mjs";

const root = ".next/server/app";
let done = 0;
for (const entry of await readdir(root, { recursive: true })) {
  if (!entry.endsWith(".html")) continue;
  const file = join(root, entry);
  const html = await readFile(file, "utf8");
  if (html.includes('http-equiv="Content-Security-Policy"')) continue;
  const head = html.indexOf("<head>");
  if (head < 0) throw new Error(`${entry} has no <head>`);
  const at = head + "<head>".length;
  // Straight after the charset, which has to be in the first 1024 bytes.
  const charset = html.slice(at).match(/^<meta charSet="utf-8"\/>/i)?.[0].length ?? 0;
  await writeFile(file, `${html.slice(0, at + charset)}<meta http-equiv="Content-Security-Policy" content="${policy(html)}"/>${html.slice(at + charset)}`);
  done++;
}
if (!done) throw new Error("No pages found to protect");
console.log(`Content Security Policy written into ${done} pages`);
