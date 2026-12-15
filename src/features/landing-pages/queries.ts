import { desc, eq } from "drizzle-orm";
import { db, landingPages } from "@/server/db";
import {
  defaultLandingContent,
  landingPageContentSchema,
  type LandingPageContent,
  type LandingTemplate,
} from "./schema";

const LANDING_TEMPLATES_SET = new Set([
  "editorial",
  "campaign",
  "spotlight",
  "collection",
  "convert",
]);

export interface LandingPageRecord {
  id: string;
  slug: string;
  name: string;
  template: LandingTemplate;
  status: "draft" | "published";
  seoTitle: string;
  seoDescription: string;
  productIds: string[];
  content: LandingPageContent;
  createdAt: string;
  updatedAt: string;
}

function hydrate(row: typeof landingPages.$inferSelect): LandingPageRecord {
  const template = (
    LANDING_TEMPLATES_SET.has(row.template) ? row.template : "editorial"
  ) as LandingTemplate;
  const merged = landingPageContentSchema.safeParse({
    ...defaultLandingContent(row.name, template),
    ...(typeof row.content === "object" && row.content !== null ? row.content : {}),
  });
  const content = merged.success
    ? merged.data
    : defaultLandingContent(row.name, template);
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    template,
    status: row.status === "published" ? "published" : "draft",
    seoTitle: row.seoTitle,
    seoDescription: row.seoDescription,
    productIds: row.productIds ?? [],
    content,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listLandingPages(): Promise<LandingPageRecord[]> {
  const rows = await db.select().from(landingPages).orderBy(desc(landingPages.updatedAt));
  return rows.map(hydrate);
}

const lpMemoryCache = new Map<string, LandingPageRecord>();

export function invalidateLandingPagePublicCache(slug?: string): void {
  if (slug) lpMemoryCache.delete(slug);
  else lpMemoryCache.clear();
}

export async function getLandingPageBySlug(
  slug: string,
  opts?: { includeDraft?: boolean }
): Promise<LandingPageRecord | null> {
  const includeDraft = Boolean(opts?.includeDraft);
  if (!includeDraft) {
    const hit = lpMemoryCache.get(slug);
    if (hit) return hit;
  }

  const [row] = await db.select().from(landingPages).where(eq(landingPages.slug, slug)).limit(1);
  if (!row) return null;
  if (!includeDraft && row.status !== "published") return null;
  const record = hydrate(row);
  if (!includeDraft) {
    lpMemoryCache.set(slug, record);
  }
  return record;
}

export async function getLandingPageById(id: string): Promise<LandingPageRecord | null> {
  const [row] = await db.select().from(landingPages).where(eq(landingPages.id, id)).limit(1);
  return row ? hydrate(row) : null;
}

