import type { NextConfig } from "next";

// Graduate360 is a client-state demo prototype (Zustand + localStorage).
// Cache Components / Activity-based route retention is intentionally off:
// hidden routes would keep stale simulated state mounted between role switches.
const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Baseline security headers. No CSP yet: framer-motion and Next inline styles would need nonces.
  headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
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
