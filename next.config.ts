import type { NextConfig } from "next";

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
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
        ],
      },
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
