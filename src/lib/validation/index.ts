import { z } from "zod";
import { PRODUCT_SIZES } from "@/lib/config/business";
import { tryNormalizeBdPhone } from "@/lib/phone";

export const bdPhoneSchema = z
  .string()
  .trim()
  .transform((val, ctx) => {
    const normalized = tryNormalizeBdPhone(val);
    if (!normalized) {
      ctx.addIssue({
        code: "custom",
        message: "সঠিক মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)।",
      });
      return z.NEVER;
    }
    return normalized;
  });

export const productSizeSchema = z.enum(PRODUCT_SIZES);

export const orderItemInputSchema = z.object({
  variantId: z.string().uuid(),
  qty: z.number().int().min(1).max(20),
});

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, "আপনার নাম লিখুন।").max(120),
  phone: bdPhoneSchema,
  address: z.string().trim().min(5, "পূর্ণ ঠিকানা লিখুন (বাসা/রোড/এলাকা)।").max(500),
  district: z.string().trim().min(2, "জেলার নাম লিখুন।").max(80),
  idempotencyKey: z.string().uuid(),
  orderChannel: z.enum(["web", "whatsapp", "landing"]).optional(),
  /** Published landing slug — allows admin LP-only offer prices on this order. */
  landingSlug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
    .optional(),
  items: z.array(orderItemInputSchema).min(1, "কমপক্ষে একটি পণ্য যোগ করুন।").max(20),
});

export const trackOrderSchema = z.object({
  orderNo: z.coerce.number().int().positive("সঠিক অর্ডার নম্বর দিন।"),
  phone: bdPhoneSchema,
});

export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type TrackOrderInput = z.infer<typeof trackOrderSchema>;
