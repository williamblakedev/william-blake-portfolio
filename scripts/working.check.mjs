// node scripts/working.check.mjs <baseUrl> : every claim is on the served home page in its own words, with its mark straight after it and one card, in order.
import { working } from "../src/content/working.ts";

const base = process.argv[2] ?? "http://localhost:3000";
const res = await fetch(new URL("/", base));
if (!res.ok) throw new Error(`${base} answered ${res.status}`);
const html = await res.text();
const plain = (s) =>
  s
    .replace(/&#x27;|&#39;|&rsquo;|[‘’]/g, "'")
    .replace(/&quot;|[“”]/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
// The card repeats its claim, and so does the data sent for React. Without those, only the page's own words are left.
const own = html
  .replace(/<script[\s\S]*?<\/script>/g, "")
  .replace(/<p class="wk-claim">[\s\S]*?<\/p>/g, "")
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/<button[^>]* id="wk-mark-([^"]+)"[^>]*>[\s\S]*?<\/button>/g, "[[$1]]")
  .replace(/<[^>]*>/g, " ");
const text = plain(own);
const wrong = [];
for (const w of working) {
  if (!text.includes(`${plain(w.claim)}[[${w.id}]]`)) wrong.push(`${w.id}: the page doesn't have this claim with its mark straight after it`);
  for (const id of [`wk-mark-${w.id}`, `wk-${w.id}`]) {
    const n = html.split(` id="${id}"`).length - 1;
    if (n !== 1) wrong.push(`${w.id}: ${n} of #${id}, want 1`);
  }
}
const order = [...html.matchAll(/ id="wk-mark-([^"]+)"/g)].map((m) => m[1]);
if (order.join() !== working.map((w) => w.id).join()) wrong.push(`marks come in the order ${order.join(", ")}`);
console.log(wrong.length ? wrong.join("\n") : `${working.length} claims, all on the page with their working`);
process.exitCode = wrong.length ? 1 : 0;
