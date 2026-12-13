import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import {
  defaultLandingContent,
  landingPageContentSchema,
  landingPageWriteSchema,
  slugifyLandingName,
} from "@/features/landing-pages/schema";
import { listLandingPages } from "@/features/landing-pages/queries";
import { db, landingPages } from "@/server/db";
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
    const pages = await listLandingPages();
    return applyNoStoreSecurityHeaders(NextResponse.json({ pages }));
  } catch (err) {
    console.error("[Admin GET /api/admin/landing-pages] Failed:", err);
    return NextResponse.json({ error: "ল্যান্ডিং পেজ লোড করা যায়নি।" }, { status: 503 });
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

  const parsed = landingPageWriteSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "সঠিক নাম দিন।" },
      { status: 400 }
    );
  }

  const data = parsed.data;
  let slug = data.slug?.trim() || slugifyLandingName(data.name);
  const content = landingPageContentSchema.parse({
    ...defaultLandingContent(data.name, data.template),
    ...data.content,
    headline: data.content?.headline || data.name,
  });

  try {
    const [clash] = await db
      .select({ id: landingPages.id })
      .from(landingPages)
      .where(eq(landingPages.slug, slug))
      .limit(1);
    if (clash) {
      slug = `${slug}-${Date.now().toString(36).slice(-4)}`;
    }

    const [row] = await db
      .insert(landingPages)
      .values({
        name: data.name,
        slug,
        template: data.template,
        status: data.status ?? "published",
        seoTitle: data.seoTitle?.trim() || data.name,
        seoDescription: data.seoDescription?.trim() || content.subheadline,
        productIds: data.productIds ?? [],
        content,
      })
      .returning();

    revalidatePath(`/lp/${slug}`);
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ page: row }, { status: 201 });
  } catch (err) {
    console.error("[Admin POST /api/admin/landing-pages] Failed:", err);
    return NextResponse.json({ error: "ল্যান্ডিং পেজ তৈরি করা যায়নি।" }, { status: 500 });
  }
}
