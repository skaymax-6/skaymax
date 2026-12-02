import { connection, NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { PRODUCT_SIZES } from "@/lib/config/business";
import { getAllActiveProducts } from "@/features/catalog/queries";

const listQuerySchema = z.object({
  category: z.string().trim().max(40).optional(),
  size: z.enum(PRODUCT_SIZES).optional(),
  color: z.string().trim().max(40).optional(),
  q: z.string().trim().max(100).optional(),
  sort: z.enum(["default", "price_asc", "price_desc"]).optional().default("default"),
  page: z.coerce.number().int().min(1).max(100).optional().default(1),
  limit: z.coerce.number().int().min(1).max(50).optional().default(24),
});

export async function GET(request: NextRequest) {
  await connection();

  const rawParams = Object.fromEntries(request.nextUrl.searchParams.entries());
  const parsed = listQuerySchema.safeParse(rawParams);
  if (!parsed.success) {
    return NextResponse.json(
      { error: "Invalid query parameters", details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  try {
    const result = await getAllActiveProducts(parsed.data);
    return NextResponse.json({
      items: result.items,
      total: result.total,
      page: parsed.data.page,
      limit: parsed.data.limit,
    });
  } catch (err) {
    console.error("[API /api/products] Query failed:", err);
    return NextResponse.json(
      { error: "ডাটাবেজ থেকে পণ্য তালিকা লোড করা যায়নি।" },
      { status: 503 }
    );
  }
}
