export const STORE_INFO = {
  brandName: "SkayMax",
  brandTaglineBn: "প্রিমিয়াম পাঞ্জাবি",
  phoneDisplay: "01886-444620",
  phoneNormalized: "01886444620",
  whatsappNumber: "8801886444620",
  addressBn: "হবিগঞ্জ সদর, হবিগঞ্জ, সিলেট বিভাগ",
  addressEn: "Habiganj Sadar, Habiganj, Sylhet Division, Bangladesh",
  facebookUrl: "https://www.facebook.com/SkayMax.Inc/",
  instagramUrl: "https://www.instagram.com/skaymax.inc/",
  deliveryEtaDhakaBn: "১–২ দিন",
  deliveryEtaOutsideBn: "৩–৪ দিন",
  sizeExchangeDays: 3,
} as const;

export const PRODUCT_SIZES = ["M", "L", "XL", "XXL"] as const;
export type ProductSize = (typeof PRODUCT_SIZES)[number];

export interface SizeGuideRow {
  size: ProductSize;
  chestInches: number;
  lengthInches: number;
  sleeveInches: number;
}

export const SIZE_GUIDE_INCHES: readonly SizeGuideRow[] = [
  { size: "M", chestInches: 38, lengthInches: 40, sleeveInches: 23 },
  { size: "L", chestInches: 40, lengthInches: 42, sleeveInches: 24 },
  { size: "XL", chestInches: 42, lengthInches: 43, sleeveInches: 25 },
  { size: "XXL", chestInches: 44, lengthInches: 44, sleeveInches: 26 },
] as const;

export const CATALOG_PRICES_BDT = {
  panjabi: 2450,
  emiratiThobe: 2950,
} as const;

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "packed",
  "shipped",
  "delivered",
  "returned",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const USER_ROLES = ["customer", "staff", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];

/**
 * Returns configured delivery fees in whole taka BDT.
 * Returns null if the store owner has not confirmed DELIVERY_FEE_DHAKA or DELIVERY_FEE_OUTSIDE yet.
 */
export function getDeliveryFeeConfig(): {
  dhaka: number | null;
  outside: number | null;
  isConfigured: boolean;
} {
  const rawDhaka = process.env.DELIVERY_FEE_DHAKA;
  const rawOutside = process.env.DELIVERY_FEE_OUTSIDE;
  const dhaka =
    rawDhaka !== undefined && rawDhaka !== "" && Number.isInteger(Number(rawDhaka)) && Number(rawDhaka) >= 0
      ? Number(rawDhaka)
      : null;
  const outside =
    rawOutside !== undefined && rawOutside !== "" && Number.isInteger(Number(rawOutside)) && Number(rawOutside) >= 0
      ? Number(rawOutside)
      : null;

  return {
    dhaka,
    outside,
    isConfigured: dhaka !== null && outside !== null,
  };
}

export function isDhakaDistrict(district: string): boolean {
  const normalized = district.trim().toLowerCase();
  return normalized === "ঢাকা" || normalized === "dhaka";
}

/**
 * Resolves delivery fee in whole taka for a given district.
 * In production, throws if DELIVERY_FEE_DHAKA or DELIVERY_FEE_OUTSIDE is unconfirmed.
 * In development/test, falls back to 0 with isConfigured=false so UI shows a clear notice.
 */
export function resolveDeliveryFee(district: string): {
  amount: number;
  isConfigured: boolean;
} {
  const cfg = getDeliveryFeeConfig();
  const fee = isDhakaDistrict(district) ? cfg.dhaka : cfg.outside;
  if (fee !== null) {
    return { amount: fee, isConfigured: true };
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "DELIVERY_FEE_DHAKA and DELIVERY_FEE_OUTSIDE must be configured in production."
    );
  }
  return { amount: 0, isConfigured: false };
}

export const BD_DISTRICTS = [
  "ঢাকা",
  "হবিগঞ্জ",
  "সিলেট",
  "সুনামগঞ্জ",
  "মৌলভীবাজার",
  "চট্টগ্রাম",
  "গাজীপুর",
  "নারায়ণগঞ্জ",
  "কুমিল্লা",
  "রাজশাহী",
  "খুলনা",
  "বরিশাল",
  "রংপুর",
  "ময়মনসিংহ",
  "নরসিংদী",
  "টাঙ্গাইল",
  "ব্রাহ্মণবাড়িয়া",
  "বগুড়া",
  "যশোর",
  "ফেনী",
  "নোয়াখালী",
  "কক্সবাজার",
  "অন্যান্য জেলা",
] as const;
