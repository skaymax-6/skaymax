import { z } from "zod";

function optionalId(max: number, pattern: RegExp, message: string) {
  return z
    .string()
    .trim()
    .max(max)
    .default("")
    .refine((v) => v === "" || pattern.test(v), message);
}

export const analyticsSettingsSchema = z.object({
  gtmId: optionalId(32, /^GTM-[A-Z0-9]+$/i, "GTM ID must look like GTM-XXXXXXX"),
  gaMeasurementId: optionalId(32, /^G-[A-Z0-9]+$/i, "GA4 ID must look like G-XXXXXXXX"),
  metaPixelId: optionalId(32, /^\d{5,20}$/, "Meta Pixel ID must be numeric"),
  tiktokPixelId: optionalId(64, /^[A-Z0-9]+$/i, "TikTok Pixel ID looks invalid"),
});

export type AnalyticsSettings = z.infer<typeof analyticsSettingsSchema>;

/** Defaults used when `site_settings.analytics` row is missing. */
export const INITIAL_ANALYTICS_SETTINGS: AnalyticsSettings = {
  gtmId: "GTM-NS7ZWW55",
  gaMeasurementId: "",
  metaPixelId: "",
  tiktokPixelId: "",
};
