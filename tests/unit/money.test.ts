import { describe, expect, it } from "vitest";
import {
  computeLineTotal,
  computeOrderTotals,
  formatBdtBn,
  formatBdtEn,
  toBnDigits,
} from "@/lib/money";

describe("money helpers", () => {
  it("converts ASCII digits to Bengali digits", () => {
    expect(toBnDigits(2450)).toBe("২৪৫০");
    expect(toBnDigits("2,950")).toBe("২,৯৫০");
  });

  it("formats whole-taka BDT in Bengali and English with South Asian grouping", () => {
    expect(formatBdtBn(2450)).toBe("৳২,৪৫০");
    expect(formatBdtBn(2950)).toBe("৳২,৯৫০");
    expect(formatBdtBn(125000)).toBe("৳১,২৫,০০০");
    expect(formatBdtEn(2450)).toBe("৳2,450");
  });

  it("rejects negative or non-integer amounts", () => {
    expect(() => formatBdtBn(-1)).toThrow(RangeError);
    expect(() => formatBdtBn(24.5)).toThrow(RangeError);
    expect(() => computeLineTotal(0, 1)).toThrow(RangeError);
    expect(() => computeLineTotal(2450, 0)).toThrow(RangeError);
  });

  it("computes line and order totals strictly in whole taka", () => {
    const totals = computeOrderTotals(
      [
        { unitPrice: 2450, qty: 2 },
        { unitPrice: 2950, qty: 1 },
      ],
      60
    );
    expect(totals).toEqual({
      subtotal: 7850,
      deliveryFee: 60,
      total: 7910,
    });
  });
});
