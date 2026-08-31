import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  serverExternalPackages: ["pdf-to-img", "pdfjs-dist", "sharp"],
  experimental: {
    serverActions: {
      // Server Actions default to a 1MB body limit; the logo upload action
      // enforces its own 5MB cap, so leave headroom above that here.
      bodySizeLimit: "6mb",
    },
  },
};

export default nextConfig;
