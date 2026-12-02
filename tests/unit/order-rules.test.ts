import { afterEach, describe, expect, it, vi } from "vitest";
import { isDhakaDistrict, resolveDeliveryFee } from "@/lib/config/business";
import { normalizeOrderItemsInput } from "@/server/services/orders";

describe("order normalization & delivery fee config rules", () => {
  const origDhaka = process.env.DELIVERY_FEE_DHAKA;
  const origOutside = process.env.DELIVERY_FEE_OUTSIDE;
  const origEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.DELIVERY_FEE_DHAKA = origDhaka;
    process.env.DELIVERY_FEE_OUTSIDE = origOutside;
    vi.unstubAllEnvs();
    if (origEnv !== undefined) {
      vi.stubEnv("NODE_ENV", origEnv);
    }
  });

  it("merges duplicate variantIds and sorts deterministically for deadlock avoidance", () => {
    const normalized = normalizeOrderItemsInput([
      { variantId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", qty: 1 },
      { variantId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", qty: 2 },
      { variantId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", qty: 3 },
    ]);

    expect(normalized).toEqual([
      { variantId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", qty: 2 },
      { variantId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", qty: 4 },
    ]);
  });

  it("detects Dhaka vs outside districts and resolves configured delivery fees", () => {
    expect(isDhakaDistrict("ঢাকা")).toBe(true);
    expect(isDhakaDistrict("Dhaka")).toBe(true);
    expect(isDhakaDistrict("হবিগঞ্জ")).toBe(false);

    process.env.DELIVERY_FEE_DHAKA = "70";
    process.env.DELIVERY_FEE_OUTSIDE = "130";

    expect(resolveDeliveryFee("ঢাকা")).toEqual({ amount: 70, isConfigured: true });
    expect(resolveDeliveryFee("হবিগঞ্জ")).toEqual({ amount: 130, isConfigured: true });
  });

  it("marks unconfigured delivery fees cleanly in test/dev and rejects in production", () => {
    delete process.env.DELIVERY_FEE_DHAKA;
    delete process.env.DELIVERY_FEE_OUTSIDE;

    expect(resolveDeliveryFee("ঢাকা")).toEqual({ amount: 0, isConfigured: false });

    vi.stubEnv("NODE_ENV", "production");
    expect(() => resolveDeliveryFee("ঢাকা")).toThrow(/DELIVERY_FEE_DHAKA/);
  });
});
