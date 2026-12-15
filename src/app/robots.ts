import type { MetadataRoute } from "next";
import { getSiteUrl } from "./sitemap";

const AI_BOTS = [
  "GPTBot",
  "ChatGPT-User",
  "Google-Extended",
  "GoogleOther",
  "ClaudeBot",
  "Anthropic-AI",
  "PerplexityBot",
  "Bytespider",
  "CCBot",
  "meta-externalagent",
  "FacebookBot",
] as const;

export default function robots(): MetadataRoute.Robots {
  const baseUrl = getSiteUrl();
  const disallowPrivate = ["/admin", "/api/", "/cart", "/checkout", "/account"];

  return {
    rules: [
      {
        userAgent: "*",
        allow: ["/", "/lp/", "/products/", "/c/", "/llms.txt", "/llms-full.txt"],
        disallow: disallowPrivate,
      },
      ...AI_BOTS.map((userAgent) => ({
        userAgent,
        allow: ["/", "/lp/", "/products/", "/c/", "/llms.txt", "/llms-full.txt", "/sitemap.xml"],
        disallow: disallowPrivate,
      })),
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
    host: baseUrl,
  };
}
