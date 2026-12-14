import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { getShopCollectionById } from "@/features/shop-collections/queries";
import {
  shopCollectionWriteSchema,
  slugifyCollectionName,
} from "@/features/shop-collections/schema";
import { db, shopCollections } from "@/server/db";
import {
  applyNoStoreSecurityHeaders,
  verifySameOriginRequest,
} from "@/server/services/admin-auth";

export async function GET(
  _request: NextRequest,
  context: RouteContext<"/api/admin/collections/[id]">
) {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  const collection = await getShopCollectionById(id);
  if (!collection) {
    return NextResponse.json({ error: "কালেকশন পাওয়া যায়নি।" }, { status: 404 });
  }
  return applyNoStoreSecurityHeaders(NextResponse.json({ collection }));
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/collections/[id]">
) {
  if (!verifySameOriginRequest(request)) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "অনুমোদিত অরিজিন থেকে অনুরোধ করুন।" }, { status: 403 })
    );
  }

  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = shopCollectionWriteSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
      { status: 400 }
    );
  }

  const existing = await getShopCollectionById(id);
  if (!existing) {
    return NextResponse.json({ error: "কালেকশন পাওয়া যায়নি।" }, { status: 404 });
  }

  const data = parsed.data;
  let nextSlug = existing.slug;
  if (data.slug !== undefined) {
    nextSlug = data.slug.trim() || slugifyCollectionName(data.name ?? existing.name);
  } else if (data.name && !data.slug) {
    // keep existing slug when only renaming
    nextSlug = existing.slug;
  }

  if (nextSlug !== existing.slug) {
    const [clash] = await db
      .select({ id: shopCollections.id })
      .from(shopCollections)
      .where(eq(shopCollections.slug, nextSlug))
      .limit(1);
    if (clash && clash.id !== id) {
      nextSlug = `${nextSlug}-${Date.now().toString(36).slice(-4)}`;
    }
  }

  try {
    const [row] = await db
      .update(shopCollections)
      .set({
        name: data.name ?? existing.name,
        nameBn: data.nameBn !== undefined ? data.nameBn : existing.nameBn,
        descriptionBn:
          data.descriptionBn !== undefined ? data.descriptionBn : existing.descriptionBn,
        slug: nextSlug,
        status: data.status ?? existing.status,
        showInNav: data.showInNav !== undefined ? data.showInNav : existing.showInNav,
        navLabel: data.navLabel !== undefined ? data.navLabel : existing.navLabel,
        navOrder: data.navOrder !== undefined ? data.navOrder : existing.navOrder,
        heroImageUrl:
          data.heroImageUrl !== undefined ? data.heroImageUrl : existing.heroImageUrl,
        seoTitle: data.seoTitle !== undefined ? data.seoTitle : existing.seoTitle,
        seoDescription:
          data.seoDescription !== undefined ? data.seoDescription : existing.seoDescription,
        productIds: data.productIds !== undefined ? data.productIds : existing.productIds,
        updatedAt: new Date(),
      })
      .where(eq(shopCollections.id, id))
      .returning();

    revalidatePath(`/c/${existing.slug}`);
    revalidatePath(`/c/${nextSlug}`);
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ collection: row });
  } catch (err) {
    console.error("[Admin PATCH /api/admin/collections/[id]] Failed:", err);
    return NextResponse.json({ error: "কালেকশন আপডেট করা যায়নি।" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/admin/collections/[id]">
) {
  if (!verifySameOriginRequest(request)) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "অনুমোদিত অরিজিন থেকে অনুরোধ করুন।" }, { status: 403 })
    );
  }

  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  if (!z.string().uuid().safeParse(id).success) {
    return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  }

  try {
    const existing = await getShopCollectionById(id);
    await db.delete(shopCollections).where(eq(shopCollections.id, id));
    if (existing) {
      revalidatePath(`/c/${existing.slug}`);
    }
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return NextResponse.json({
      deleted: true,
      id,
      message: existing
        ? `"${existing.name}" সাইট, ন্যাভবার ও অ্যাডমিন থেকে মুছে ফেলা হয়েছে।`
        : "কালেকশন মুছে ফেলা হয়েছে।",
    });
  } catch (err) {
    console.error("[Admin DELETE /api/admin/collections/[id]] Failed:", err);
    return NextResponse.json({ error: "কালেকশন মুছে ফেলা যায়নি।" }, { status: 500 });
  }
}
