import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { listShopCollections } from "@/features/shop-collections/queries";
import {
  shopCollectionWriteSchema,
  slugifyCollectionName,
} from "@/features/shop-collections/schema";
import { db, shopCollections } from "@/server/db";
import {
  applyNoStoreSecurityHeaders,
  verifySameOriginRequest,
} from "@/server/services/admin-auth";

export async function GET() {
  try {
    await requireStaffOrAdmin();
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const collections = await listShopCollections();
    return applyNoStoreSecurityHeaders(NextResponse.json({ collections }));
  } catch (err) {
    console.error("[Admin GET /api/admin/collections] Failed:", err);
    const message = String((err as { message?: string })?.message ?? err);
    if (message.includes('relation "shop_collections" does not exist')) {
      return NextResponse.json(
        {
          error:
            "shop_collections টেবিল নেই। টার্মিনালে চালান: npx drizzle-kit migrate",
          collections: [],
        },
        { status: 503 }
      );
    }
    return NextResponse.json({ error: "কালেকশন লোড করা যায়নি।" }, { status: 503 });
  }
}

export async function POST(request: NextRequest) {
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

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = shopCollectionWriteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "সঠিক নাম দিন।" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  let slug = data.slug?.trim() || slugifyCollectionName(data.name);
  const nameBn = data.nameBn?.trim() || data.name;

  try {
    const [clash] = await db
      .select({ id: shopCollections.id })
      .from(shopCollections)
      .where(eq(shopCollections.slug, slug))
      .limit(1);
    if (clash) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const [row] = await db
      .insert(shopCollections)
      .values({
        name: data.name,
        nameBn,
        descriptionBn: data.descriptionBn?.trim() || "",
        slug,
        status: data.status ?? "published",
        showInNav: data.showInNav ?? true,
        navLabel: data.navLabel?.trim() || nameBn,
        navOrder: data.navOrder ?? 100,
        heroImageUrl: data.heroImageUrl?.trim() || "",
        seoTitle: data.seoTitle?.trim() || nameBn,
        seoDescription: data.seoDescription?.trim() || "",
        productIds: data.productIds ?? [],
      })
      .returning();

    revalidatePath(`/c/${slug}`);
    revalidatePath("/");
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ collection: row }, { status: 201 });
  } catch (err) {
    console.error("[Admin POST /api/admin/collections] Failed:", err);
    return NextResponse.json({ error: "কালেকশন তৈরি করা যায়নি।" }, { status: 500 });
  }
}
