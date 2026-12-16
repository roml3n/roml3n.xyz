// next.config.ts
import type { NextConfig } from "next";
import path from "path";

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },
  images: {
    // AVIF first (typically 20–30% smaller than WebP); browsers that can't
    // decode it get WebP. Each new size is a little slower to generate the
    // first time, then cached.
    formats: ["image/avif", "image/webp"],
  },
  // The two Waya case studies were merged into one; Tucheze was retired.
  async redirects() {
    return [
      { source: "/work/waya-ssn", destination: "/work/waya", permanent: true },
      { source: "/work/waya-business", destination: "/work/waya", permanent: true },
      { source: "/work/tucheze", destination: "/work", permanent: true },
      { source: "/writing", destination: "/notes", permanent: true },
    ];
  },
  // Static case study prototypes live in public/prototypes; serve their index pages.
  async rewrites() {
    return [{ source: "/prototypes/pawa", destination: "/prototypes/pawa/index.html" }];
  },
};

export default nextConfig;
