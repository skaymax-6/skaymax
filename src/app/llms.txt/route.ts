import { and, eq } from "drizzle-orm";
import { connection } from "next/server";
import { getSiteUrl } from "@/app/sitemap";
import { STORE_INFO } from "@/lib/config/business";
import { listPublishedCollectionsForSitemap } from "@/features/shop-collections/queries";
import { db, landingPages, products } from "@/server/db";

/**
 * LLM / AI crawler discovery file (llms.txt convention).
 * https://llmstxt.org/
 */
export async function GET() {
  await connection();

  const base = getSiteUrl();
  const lines: string[] = [
    `# ${STORE_INFO.brandName}`,
    `> ${STORE_INFO.brandTaglineBn} — premium panjabi & Emirati thobe store in Bangladesh. Cash on delivery nationwide.`,
    "",
    `Site: ${base}`,
    `Contact: +${STORE_INFO.whatsappNumber}`,
    `Address: ${STORE_INFO.addressEn}`,
    `Language: bn-BD`,
    "",
    "## Primary",
    "",
    `- [Home](${base}/): Brand storefront`,
    `- [All products](${base}/products): Full catalog`,
    `- [New arrivals](${base}/new-arrivals): Latest drops`,
    `- [About](${base}/about): Brand story`,
    `- [Contact](${base}/contact): WhatsApp & phone`,
    `- [Track order](${base}/track): Order tracking`,
    "",
    "## Policies",
    "",
    `- [Refund policy](${base}/refund-policy)`,
    `- [Privacy policy](${base}/privacy-policy)`,
    `- [Terms](${base}/terms)`,
    "",
  ];

  try {
    const lpRows = await db
      .select({
        slug: landingPages.slug,
        name: landingPages.name,
        seoDescription: landingPages.seoDescription,
      })
      .from(landingPages)
      .where(eq(landingPages.status, "published"));

    if (lpRows.length > 0) {
      lines.push("## Ad / campaign landing pages", "");
      for (const row of lpRows) {
        const blurb = (row.seoDescription || row.name).replace(/\s+/g, " ").trim().slice(0, 120);
        lines.push(`- [${row.name}](${base}/lp/${row.slug}): ${blurb}`);
      }
      lines.push("");
    }
  } catch {
    // DB unavailable — still return core llms.txt
  }

  try {
    const collections = await listPublishedCollectionsForSitemap();
    if (collections.length > 0) {
      lines.push("## Shop collections", "");
      for (const row of collections) {
        lines.push(`- [${row.slug}](${base}/c/${row.slug})`);
      }
      lines.push("");
    }
  } catch {
    // ignore
  }

  try {
    const productRows = await db
      .select({ slug: products.slug, nameBn: products.nameBn })
      .from(products)
      .where(and(eq(products.isActive, true), eq(products.isLandingOnly, false)))
      .limit(80);
    if (productRows.length > 0) {
      lines.push("## Products (sample)", "");
      for (const row of productRows) {
        lines.push(`- [${row.nameBn}](${base}/products/${row.slug})`);
      }
      lines.push("");
    }
  } catch {
    // ignore
  }

  lines.push(
    "## Optional",
    "",
    `- [Full LLM index](${base}/llms-full.txt): Extended product + landing list`,
    `- [Sitemap](${base}/sitemap.xml)`,
    `- [Robots](${base}/robots.txt)`,
    ""
  );

  return new Response(lines.join("\n"), {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
    },
  });
}
