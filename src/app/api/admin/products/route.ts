import { asc, eq } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PRODUCT_SIZES, type ProductSize } from "@/lib/config/business";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { invalidateProductCache } from "@/features/catalog/queries";
import {
  buildProductImageRows,
  orderedGalleryUrlsFromRows,
  uniqueUrlsPreserveOrder,
} from "@/features/catalog/image-order";
import { categories, db, productImages, products, variants } from "@/server/db";

const createProductSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(100)
    .regex(/^[a-z0-9-]+$/, "স্লাগ শুধু ছোট হাতের অক্ষর, সংখ্যা ও হাইফেন হতে হবে।"),
  categorySlug: z.enum(["panjabi", "emirati-thobe"]),
  nameBn: z.string().trim().min(2).max(160),
  descriptionBn: z.string().trim().max(500).optional().default(""),
  price: z.coerce.number().int().positive("দাম অবশ্যই ০ থেকে বেশি হতে হবে।"),
  colorTags: z.array(z.string().trim().min(1)).optional().default([]),
  searchKeywords: z.string().trim().max(300).optional().default(""),
  cardImageUrl: z.string().trim().min(1),
  fullImageUrl: z.string().trim().min(1),
  galleryImages: z.array(z.string().trim().min(1)).max(20).optional().default([]),
  detailGalleryOrder: z.array(z.string().trim().min(1)).max(25).optional(),
  isActive: z.boolean().optional().default(true),
  isNewArrival: z.boolean().optional().default(true),
  isFeatured: z.boolean().optional().default(false),
  showInHero: z.boolean().optional().default(true),
  /** Hidden from main shop — only attachable to ad landing pages. */
  isLandingOnly: z.boolean().optional().default(false),
  stockBySize: z.record(z.enum(PRODUCT_SIZES), z.coerce.number().int().min(0)).optional(),
});

export async function GET() {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const productRows = await db
      .select({
        id: products.id,
        referenceKey: products.referenceKey,
        slug: products.slug,
        categorySlug: categories.slug,
        categoryNameBn: categories.nameBn,
        nameBn: products.nameBn,
        descriptionBn: products.descriptionBn,
        price: products.price,
        colorTags: products.colorTags,
        searchKeywords: products.searchKeywords,
        isNewArrival: products.isNewArrival,
        isFeatured: products.isFeatured,
        showInHero: products.showInHero,
        isLandingOnly: products.isLandingOnly,
        isActive: products.isActive,
        createdAt: products.createdAt,
      })
      .from(products)
      .innerJoin(categories, eq(products.categoryId, categories.id))
      .orderBy(asc(products.createdAt));

    const [imgRows, varRows] = await Promise.all([
      db.select().from(productImages).orderBy(asc(productImages.position)),
      db.select().from(variants).orderBy(asc(variants.size)),
    ]);

    const items = productRows.map((p) => {
      const imgs = imgRows.filter((i) => i.productId === p.id);
      const vars = varRows.filter((v) => v.productId === p.id);
      const cardImageUrl = imgs.find((i) => i.kind === "card")?.url ?? imgs[0]?.url ?? "";
      const fullImageUrl = imgs.find((i) => i.kind === "full")?.url ?? imgs[0]?.url ?? "";
      const detailGalleryOrder = orderedGalleryUrlsFromRows(
        imgs.map((i) => ({ url: i.url, position: i.position }))
      );
      const galleryImages = imgs.filter((i) => i.kind === "gallery").map((i) => i.url);

      return {
        ...p,
        createdAt: p.createdAt.toISOString(),
        cardImageUrl,
        fullImageUrl,
        galleryImages,
        detailGalleryOrder,
        images: imgs,
        variants: vars,
      };
    });

    return NextResponse.json({ items });
  } catch (err) {
    console.error("[Admin GET /api/admin/products] Failed:", err);
    return NextResponse.json({ error: "ডাটাবেজ থেকে পণ্য লোড করা যায়নি।" }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = createProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid product data", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const created = await db.transaction(async (tx) => {
      const [cat] = await tx
        .select()
        .from(categories)
        .where(eq(categories.slug, data.categorySlug))
        .limit(1);

      if (!cat) {
        throw new Error(`Category not found: ${data.categorySlug}`);
      }

      const [productRow] = await tx
        .insert(products)
        .values({
          categoryId: cat.id,
          slug: data.slug,
          nameBn: data.nameBn,
          descriptionBn: data.descriptionBn || null,
          price: data.price,
          colorTags: data.colorTags,
          searchKeywords: data.searchKeywords,
          isNewArrival: data.isLandingOnly ? false : data.isNewArrival,
          isFeatured: data.isLandingOnly ? false : data.isFeatured,
          showInHero: data.isLandingOnly ? false : data.showInHero,
          isLandingOnly: data.isLandingOnly,
          isActive: data.isActive,
        })
        .returning();

      const detailOrder = uniqueUrlsPreserveOrder(
        data.detailGalleryOrder ??
          [
            data.fullImageUrl || data.cardImageUrl,
            data.cardImageUrl,
            ...(data.galleryImages ?? []),
          ].filter(Boolean)
      );
      const imageRows = buildProductImageRows(
        productRow.id,
        detailOrder,
        data.cardImageUrl,
        data.fullImageUrl || data.cardImageUrl,
        data.nameBn
      );
      if (imageRows.length > 0) {
        await tx.insert(productImages).values(imageRows);
      }

      const skuPrefix = data.slug.replace(/[^a-z0-9]/gi, "").slice(0, 8).toUpperCase();
      for (const size of PRODUCT_SIZES) {
        const stockVal = data.stockBySize?.[size as ProductSize] ?? 0;
        await tx.insert(variants).values({
          productId: productRow.id,
          size,
          sku: `SKX-${skuPrefix}-${size}`,
          stock: stockVal,
        });
      }

      return productRow;
    });

    await invalidateProductCache(created.slug);
    return NextResponse.json({ product: created }, { status: 201 });
  } catch (err) {
    console.error("[Admin POST /api/admin/products] Failed:", err);
    return NextResponse.json({ error: "পণ্য তৈরি করা যায়নি (সম্ভবত স্লাগ আগে থেকেই আছে)।" }, { status: 400 });
  }
}
