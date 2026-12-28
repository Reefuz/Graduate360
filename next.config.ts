import type { NextConfig } from "next";

// Graduate360 is a client-state demo prototype (Zustand + localStorage).
// Cache Components / Activity-based route retention is intentionally off:
// hidden routes would keep stale simulated state mounted between role switches.
const nextConfig: NextConfig = {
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
