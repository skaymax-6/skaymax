const BD_LOCAL_PHONE_REGEX = /^01[3-9]\d{8}$/;

/**
 * Normalizes Bangladeshi mobile numbers to canonical 11-digit local format `01XXXXXXXXX`.
 * Accepts formats like `+8801886-444620`, `8801886444620`, `01886 444 620`.
 * Throws if the normalized string is not a valid BD mobile number.
 */
export function normalizeBdPhone(raw: string): string {
  const digits = raw.replace(/[^\d+]/g, "").replace(/^\+?88(?=01)/, "");
  if (!BD_LOCAL_PHONE_REGEX.test(digits)) {
    throw new Error("সঠিক বাংলাদেশি মোবাইল নম্বর দিন (যেমন 01XXXXXXXXX)।");
  }
  return digits;
}

export function tryNormalizeBdPhone(raw: string): string | null {
  try {
    return normalizeBdPhone(raw);
  } catch {
    return null;
  }
}

export function isValidBdPhone(raw: string): boolean {
  return tryNormalizeBdPhone(raw) !== null;
}

/**
 * Converts a valid BD phone into international WhatsApp format (`8801XXXXXXXXX`).
 */
export function toWhatsAppBdPhone(raw: string): string {
  return `88${normalizeBdPhone(raw)}`;
}
