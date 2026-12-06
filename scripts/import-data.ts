import "dotenv/config";
import fs from "node:fs";
import path from "node:path";
import {
  categories,
  db,
  getPool,
  productImages,
  products,
  siteSettings,
  variants,
} from "../src/server/db";
import { seedCatalog } from "../src/server/db/seed";

async function importSnapshot() {
  const snapPath = path.join(process.cwd(), "backups", "skaymax-snapshot.json");
  if (!fs.existsSync(snapPath)) {
    console.info("No backups/skaymax-snapshot.json found; running standard catalog + CMS seed...");
    await seedCatalog();
    return;
  }

  const snap = JSON.parse(fs.readFileSync(snapPath, "utf8")) as {
    categories?: Array<{ id: number; slug: string; nameBn: string }>;
    products?: Array<{
      id: string;
      categoryId: number;
      referenceKey: string | null;
      slug: string;
      nameBn: string;
      descriptionBn: string | null;
      price: number;
      colorTags: string[];
      searchKeywords: string;
      isNewArrival: boolean;
      isFeatured: boolean;
      showInHero: boolean;
      isActive: boolean;
      createdAt: string;
    }>;
    productImages?: Array<{
      productId: string;
      url: string;
      altBn: string | null;
      kind: string;
      position: number;
    }>;
    variants?: Array<{
      id: string;
      productId: string;
      size: string;
      sku: string;
      stock: number;
    }>;
    siteSettings?: Array<{
      key: string;
      value: unknown;
      updatedAt: string;
    }>;
  };

  await db.transaction(async (tx) => {
    const catIdByOldId = new Map<number, number>();
    for (const c of snap.categories ?? []) {
      const [row] = await tx
        .insert(categories)
        .values({ slug: c.slug, nameBn: c.nameBn })
        .onConflictDoUpdate({
          target: categories.slug,
          set: { nameBn: c.nameBn },
        })
        .returning({ id: categories.id });
      catIdByOldId.set(c.id, row.id);
    }

    const prodIdByOldId = new Map<string, string>();
    for (const p of snap.products ?? []) {
      const resolvedCatId = catIdByOldId.get(p.categoryId);
      if (!resolvedCatId) continue;
      const [row] = await tx
        .insert(products)
        .values({
          id: p.id,
          categoryId: resolvedCatId,
          referenceKey: p.referenceKey,
          slug: p.slug,
          nameBn: p.nameBn,
          descriptionBn: p.descriptionBn,
          price: p.price,
          colorTags: p.colorTags,
          searchKeywords: p.searchKeywords,
          isNewArrival: p.isNewArrival ?? true,
          isFeatured: p.isFeatured ?? false,
          showInHero: p.showInHero ?? true,
          isActive: p.isActive ?? true,
        })
        .onConflictDoUpdate({
          target: products.slug,
          set: {
            nameBn: p.nameBn,
            descriptionBn: p.descriptionBn,
            price: p.price,
            colorTags: p.colorTags,
            searchKeywords: p.searchKeywords,
            isNewArrival: p.isNewArrival ?? true,
            isFeatured: p.isFeatured ?? false,
            showInHero: p.showInHero ?? true,
            isActive: p.isActive ?? true,
          },
        })
        .returning({ id: products.id });
      prodIdByOldId.set(p.id, row.id);
    }

    const prodImagesByProd = new Map<string, NonNullable<typeof snap.productImages>>();
    for (const img of snap.productImages ?? []) {
      const arr = prodImagesByProd.get(img.productId) ?? [];
      arr.push(img);
      prodImagesByProd.set(img.productId, arr);
    }
    for (const [oldPid, imgs] of prodImagesByProd) {
      const pid = prodIdByOldId.get(oldPid);
      if (!pid || imgs.length === 0) continue;
      for (const img of imgs) {
        await tx
          .insert(productImages)
          .values({
            productId: pid,
            url: img.url,
            altBn: img.altBn,
            kind: img.kind,
            position: img.position,
          })
          .onConflictDoNothing();
      }
    }

    for (const v of snap.variants ?? []) {
      const pid = prodIdByOldId.get(v.productId);
      if (!pid) continue;
      await tx
        .insert(variants)
        .values({
          id: v.id,
          productId: pid,
          size: v.size,
          sku: v.sku,
          stock: v.stock,
        })
        .onConflictDoUpdate({
          target: [variants.productId, variants.size],
          set: { stock: v.stock, sku: v.sku },
        });
    }

    for (const s of snap.siteSettings ?? []) {
      await tx
        .insert(siteSettings)
        .values({ key: s.key, value: s.value })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value: s.value, updatedAt: new Date() },
        });
    }
  });

  console.info("Imported snapshot data safely into live PostgreSQL database.");
}

importSnapshot()
  .then(async () => {
    await getPool().end();
  })
  .catch(async (err) => {
    console.error("[DB Import] Failed:", err);
    await getPool().end();
    process.exit(1);
  });
