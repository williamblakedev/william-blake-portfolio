import { createHash } from "node:crypto";

// What a page may load and run. Each inline script is named by its hash, so an injected one doesn't run.
// Hashes rather than nonces: a nonce has to be new for every visit, so no page could be served ready-made.

/** The inline scripts in a page, by hash. Data (JSON-LD) never runs, so it isn't listed. */
function hashes(html) {
  const found = new Set();
  for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    if (/\ssrc=/.test(attributes) || /type="application\/ld\+json"/.test(attributes)) continue;
    // Browsers hash the script as they read it, with every line ending as \n.
    found.add(`'sha256-${createHash("sha256").update(code.replace(/\r\n?/g, "\n")).digest("base64")}'`);
  }
  return [...found];
}

/** @param {string} html @param {{ connect?: string[] }} [also] */
export function policy(html, { connect = [] } = {}) {
  return [
    "default-src 'self'",
    `script-src 'self' ${hashes(html).join(" ")}`.trim(),
    // React writes style attributes, which can't be hashed.
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    `connect-src ${["'self'", ...connect].join(" ")}`,
    "frame-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join("; ");
}
