import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import { eq, sql } from "drizzle-orm";
import { PRODUCT_SIZES } from "../../lib/config/business";
import { INITIAL_STOREFRONT_CMS_SEED } from "../../features/cms/schema";
import { categories, db, getPool, productImages, products, siteSettings, variants } from "./index";

interface ExtractedImageInfo {
  webp: string | null;
  avif: string | null;
  fallback?: string;
}

interface ExtractedProduct {
  key: string;
  slug: string;
  categorySlug: "panjabi" | "emirati-thobe";
  nameBn: string;
  descriptionBn: string;
  price: number;
  outOfStock: boolean;
  colorTags: string[];
  searchKeywords: string;
  images: {
    card: ExtractedImageInfo;
    full: ExtractedImageInfo;
  };
}

interface ReferenceCatalog {
  products: ExtractedProduct[];
}

function resolveDefaultStock(): number {
  const raw = process.env.SEED_DEFAULT_STOCK;
  if (raw !== undefined && raw !== "") {
    const parsed = Number(raw);
    if (Number.isInteger(parsed) && parsed >= 0) {
      return parsed;
    }
  }
  console.warn(
    "[Seed] SEED_DEFAULT_STOCK not set; using 10 per in-stock size for development only. Set real counts in Admin > Products before launch."
  );
  return 10;
}

export async function seedCatalog() {
  const manifestPath = path.join(process.cwd(), "src", "server", "db", "reference-catalog.json");
  if (!fs.existsSync(manifestPath)) {
    throw new Error(
      `Missing ${manifestPath}. Run "node scripts/extract-assets.mjs" before seeding.`
    );
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as ReferenceCatalog;
  const defaultStock = resolveDefaultStock();

  await db.transaction(async (tx) => {
    const categorySeed = [
      { slug: "panjabi", nameBn: "পাঞ্জাবি" },
      { slug: "emirati-thobe", nameBn: "ইমিরাতি থোব" },
    ];

    const categoryIdBySlug = new Map<string, number>();
    for (const cat of categorySeed) {
      const [row] = await tx
        .insert(categories)
        .values(cat)
        .onConflictDoUpdate({
          target: categories.slug,
          set: { nameBn: cat.nameBn },
        })
        .returning({ id: categories.id, slug: categories.slug });
      categoryIdBySlug.set(row.slug, row.id);
    }

    for (const item of manifest.products) {
      const categoryId = categoryIdBySlug.get(item.categorySlug);
      if (!categoryId) {
        throw new Error(`Unknown categorySlug ${item.categorySlug} for ${item.key}`);
      }

      const [productRow] = await tx
        .insert(products)
        .values({
          categoryId,
          referenceKey: item.key,
          slug: item.slug,
          nameBn: item.nameBn,
          descriptionBn: item.descriptionBn,
          price: item.price,
          colorTags: item.colorTags,
          searchKeywords: item.searchKeywords,
          isActive: true,
        })
        .onConflictDoUpdate({
          target: products.slug,
          set: {
            categoryId,
            referenceKey: item.key,
            nameBn: item.nameBn,
            descriptionBn: item.descriptionBn,
            price: item.price,
            colorTags: item.colorTags,
            searchKeywords: item.searchKeywords,
            isActive: true,
          },
        })
        .returning({ id: products.id });

      await tx.delete(productImages).where(eq(productImages.productId, productRow.id));

      const fullUrl = item.images.full.webp ?? item.images.full.fallback;
      const cardUrl = item.images.card.webp ?? item.images.card.fallback;
      if (!fullUrl || !cardUrl) {
        throw new Error(`Missing extracted image URL for product ${item.key}`);
      }

      const suffix = item.categorySlug === "panjabi" ? " পাঞ্জাবি" : "";
      await tx.insert(productImages).values([
        {
          productId: productRow.id,
          url: fullUrl,
          altBn: `${item.nameBn}${suffix} বিস্তারিত`,
          kind: "full",
          position: 0,
        },
        {
          productId: productRow.id,
          url: cardUrl,
          altBn: `${item.nameBn}${suffix}`,
          kind: "card",
          position: 1,
        },
      ]);

      const stockForProduct = item.outOfStock ? 0 : defaultStock;
      for (const size of PRODUCT_SIZES) {
        const sku = `SKX-${item.key.toUpperCase()}-${size}`;
        await tx
          .insert(variants)
          .values({
            productId: productRow.id,
            size,
            sku,
            stock: stockForProduct,
          })
          .onConflictDoUpdate({
            target: [variants.productId, variants.size],
            set: {
              sku,
              stock: sql`excluded.stock`,
            },
          });
      }
    }

    await tx
      .insert(siteSettings)
      .values({
        key: "storefront",
        value: INITIAL_STOREFRONT_CMS_SEED,
      })
      .onConflictDoNothing();
  });

  console.info(`Seeded 2 categories, ${manifest.products.length} products (44 variants), and storefront CMS.`);
}

if (require.main === module) {
  seedCatalog()
    .then(async () => {
      await getPool().end();
    })
    .catch(async (err) => {
      console.error("[Seed] Failed:", err);
      await getPool().end();
      process.exit(1);
    });
}
