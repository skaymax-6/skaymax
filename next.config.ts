import type { NextConfig } from "next";

function buildImageRemotePatterns(): NonNullable<NextConfig["images"]>["remotePatterns"] {
  const patterns: NonNullable<NextConfig["images"]>["remotePatterns"] = [
    { protocol: "https", hostname: "**.r2.dev" },
    { protocol: "https", hostname: "**.r2.cloudflarestorage.com" },
  ];

  const customPublicUrls = [
    process.env.R2_PUBLIC_URL?.trim(),
    process.env.STORAGE_PUBLIC_URL?.trim(),
  ].filter(Boolean) as string[];

  for (const rawUrl of customPublicUrls) {
    try {
      const parsed = new URL(rawUrl);
      if (parsed.hostname && (parsed.protocol === "https:" || parsed.protocol === "http:")) {
        patterns.push({
          protocol: parsed.protocol.replace(":", "") as "https" | "http",
          hostname: parsed.hostname,
        });
      }
    } catch {
      // Ignore malformed env URL
    }
  }

  return patterns;
}

/**
 * Production CSP for SkayMax.
 *
 * unsafe-inline: Next.js + GTM/Meta/TikTok snippets inject inline scripts; per-request
 * nonces are impractical with cacheComponents / Partial Prerender.
 * unsafe-eval: required by GTM Custom JavaScript variables; do not remove unless those
 * tags are retired.
 *
 * Meta Pixel:
 * - script: connect.facebook.net
 * - config fetch: connect.facebook.net (connect-src)
 * - events: www.facebook.com/tr via img + fetch/beacon
 * - large payloads: hidden form POST to www.facebook.com (form-action + frame-src)
 * - Conversions API Gateway / openbridge: pixel POSTs a server-copy of each event to
 *   a per-pixel Cloud Run host (*.a.run.app) with fallback on *.conversionsapigateway.com
 *   (and AWS *.on.aws on some pixels). These are connect-src only.
 * - GTM Meta CAPI tag loads param builder from jsDelivr, with unpkg fallback.
 *   Script paths are limited to that package; the whole CDNs are not opened.
 * graph.facebook.com is server-side CAPI only and must not be added to browser CSP.
 */
const SCRIPT_HOSTS = [
  "'self'",
  "'unsafe-inline'",
  "'unsafe-eval'",
  "https://www.googletagmanager.com",
  "https://www.google-analytics.com",
  "https://connect.facebook.net",
  "https://analytics.tiktok.com",
  "https://cdn.jsdelivr.net/npm/meta-capi-param-builder-clientjs/",
  "https://unpkg.com/meta-capi-param-builder-clientjs/",
].join(" ");

const CSP_DIRECTIVES = [
  "default-src 'self'",
  `script-src ${SCRIPT_HOSTS}`,
  `script-src-elem ${SCRIPT_HOSTS}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://www.facebook.com https://connect.facebook.net https://analytics.tiktok.com https:",
  "media-src 'self' blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://www.googletagmanager.com https://www.google-analytics.com https://*.google-analytics.com https://analytics.google.com https://*.analytics.google.com https://region1.google-analytics.com https://www.google.com https://www.facebook.com https://connect.facebook.net https://*.a.run.app https://*.conversionsapigateway.com https://conversionsapigateway.com https://*.on.aws https://analytics.tiktok.com https://business-api.tiktok.com",
  "frame-src 'self' https://www.googletagmanager.com https://www.facebook.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "child-src 'self' https://www.googletagmanager.com https://www.facebook.com https://www.youtube.com https://www.youtube-nocookie.com https://player.vimeo.com",
  "object-src 'none'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self' https://www.facebook.com",
].join("; ");

const nextConfig: NextConfig = {
  ...(process.env.NEXT_STANDALONE === "1" ? { output: "standalone" as const } : {}),
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    formats: ["image/avif", "image/webp"],
    minimumCacheTTL: 60 * 60 * 24,
    remotePatterns: buildImageRemotePatterns(),
  },
  experimental: {
    turbopackPluginRuntimeStrategy: "forceWorkerThreads",
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
          {
            key: "Strict-Transport-Security",
            value: "max-age=31536000; includeSubDomains",
          },
          { key: "Content-Security-Policy", value: CSP_DIRECTIVES },
        ],
      },
    ];
  },
};

export default nextConfig;
