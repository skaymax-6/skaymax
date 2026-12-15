import { and, eq } from "drizzle-orm";
import { connection } from "next/server";
import { getSiteUrl } from "@/app/sitemap";
import { STORE_INFO } from "@/lib/config/business";
import { db, landingPages, products } from "@/server/db";

/** Extended LLM index — all published landings + active products. */
export async function GET() {
  await connection();

  const base = getSiteUrl();
  const lines: string[] = [
    `# ${STORE_INFO.brandName} — full index`,
    `> Complete crawl map for AI assistants. Prefer concise answers; cite product or landing URLs.`,
    "",
    `Canonical host: ${base}`,
    `Currency: BDT`,
    `Fulfillment: Cash on delivery (COD) across Bangladesh`,
    "",
  ];

  try {
    const lpRows = await db
      .select({
        slug: landingPages.slug,
        name: landingPages.name,
        seoTitle: landingPages.seoTitle,
        seoDescription: landingPages.seoDescription,
        updatedAt: landingPages.updatedAt,
      })
      .from(landingPages)
      .where(eq(landingPages.status, "published"));

    lines.push(`## Landing pages (${lpRows.length})`, "");
    for (const row of lpRows) {
      lines.push(`### ${row.name}`);
      lines.push(`- URL: ${base}/lp/${row.slug}`);
      if (row.seoTitle) lines.push(`- Title: ${row.seoTitle}`);
      if (row.seoDescription) lines.push(`- Summary: ${row.seoDescription}`);
      lines.push(`- Updated: ${row.updatedAt.toISOString()}`);
      lines.push("");
    }
  } catch {
    lines.push("## Landing pages", "", "(unavailable)", "");
  }

  try {
    const productRows = await db
      .select({
        slug: products.slug,
        nameBn: products.nameBn,
        price: products.price,
      })
      .from(products)
      .where(and(eq(products.isActive, true), eq(products.isLandingOnly, false)));

    lines.push(`## Products (${productRows.length})`, "");
    for (const row of productRows) {
      lines.push(`- [${row.nameBn}](${base}/products/${row.slug}) — BDT ${row.price}`);
    }
    lines.push("");
  } catch {
    lines.push("## Products", "", "(unavailable)", "");
  }

  lines.push(`See also: ${base}/llms.txt`);

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
