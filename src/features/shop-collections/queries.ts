import { and, asc, eq } from "drizzle-orm";
import { db, shopCollections } from "@/server/db";

export interface ShopCollectionRecord {
  id: string;
  slug: string;
  name: string;
  nameBn: string;
  descriptionBn: string;
  status: "draft" | "published";
  showInNav: boolean;
  navLabel: string;
  navOrder: number;
  heroImageUrl: string;
  seoTitle: string;
  seoDescription: string;
  productIds: string[];
  createdAt: Date;
  updatedAt: Date;
}

function hydrate(row: typeof shopCollections.$inferSelect): ShopCollectionRecord {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    nameBn: row.nameBn || row.name,
    descriptionBn: row.descriptionBn ?? "",
    status: row.status === "published" ? "published" : "draft",
    showInNav: Boolean(row.showInNav),
    navLabel: row.navLabel || row.nameBn || row.name,
    navOrder: row.navOrder ?? 100,
    heroImageUrl: row.heroImageUrl ?? "",
    seoTitle: row.seoTitle ?? "",
    seoDescription: row.seoDescription ?? "",
    productIds: row.productIds ?? [],
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function isMissingRelationError(err: unknown): boolean {
  const cause = err as { code?: string; cause?: { code?: string }; message?: string };
  const code = cause?.code ?? cause?.cause?.code;
  const message = String(cause?.message ?? cause?.cause ?? err);
  return code === "42P01" || message.includes('relation "shop_collections" does not exist');
}

export async function listShopCollections(): Promise<ShopCollectionRecord[]> {
  try {
    const rows = await db
      .select()
      .from(shopCollections)
      .orderBy(asc(shopCollections.navOrder), asc(shopCollections.name));
    return rows.map(hydrate);
  } catch (err) {
    if (isMissingRelationError(err)) {
      console.warn(
        "[shop-collections] Table missing — run: npx drizzle-kit migrate"
      );
      return [];
    }
    throw err;
  }
}

export async function getShopCollectionBySlug(
  slug: string,
  opts?: { includeDraft?: boolean }
): Promise<ShopCollectionRecord | null> {
  const [row] = await db
    .select()
    .from(shopCollections)
    .where(eq(shopCollections.slug, slug))
    .limit(1);
  if (!row) return null;
  if (!opts?.includeDraft && row.status !== "published") return null;
  return hydrate(row);
}

export async function getShopCollectionById(id: string): Promise<ShopCollectionRecord | null> {
  const [row] = await db
    .select()
    .from(shopCollections)
    .where(eq(shopCollections.id, id))
    .limit(1);
  return row ? hydrate(row) : null;
}

export async function listPublishedNavCollections(): Promise<
  Pick<ShopCollectionRecord, "slug" | "navLabel" | "nameBn" | "navOrder">[]
> {
  try {
    const rows = await db
      .select({
        slug: shopCollections.slug,
        navLabel: shopCollections.navLabel,
        nameBn: shopCollections.nameBn,
        name: shopCollections.name,
        navOrder: shopCollections.navOrder,
      })
      .from(shopCollections)
      .where(
        and(eq(shopCollections.status, "published"), eq(shopCollections.showInNav, true))
      )
      .orderBy(asc(shopCollections.navOrder), asc(shopCollections.name));

    return rows.map((r) => ({
      slug: r.slug,
      navLabel: r.navLabel || r.nameBn || r.name,
      nameBn: r.nameBn || r.name,
      navOrder: r.navOrder,
    }));
  } catch {
    return [];
  }
}

export async function listPublishedCollectionsForSitemap(): Promise<
  { slug: string; updatedAt: Date }[]
> {
  try {
    return await db
      .select({ slug: shopCollections.slug, updatedAt: shopCollections.updatedAt })
      .from(shopCollections)
      .where(eq(shopCollections.status, "published"));
  } catch {
    return [];
  }
}
