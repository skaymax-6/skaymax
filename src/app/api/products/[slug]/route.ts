import { connection, NextRequest, NextResponse } from "next/server";
import { getProductBySlug } from "@/features/catalog/queries";

export async function GET(
  _request: NextRequest,
  context: RouteContext<"/api/products/[slug]">
) {
  await connection();

  const { slug } = await context.params;
  if (!slug || slug.length > 120) {
    return NextResponse.json({ error: "Invalid product slug" }, { status: 400 });
  }

  try {
    const result = await getProductBySlug(slug);
    if (!result) {
      return NextResponse.json({ error: "পণ্যটি পাওয়া যায়নি।" }, { status: 404 });
    }
    return NextResponse.json(result);
  } catch (err) {
    console.error("[API /api/products/[slug]] Query failed:", err);
    return NextResponse.json(
      { error: "ডাটাবেজ থেকে পণ্যের তথ্য লোড করা যায়নি।" },
      { status: 503 }
    );
  }
}
