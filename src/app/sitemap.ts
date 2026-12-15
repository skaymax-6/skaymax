import type { MetadataRoute } from "next";
import { and, eq } from "drizzle-orm";
import { listPublishedCollectionsForSitemap } from "@/features/shop-collections/queries";
import { db, landingPages, products } from "@/server/db";
import referenceCatalog from "@/server/db/reference-catalog.json";

export function getSiteUrl(): string {
  const raw = process.env.SITE_URL?.trim();
  if (!raw) return "http://localhost:3000";
  return raw.replace(/\/+$/, "");
}

export function buildStaticSitemapPaths(): string[] {
  return [
    "/",
    "/new-arrivals",
    "/products",
    "/about",
    "/contact",
    "/refund-policy",
    "/privacy-policy",
    "/terms",
    "/track",
  ];
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = getSiteUrl();
  const now = new Date();

  const staticEntries: MetadataRoute.Sitemap = buildStaticSitemapPaths().map((route) => ({
    url: `${baseUrl}${route}`,
    lastModified: now,
    changeFrequency: route === "/" || route === "/products" ? "daily" : "monthly",
    priority: route === "/" ? 1 : route === "/products" ? 0.9 : 0.6,
  }));

  let productSlugs: string[] = [];
  try {
    const rows = await db
      .select({ slug: products.slug })
      .from(products)
      .where(and(eq(products.isActive, true), eq(products.isLandingOnly, false)));
    productSlugs = rows.map((r) => r.slug);
  } catch {
    productSlugs = referenceCatalog.products.map((p) => p.slug);
  }

  const productEntries: MetadataRoute.Sitemap = productSlugs.map((slug) => ({
    url: `${baseUrl}/products/${slug}`,
    lastModified: now,
    changeFrequency: "weekly",
    priority: 0.8,
  }));

  let landingEntries: MetadataRoute.Sitemap = [];
  try {
    const lpRows = await db
      .select({
        slug: landingPages.slug,
        updatedAt: landingPages.updatedAt,
        content: landingPages.content,
      })
      .from(landingPages)
      .where(eq(landingPages.status, "published"));
    landingEntries = lpRows.map((row) => {
      const content =
        typeof row.content === "object" && row.content !== null
          ? (row.content as { heroImageUrl?: string; secondaryImageUrl?: string })
          : {};
      const images = [content.heroImageUrl, content.secondaryImageUrl]
        .filter((u): u is string => Boolean(u && u.trim()))
        .map((u) => (u.startsWith("http") ? u : `${baseUrl}${u.startsWith("/") ? "" : "/"}${u}`));
      return {
        url: `${baseUrl}/lp/${row.slug}`,
        lastModified: row.updatedAt,
        changeFrequency: "daily" as const,
        priority: 0.9,
        ...(images.length > 0 ? { images } : {}),
      };
    });
  } catch {
    landingEntries = [];
  }

  let collectionEntries: MetadataRoute.Sitemap = [];
  try {
    const collectionRows = await listPublishedCollectionsForSitemap();
    collectionEntries = collectionRows.map((row) => ({
      url: `${baseUrl}/c/${row.slug}`,
      lastModified: row.updatedAt,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    }));
  } catch {
    collectionEntries = [];
  }

  return [...staticEntries, ...productEntries, ...landingEntries, ...collectionEntries];
}
