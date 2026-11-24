import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "X-Built-With",
            value: "Next.js + Obsidian Editorial",
          },
          {
            key: "X-Developer-Status",
            value: "Open-to-Hard-Problems",
          },
          {
            key: "X-Console-Hint",
            value: "Open DevTools Console and run window.__harsh.help()",
          },
        ],
      },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
