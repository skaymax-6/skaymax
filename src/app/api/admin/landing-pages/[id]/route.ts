import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import {
  defaultLandingContent,
  landingPageContentSchema,
  landingPageWriteSchema,
  slugifyLandingName,
} from "@/features/landing-pages/schema";
import { getLandingPageById, invalidateLandingPagePublicCache } from "@/features/landing-pages/queries";
import { db, landingPages } from "@/server/db";
import {
  applyNoStoreSecurityHeaders,
  verifySameOriginRequest,
} from "@/server/services/admin-auth";

export async function GET(
  _request: NextRequest,
  context: RouteContext<"/api/admin/landing-pages/[id]">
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

  const page = await getLandingPageById(id);
  if (!page) return NextResponse.json({ error: "পেজ পাওয়া যায়নি।" }, { status: 404 });
  return applyNoStoreSecurityHeaders(NextResponse.json({ page }));
}

export async function PATCH(
  request: NextRequest,
  context: RouteContext<"/api/admin/landing-pages/[id]">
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

  const parsed = landingPageWriteSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid payload" },
      { status: 400 }
    );
  }

  const existing = await getLandingPageById(id);
  if (!existing) return NextResponse.json({ error: "পেজ পাওয়া যায়নি।" }, { status: 404 });

  const data = parsed.data;
  const nextName = data.name?.trim() || existing.name;
  const nextTemplate = data.template ?? existing.template;
  let nextSlug = data.slug?.trim() || existing.slug;
  if (data.name && !data.slug) {
    nextSlug = slugifyLandingName(data.name);
  }

  const nextContent = landingPageContentSchema.parse({
    ...defaultLandingContent(nextName, nextTemplate),
    ...existing.content,
    ...data.content,
  });

  try {
    if (nextSlug !== existing.slug) {
      const [clash] = await db
        .select({ id: landingPages.id })
        .from(landingPages)
        .where(eq(landingPages.slug, nextSlug))
        .limit(1);
      if (clash && clash.id !== id) {
        nextSlug = `${nextSlug}-${Date.now().toString(36).slice(-4)}`;
      }
    }

    const [row] = await db
      .update(landingPages)
      .set({
        name: nextName,
        slug: nextSlug,
        template: nextTemplate,
        status: data.status ?? existing.status,
        seoTitle: data.seoTitle !== undefined ? data.seoTitle : existing.seoTitle,
        seoDescription:
          data.seoDescription !== undefined ? data.seoDescription : existing.seoDescription,
        productIds: data.productIds ?? existing.productIds,
        content: nextContent,
        updatedAt: new Date(),
      })
      .where(eq(landingPages.id, id))
      .returning();

    invalidateLandingPagePublicCache(existing.slug);
    invalidateLandingPagePublicCache(nextSlug);
    revalidatePath(`/lp/${existing.slug}`);
    revalidatePath(`/lp/${nextSlug}`);
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ page: row });
  } catch (err) {
    console.error("[Admin PATCH /api/admin/landing-pages/[id]] Failed:", err);
    return NextResponse.json({ error: "পেজ আপডেট করা যায়নি।" }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  context: RouteContext<"/api/admin/landing-pages/[id]">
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
    const existing = await getLandingPageById(id);
    await db.delete(landingPages).where(eq(landingPages.id, id));
    if (existing) {
      invalidateLandingPagePublicCache(existing.slug);
      revalidatePath(`/lp/${existing.slug}`);
    }
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    console.error("[Admin DELETE /api/admin/landing-pages/[id]] Failed:", err);
    return NextResponse.json({ error: "পেজ মুছে ফেলা যায়নি।" }, { status: 500 });
  }
}
