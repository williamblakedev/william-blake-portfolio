import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    formats: ["image/avif", "image/webp"],
    qualities: [75],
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
