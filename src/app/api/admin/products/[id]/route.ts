import { and, asc, eq, inArray } from "drizzle-orm";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PRODUCT_SIZES } from "@/lib/config/business";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import {
  buildProductImageRows,
  uniqueUrlsPreserveOrder,
} from "@/features/catalog/image-order";
import { invalidateProductCache } from "@/features/catalog/queries";
import { db, orderItems, productImages, products, stockAlerts, variants } from "@/server/db";
import { getNotificationQueue } from "@/server/queue";

const patchProductSchema = z.object({
  nameBn: z.string().trim().min(2).max(160).optional(),
  descriptionBn: z.string().trim().max(500).nullable().optional(),
  price: z.coerce.number().int().positive("দাম ০ থেকে বেশি হতে হবে।").optional(),
  isActive: z.boolean().optional(),
  isNewArrival: z.boolean().optional(),
  isFeatured: z.boolean().optional(),
  showInHero: z.boolean().optional(),
  isLandingOnly: z.boolean().optional(),
  colorTags: z.array(z.string().trim().min(1)).optional(),
  searchKeywords: z.string().trim().max(300).optional(),
  cardImageUrl: z.string().trim().min(1).optional(),
  fullImageUrl: z.string().trim().min(1).optional(),
  galleryImages: z.array(z.string().trim().min(1)).max(20).optional(),
  detailGalleryOrder: z.array(z.string().trim().min(1)).max(25).optional(),
  variants: z
    .array(
      z.object({
        size: z.enum(PRODUCT_SIZES),
        stock: z.coerce.number().int().min(0, "স্টক ০ বা তার বেশি হতে হবে।"),
      })
    )
    .optional(),
});

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/products/[id]">
) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = patchProductSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const data = parsed.data;

  try {
    const updated = await db.transaction(async (tx) => {
      const [existing] = await tx
        .select()
        .from(products)
        .where(eq(products.id, id))
        .limit(1);

      if (!existing) {
        return null;
      }

      const [row] = await tx
        .update(products)
        .set({
          ...(data.nameBn !== undefined ? { nameBn: data.nameBn } : {}),
          ...(data.descriptionBn !== undefined ? { descriptionBn: data.descriptionBn } : {}),
          ...(data.price !== undefined ? { price: data.price } : {}),
          ...(data.isActive !== undefined ? { isActive: data.isActive } : {}),
          ...(data.isNewArrival !== undefined ? { isNewArrival: data.isNewArrival } : {}),
          ...(data.isFeatured !== undefined ? { isFeatured: data.isFeatured } : {}),
          ...(data.showInHero !== undefined ? { showInHero: data.showInHero } : {}),
          ...(data.isLandingOnly !== undefined ? { isLandingOnly: data.isLandingOnly } : {}),
          ...(data.colorTags !== undefined ? { colorTags: data.colorTags } : {}),
          ...(data.searchKeywords !== undefined ? { searchKeywords: data.searchKeywords } : {}),
        })
        .where(eq(products.id, id))
        .returning();

      const existingImages = await tx
        .select()
        .from(productImages)
        .where(eq(productImages.productId, id))
        .orderBy(asc(productImages.position));

      const resolvedCardUrl =
        data.cardImageUrl ??
        existingImages.find((i) => i.kind === "card")?.url ??
        existingImages[0]?.url ??
        "";
      const resolvedFullUrl =
        data.fullImageUrl ??
        existingImages.find((i) => i.kind === "full")?.url ??
        resolvedCardUrl;

      if (data.detailGalleryOrder) {
        const detailOrder = uniqueUrlsPreserveOrder(data.detailGalleryOrder);
        await tx.delete(productImages).where(eq(productImages.productId, id));
        const imageRows = buildProductImageRows(
          id,
          detailOrder,
          resolvedCardUrl,
          resolvedFullUrl,
          row.nameBn
        );
        if (imageRows.length > 0) {
          await tx.insert(productImages).values(imageRows);
        }
      } else {
        if (data.fullImageUrl) {
          const [fullRow] = await tx
            .select({ id: productImages.id })
            .from(productImages)
            .where(and(eq(productImages.productId, id), eq(productImages.kind, "full")))
            .limit(1);
          if (fullRow) {
            await tx
              .update(productImages)
              .set({ url: data.fullImageUrl })
              .where(eq(productImages.id, fullRow.id));
          } else {
            await tx.insert(productImages).values({
              productId: id,
              url: data.fullImageUrl,
              altBn: `${row.nameBn} বিস্তারিত`,
              kind: "full",
              position: 0,
            });
          }
        }

        if (data.cardImageUrl) {
          const [cardRow] = await tx
            .select({ id: productImages.id })
            .from(productImages)
            .where(and(eq(productImages.productId, id), eq(productImages.kind, "card")))
            .limit(1);
          if (cardRow) {
            await tx
              .update(productImages)
              .set({ url: data.cardImageUrl })
              .where(eq(productImages.id, cardRow.id));
          } else {
            await tx.insert(productImages).values({
              productId: id,
              url: data.cardImageUrl,
              altBn: row.nameBn,
              kind: "card",
              position: 1,
            });
          }
        }

        if (data.galleryImages !== undefined) {
          await tx
            .delete(productImages)
            .where(and(eq(productImages.productId, id), eq(productImages.kind, "gallery")));

          const uniqueGallery = Array.from(
            new Set(
              data.galleryImages.filter(
                (url) => url !== resolvedCardUrl && url !== resolvedFullUrl
              )
            )
          );
          if (uniqueGallery.length > 0) {
            await tx.insert(productImages).values(
              uniqueGallery.map((url, idx) => ({
                productId: id,
                url,
                altBn: `${row.nameBn} গ্যালারি ${idx + 1}`,
                kind: "gallery",
                position: 2 + idx,
              }))
            );
          }
        }
      }

      const restockedSizes: string[] = [];
      if (data.variants) {
        const currentVariants = await tx
          .select({ size: variants.size, stock: variants.stock })
          .from(variants)
          .where(eq(variants.productId, id));
        const prevStockBySize = new Map(currentVariants.map((v) => [v.size, v.stock]));

        for (const v of data.variants) {
          const prevStock = prevStockBySize.get(v.size) ?? 0;
          await tx
            .update(variants)
            .set({ stock: v.stock })
            .where(and(eq(variants.productId, id), eq(variants.size, v.size)));
          if (prevStock <= 0 && v.stock > 0) {
            restockedSizes.push(v.size);
          }
        }
      }

      return { row, restockedSizes };
    });

    if (!updated) {
      return NextResponse.json({ error: "পণ্যটি পাওয়া যায়নি।" }, { status: 404 });
    }

    if (updated.restockedSizes.length > 0) {
      try {
        const waiting = await db
          .update(stockAlerts)
          .set({ status: "notified", notifiedAt: new Date() })
          .where(
            and(
              eq(stockAlerts.productId, updated.row.id),
              eq(stockAlerts.status, "waiting"),
              inArray(stockAlerts.size, updated.restockedSizes)
            )
          )
          .returning({ phone: stockAlerts.phone, size: stockAlerts.size });

        if (waiting.length > 0) {
          const queue = getNotificationQueue();
          await queue.addBulk(
            waiting.map((w) => ({
              name: "stock_restocked_sms",
              data: {
                type: "stock_restocked_sms",
                phone: w.phone,
                productNameBn: updated.row.nameBn,
                slug: updated.row.slug,
                size: w.size,
              },
            }))
          );
        }
      } catch (err) {
        console.warn("[Admin PATCH] Stock restock alerts dispatch failed:", (err as Error).message);
      }
    }

    await invalidateProductCache(updated.row.slug);
    return NextResponse.json({ product: updated.row });
  } catch (err) {
    console.error("[Admin PATCH /api/admin/products/[id]] Failed:", err);
    return NextResponse.json({ error: "পণ্য আপডেট করা যায়নি।" }, { status: 500 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: RouteContext<"/api/admin/products/[id]">
) {
  try {
    await requireStaffOrAdmin({ requireAdmin: true });
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid product ID" }, { status: 400 });
  }

  try {
    const [existing] = await db
      .select({ id: products.id, slug: products.slug })
      .from(products)
      .where(eq(products.id, id))
      .limit(1);

    if (!existing) {
      return NextResponse.json({ error: "পণ্যটি পাওয়া যায়নি।" }, { status: 404 });
    }

    const productVariants = await db
      .select({ id: variants.id })
      .from(variants)
      .where(eq(variants.productId, id));
    const variantIds = productVariants.map((v) => v.id);

    const linkedOrders =
      variantIds.length > 0
        ? await db
            .select({ id: orderItems.id })
            .from(orderItems)
            .where(inArray(orderItems.variantId, variantIds))
            .limit(1)
        : [];

    if (linkedOrders.length > 0) {
      const [archived] = await db
        .update(products)
        .set({ isActive: false })
        .where(eq(products.id, id))
        .returning({ id: products.id, slug: products.slug });

      await invalidateProductCache(existing.slug);
      return NextResponse.json({
        archived: true,
        deleted: false,
        id: archived?.id ?? id,
        message: "এই পণ্যে অর্ডার আছে, তাই স্টোর থেকে হাইড করা হয়েছে।",
      });
    }

    await db.delete(stockAlerts).where(eq(stockAlerts.productId, id));
    await db.delete(productImages).where(eq(productImages.productId, id));
    await db.delete(variants).where(eq(variants.productId, id));
    await db.delete(products).where(eq(products.id, id));
    await invalidateProductCache(existing.slug);
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("[Admin DELETE /api/admin/products/[id]] Failed:", err);
    return NextResponse.json({ error: "পণ্য মুছে ফেলা যায়নি।" }, { status: 500 });
  }
}
