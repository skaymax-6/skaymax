import { describe, expect, it } from "vitest";
import type { CatalogProductDto } from "@/features/catalog/types";
import { matchesProductFilters } from "@/features/catalog/queries";
import { sendMetaCapiPurchase } from "@/lib/analytics/capi";
import { recommendPanjabiSize } from "@/lib/config/fit-finder";

const SAMPLE_PRODUCTS: Array<CatalogProductDto & { searchKeywords: string }> = [
  {
    id: "p1",
    referenceKey: "n1",
    slug: "black-silver-grey-panjabi",
    categorySlug: "panjabi",
    categoryNameBn: "পাঞ্জাবি",
    nameBn: "ব্ল্যাক + সিলভার গ্রে",
    descriptionBn: "কলার ও কাফ গ্রে প্রিন্ট",
    price: 2450,
    colorTags: ["ব্ল্যাক"],
    cardImageUrl: "/images/products/n1-card.webp",
    fullImageUrl: "/images/products/n1-full.webp",
    inStock: true,
    searchKeywords: "black grey gray silver",
    variants: [
      { id: "v1", size: "M", sku: "SKX-N1-M", stock: 10 },
      { id: "v2", size: "L", sku: "SKX-N1-L", stock: 10 },
    ],
  },
  {
    id: "p2",
    referenceKey: "t1",
    slug: "white-emirati-thobe",
    categorySlug: "emirati-thobe",
    categoryNameBn: "ইমিরাতি থোব",
    nameBn: "হোয়াইট ইমিরাতি থোব",
    descriptionBn: "প্রিমিয়াম ইমিরাতি থোব",
    price: 2950,
    colorTags: ["সাদা"],
    cardImageUrl: "/images/products/t1-card.webp",
    fullImageUrl: "/images/products/t1-full.webp",
    inStock: true,
    searchKeywords: "white emirati thobe jubba",
    variants: [{ id: "v3", size: "L", sku: "SKX-T1-L", stock: 10 }],
  },
];

describe("Banglish search, Fit Finder & Meta CAPI", () => {
  it("matches Banglish synonyms and single-typo queries", () => {
    expect(matchesProductFilters(SAMPLE_PRODUCTS[0], { q: "kalo panjabe" })).toBe(true);
    expect(matchesProductFilters(SAMPLE_PRODUCTS[1], { q: "sada thob" })).toBe(true);
    expect(matchesProductFilters(SAMPLE_PRODUCTS[1], { q: "emirate" })).toBe(true);
    expect(matchesProductFilters(SAMPLE_PRODUCTS[0], { q: "sada thob" })).toBe(false);
  });

  it("recommends accurate SkayMax sizes mapped strictly to the inch chart", () => {
    const medium = recommendPanjabiSize({
      heightFt: 5,
      heightIn: 4,
      weightKg: 55,
      preference: "regular",
    });
    expect(medium.size).toBe("M");

    const relaxedXl = recommendPanjabiSize({
      heightFt: 5,
      heightIn: 10,
      weightKg: 76,
      preference: "relaxed",
    });
    expect(relaxedXl.size).toBe("XXL");
  });

  it("no-ops cleanly when Meta CAPI access token is unconfigured", async () => {
    const prevToken = process.env.META_CAPI_ACCESS_TOKEN;
    delete process.env.META_CAPI_ACCESS_TOKEN;
    const sent = await sendMetaCapiPurchase({
      orderId: "test-uuid",
      orderNo: 101,
      phone: "01886444620",
      totalBdt: 2450,
    });
    expect(sent).toBe(false);
    if (prevToken !== undefined) process.env.META_CAPI_ACCESS_TOKEN = prevToken;
  });
});
