import { describe, expect, it } from "vitest";
import { BD_DISTRICTS } from "@/lib/config/districts";
import { isDhakaDistrict } from "@/lib/config/business";

describe("Bangladesh district list", () => {
  it("includes all 64 districts with unique Bengali names", () => {
    expect(BD_DISTRICTS).toHaveLength(64);
    expect(new Set(BD_DISTRICTS).size).toBe(64);
    expect(BD_DISTRICTS[0]).toBe("ঢাকা");
    expect(BD_DISTRICTS).toContain("হবিগঞ্জ");
    expect(BD_DISTRICTS).toContain("সিলেট");
    expect(BD_DISTRICTS).toContain("শেরপুর");
    expect(BD_DISTRICTS).not.toContain("অন্যান্য জেলা");
  });

  it("treats only Dhaka as the inside-Dhaka delivery zone", () => {
    expect(isDhakaDistrict("ঢাকা")).toBe(true);
    expect(isDhakaDistrict("Dhaka")).toBe(true);
    expect(isDhakaDistrict("গাজীপুর")).toBe(false);
    expect(isDhakaDistrict("হবিগঞ্জ")).toBe(false);
  });
});
