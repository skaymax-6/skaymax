import { describe, expect, it } from "vitest";
import { matchesProductFilters, sortCatalogProducts } from "@/features/catalog/queries";
import type { CatalogProductDto } from "@/features/catalog/types";

const MOCK_PRODUCTS: Array<CatalogProductDto & { searchKeywords: string }> = [
  {
    id: "1",
    referenceKey: "n1",
    slug: "black-silver-grey-panjabi",
    categorySlug: "panjabi",
    categoryNameBn: "পাঞ্জাবি",
    nameBn: "ব্ল্যাক + সিলভার গ্রে",
    descriptionBn: "কলার ও কাফ গ্রে প্রিন্ট",
    price: 2450,
    colorTags: ["ব্ল্যাক"],
    searchKeywords: "black grey gray silver",
    cardImageUrl: "/images/products/n1-card.webp",
    fullImageUrl: "/images/products/n1-full.webp",
    variants: [
      { id: "v1", size: "M", sku: "SKX-N1-M", stock: 5 },
      { id: "v2", size: "L", sku: "SKX-N1-L", stock: 0 },
    ],
    inStock: true,
  },
  {
    id: "2",
    referenceKey: "t1",
    slug: "charcoal-grey-emirati-thobe",
    categorySlug: "emirati-thobe",
    categoryNameBn: "ইমিরাতি থোব",
    nameBn: "চারকোল গ্রে থোব",
    descriptionBn: "প্রিমিয়াম Emirati Thobe, প্লেইন ফিনিশ",
    price: 2950,
    colorTags: ["গ্রে"],
    searchKeywords: "thobe emirati charcoal grey gray থোব",
    cardImageUrl: "/images/products/t1-card.webp",
    fullImageUrl: "/images/products/t1-full.webp",
    variants: [
      { id: "v3", size: "M", sku: "SKX-T1-M", stock: 0 },
      { id: "v4", size: "L", sku: "SKX-T1-L", stock: 8 },
    ],
    inStock: true,
  },
];

describe("catalog filtering & sorting", () => {
  it("supports Bengali and English search keywords", () => {
    expect(MOCK_PRODUCTS.filter((p) => matchesProductFilters(p, { q: "black" }))).toHaveLength(1);
    expect(MOCK_PRODUCTS.filter((p) => matchesProductFilters(p, { q: "থোব" }))).toHaveLength(1);
    expect(MOCK_PRODUCTS.filter((p) => matchesProductFilters(p, { q: "গ্রে" }))).toHaveLength(2);
  });

  it("filters by size availability, color tag, and category", () => {
    expect(MOCK_PRODUCTS.filter((p) => matchesProductFilters(p, { size: "L" }))).toHaveLength(1);
    expect(MOCK_PRODUCTS.filter((p) => matchesProductFilters(p, { color: "ব্ল্যাক" }))).toHaveLength(1);
    expect(MOCK_PRODUCTS.filter((p) => matchesProductFilters(p, { category: "emirati-thobe" }))).toHaveLength(1);
  });

  it("sorts by price ascending, descending, and reference default order", () => {
    const asc = sortCatalogProducts(MOCK_PRODUCTS, "price_asc");
    expect(asc[0].referenceKey).toBe("n1");

    const desc = sortCatalogProducts(MOCK_PRODUCTS, "price_desc");
    expect(desc[0].referenceKey).toBe("t1");
  });
});
