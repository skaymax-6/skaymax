import { SIZE_GUIDE_INCHES, type ProductSize, type SizeGuideRow } from "./business";

export type FitPreference = "slim" | "regular" | "relaxed";

export interface FitRecommendationInput {
  heightFt: number;
  heightIn: number;
  weightKg: number;
  preference: FitPreference;
}

export interface FitRecommendationResult {
  size: ProductSize;
  guide: SizeGuideRow;
  reasonBn: string;
}

/**
 * Pure deterministic Bengali size recommendation helper mapped strictly onto
 * SkayMax's real inch chart (M 38/40/23, L 40/42/24, XL 42/43/25, XXL 44/44/26).
 */
export function recommendPanjabiSize(
  input: FitRecommendationInput
): FitRecommendationResult {
  const totalInches = Math.max(58, Math.min(78, input.heightFt * 12 + input.heightIn));
  const weight = Math.max(42, Math.min(130, input.weightKg));

  let score = 0;
  if (weight >= 84 || totalInches >= 72) score = 3;
  else if (weight >= 73 || totalInches >= 70) score = 2;
  else if (weight >= 62 || totalInches >= 67) score = 1;
  else score = 0;

  if (input.preference === "relaxed" && score < 3) {
    score += 1;
  } else if (input.preference === "slim" && score > 0 && weight < 88) {
    score -= 1;
  }

  const guide = SIZE_GUIDE_INCHES[score] ?? SIZE_GUIDE_INCHES[1];
  const prefLabel =
    input.preference === "slim"
      ? "স্লিম ফিট"
      : input.preference === "relaxed"
        ? "আরামদায়ক লুজ ফিট"
        : "রেগুলার ফিট";

  return {
    size: guide.size,
    guide,
    reasonBn: `আপনার উচ্চতা, ওজন এবং "${prefLabel}" পছন্দ অনুযায়ী ${guide.size} সাইজ (বুক ${guide.chestInches}", দৈর্ঘ্য ${guide.lengthInches}", হাতা ${guide.sleeveInches}") সবচেয়ে মানানসই।`,
  };
}
