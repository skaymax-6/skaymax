import { revalidatePath } from "next/cache";
import { NextRequest, NextResponse } from "next/server";
import { authErrorResponse, requireStaffOrAdmin } from "@/features/auth/server";
import { getStorefrontCms, updateStorefrontCms } from "@/features/cms/queries";
import { storefrontCmsSchema } from "@/features/cms/schema";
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
    const cms = await getStorefrontCms();
    return applyNoStoreSecurityHeaders(NextResponse.json({ cms }));
  } catch (err) {
    console.error("[Admin GET /api/admin/cms] Failed:", err);
    return NextResponse.json({ error: "কনটেন্ট লোড করা যায়নি।" }, { status: 503 });
  }
}

export async function PUT(request: NextRequest) {
  if (!verifySameOriginRequest(request)) {
    return applyNoStoreSecurityHeaders(
      NextResponse.json({ error: "অনুমোদিত অরিজিন থেকে অনুরোধ করুন।" }, { status: 403 })
    );
  }

  try {
    await requireStaffOrAdmin({ requireAdmin: true });
  } catch (err) {
    return authErrorResponse(err) ?? NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = storefrontCmsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "সঠিক তথ্য দিয়ে সংরক্ষণ করুন।" },
      { status: 400 }
    );
  }

  try {
    const cms = await updateStorefrontCms(parsed.data);
    revalidatePath("/", "layout");
    revalidatePath("/about");
    revalidatePath("/contact");

    return applyNoStoreSecurityHeaders(
      NextResponse.json({
        ok: true,
        cms,
        message: "ওয়েবসাইট কনটেন্ট ডাটাবেজে সেভ ও লাইভ আপডেট হয়েছে।",
      })
    );
  } catch (err) {
    console.error("[Admin PUT /api/admin/cms] Failed:", err);
    return NextResponse.json({ error: "কনটেন্ট সংরক্ষণ করা যায়নি।" }, { status: 500 });
  }
}
