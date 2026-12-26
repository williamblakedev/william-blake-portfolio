import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75],
  },
  // A self-contained page, built from demo/ in the isncsci-mcp repo.
  async rewrites() {
    return [{ source: "/isncsci", destination: "/isncsci/index.html" }];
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
