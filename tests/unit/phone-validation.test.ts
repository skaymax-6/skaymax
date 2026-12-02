import { describe, expect, it } from "vitest";
import { isValidBdPhone, normalizeBdPhone, toWhatsAppBdPhone } from "@/lib/phone";
import { createOrderSchema, trackOrderSchema } from "@/lib/validation";

describe("Bangladeshi phone normalization & validation", () => {
  it("normalizes valid BD mobile numbers to 01XXXXXXXXX", () => {
    expect(normalizeBdPhone("01886-444620")).toBe("01886444620");
    expect(normalizeBdPhone("+8801886444620")).toBe("01886444620");
    expect(normalizeBdPhone("8801886 444 620")).toBe("01886444620");
    expect(normalizeBdPhone("01711223344")).toBe("01711223344");
  });

  it("formats WhatsApp international number", () => {
    expect(toWhatsAppBdPhone("01886-444620")).toBe("8801886444620");
  });

  it("rejects invalid mobile numbers", () => {
    expect(isValidBdPhone("01211223344")).toBe(false);
    expect(isValidBdPhone("0188644462")).toBe(false);
    expect(isValidBdPhone("1234567890")).toBe(false);
  });

  it("validates and normalizes createOrderSchema and trackOrderSchema", () => {
    const validOrder = createOrderSchema.parse({
      customerName: "রহিম উদ্দিন",
      phone: "+8801886-444620",
      address: "বাসা ১২, রোড ৪, হবিগঞ্জ সদর",
      district: "হবিগঞ্জ",
      idempotencyKey: "11111111-1111-4111-8111-111111111111",
      items: [{ variantId: "22222222-2222-4222-8222-222222222222", qty: 2 }],
    });
    expect(validOrder.phone).toBe("01886444620");

    const validTrack = trackOrderSchema.parse({
      orderNo: "1001",
      phone: "8801711223344",
    });
    expect(validTrack).toEqual({ orderNo: 1001, phone: "01711223344" });
  });
});
