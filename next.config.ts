import type { NextConfig } from "next";

// Every page in FirstCut depends on the visitor's workspace cookie, so we keep
// the classic "dynamic by default" rendering and leave Cache Components off.
const nextConfig: NextConfig = {
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  // These packages read files at runtime; let Node load them instead of bundling.
  serverExternalPackages: ["mammoth", "unpdf"],
};

export default nextConfig;
