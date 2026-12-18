import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

// Headers every response carries. No Content-Security-Policy yet: the browser uploads straight to FileNest (another origin),
// so a policy needs that origin and a test pass first.
const securityHeaders = [
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // The microphone is allowed for this app's own pages only (the consultation scribe); camera, location and payment stay off.
  { key: "Permissions-Policy", value: "camera=(), microphone=(self), geolocation=(), payment=()" },
  // Ignored over plain http, so harmless in development.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  reactCompiler: true,
  poweredByHeader: false,
  // A self-contained server (`.next/standalone`) for Docker and VPS deployment. Off by default: Vercel builds its own way, and on
  // Windows the copy step needs symlink rights. The Dockerfile sets BUILD_STANDALONE=1.
  output: process.env.BUILD_STANDALONE === "1" ? "standalone" : undefined,
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
  // authInterrupts: forbidden() / unauthorized() with their screens. globalNotFound: 404 page for URLs that match no route.
  experimental: { authInterrupts: true, globalNotFound: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin();

export default withNextIntl(nextConfig);
