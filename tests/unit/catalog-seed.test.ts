import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import { CATALOG_PRICES_BDT, PRODUCT_SIZES, SIZE_GUIDE_INCHES } from "@/lib/config/business";

describe("business rules & reference catalog integrity", () => {
  it("enforces Panjabi 2450 BDT, Emirati Thobe 2950 BDT, and 4 sizes", () => {
    expect(CATALOG_PRICES_BDT.panjabi).toBe(2450);
    expect(CATALOG_PRICES_BDT.emiratiThobe).toBe(2950);
    expect(PRODUCT_SIZES).toEqual(["M", "L", "XL", "XXL"]);
    expect(SIZE_GUIDE_INCHES).toEqual([
      { size: "M", chestInches: 38, lengthInches: 40, sleeveInches: 23 },
      { size: "L", chestInches: 40, lengthInches: 42, sleeveInches: 24 },
      { size: "XL", chestInches: 42, lengthInches: 43, sleeveInches: 25 },
      { size: "XXL", chestInches: 44, lengthInches: 44, sleeveInches: 26 },
    ]);
  });

  it("contains all 11 reference products with n5 and n6 marked out of stock", () => {
    const manifestPath = path.join(process.cwd(), "src", "server", "db", "reference-catalog.json");
    if (!fs.existsSync(manifestPath)) return;

    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      products: Array<{ key: string; price: number; outOfStock: boolean; categorySlug: string }>;
    };

    expect(manifest.products).toHaveLength(11);
    const keys = manifest.products.map((p) => p.key);
    expect(keys).toEqual(["n1", "n2", "n3", "n4", "n5", "n6", "t1", "t2", "t3", "t4", "t5"]);

    for (const p of manifest.products) {
      if (p.key === "n5" || p.key === "n6") {
        expect(p.outOfStock).toBe(true);
      } else {
        expect(p.outOfStock).toBe(false);
      }
      if (p.categorySlug === "panjabi") {
        expect(p.price).toBe(2450);
      } else {
        expect(p.price).toBe(2950);
      }
    }
  });
});
