import { createHash } from "node:crypto";

// What a page may load and run. Each inline script is named by its hash, so an injected one doesn't run.
// Hashes rather than nonces: a nonce has to be new for every visit, so no page could be served ready-made.

// Browsers hash the text as they read it, with every line ending as \n.
const hash = (/** @type {string} */ text) => `'sha256-${createHash("sha256").update(text.replace(/\r\n?/g, "\n")).digest("base64")}'`;

/** The inline scripts in a page, by hash. Data (JSON-LD) never runs, so it isn't listed. @param {string} html */
function scripts(html) {
  const found = new Set();
  for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\ssrc=/.test(attributes) || /type="application\/ld\+json"/.test(attributes)) continue;
    found.add(hash(code));
  }
  return [...found];
}

const ENTITIES = { amp: "&", quot: '"', "#x27": "'", "#39": "'", lt: "<", gt: ">" };

/** The <style> blocks and style attributes a page arrives with. Styles set by script later are always allowed. @param {string} html */
function styles(html) {
  const markup = html.replace(/<script\b[\s\S]*?<\/script>/g, "");
  const blocks = [...markup.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)].map(([, css]) => hash(css));
  const attributes = [...markup.replace(/<style\b[\s\S]*?<\/style>/g, "").matchAll(/<[a-z][^>]*?\sstyle="([^"]*)"/gi)].map(([, css]) =>
    hash(css.replace(/&(amp|quot|#x27|#39|lt|gt);/g, (_, name) => ENTITIES[/** @type {keyof typeof ENTITIES} */ (name)])),
  );
  // Without 'unsafe-hashes' a hash only counts for blocks. Despite the name, it allows nothing but these exact attributes.
  return [...new Set([...blocks, ...(attributes.length ? ["'unsafe-hashes'"] : []), ...attributes])];
}

/** @param {string} html @param {{ connect?: string[], also?: string }} [extra] `also` is markup that may be added later. */
export function policy(html, { connect = [], also = "" } = {}) {
  return [
    // Anything not listed below is refused.
    "default-src 'none'",
    ["script-src 'self'", ...scripts(html)].join(" "),
    ["style-src 'self'", ...styles(html + also)].join(" "),
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${["'self'", ...connect].join(" ")}`,
    "frame-src 'self' blob:",
    "media-src 'self'",
    "manifest-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
