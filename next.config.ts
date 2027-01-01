import { readFileSync } from "node:fs";
import type { NextConfig } from "next";
import { policy } from "./src/lib/csp.mjs";

/** The demos are plain files, so their policy goes in a header. The pages Next builds get theirs from scripts/csp.mjs. */
const demo = (path: string, connect?: string[]) =>
  [path, `${path}/index.html`].map((source) => ({
    source,
    headers: [{ key: "Content-Security-Policy", value: `${policy(readFileSync(`public${path}/index.html`, "utf8"), { connect })}; frame-ancestors 'self'` }],
  }));

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75],
  },
  poweredByHeader: false,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          // Kept apart from other sites' windows, and loads nothing from elsewhere that hasn't agreed to it. On files too, as a PDF in a frame needs it.
          { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
          { key: "Cross-Origin-Embedder-Policy", value: "require-corp" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
      // Pages only: other sites and readers may show the pictures.
      { source: "/((?!api/|_next/|.*\\.|.*opengraph-image|.*twitter-image).*)", headers: [{ key: "Cross-Origin-Resource-Policy", value: "same-origin" }] },
      ...demo("/isncsci"),
      // Uploads are read by its own server, and the page pictures it sends back are data: addresses the page fetches.
      ...demo("/clinx", ["data:", "https://clinx-live-982829180733.us-west1.run.app"]),
      // People searching should land on the site, not on Google's old copy of the CV.
      { source: "/William-Blake-CV.pdf", headers: [{ key: "X-Robots-Tag", value: "noindex" }] },
    ];
  },
  // Self-contained pages, each built from demo/ in its own repo: isncsci-mcp and Clinx. A visit gets the file itself.
  // The router's own requests (they carry an rsc header) get the page in src/app, which opens it without a reload.
  async rewrites() {
    const visit = (path: string) => ({ source: path, destination: `${path}/index.html`, missing: [{ type: "header" as const, key: "rsc" }] });
    return { beforeFiles: [visit("/isncsci"), visit("/clinx")], afterFiles: [], fallback: [] };
  },
  // One canonical host for search engines: www → apex.
  async redirects() {
    return [
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.williamblake.dev" }],
        destination: "https://williamblake.dev/:path*",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
