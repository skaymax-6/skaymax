const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"] as const;

/**
 * Converts ASCII digits in a number or string into Bengali digits.
 * Matches the reference formatting (e.g. 2450 -> ২,৪৫০).
 */
export function toBnDigits(value: number | string): string {
  return String(value).replace(/\d/g, (digit) => BN_DIGITS[Number(digit)] ?? digit);
}

/**
 * Formats an integer taka amount with South Asian grouping (e.g. 2,450 or ১,২৫,০০০).
 */
export function formatTakaGrouping(amount: number): string {
  if (!Number.isInteger(amount) || amount < 0) {
    throw new RangeError(`Money amount must be a non-negative integer in whole taka; received ${amount}`);
  }
  return String(amount).replace(/\B(?=(\d{2})+\d$)/g, ",");
}

/**
 * Formats whole-taka BDT in Bengali numerals with ৳ prefix (e.g. ৳২,৪৫০).
 */
export function formatBdtBn(amount: number): string {
  return `৳${toBnDigits(formatTakaGrouping(amount))}`;
}

/**
 * Formats whole-taka BDT in English numerals with ৳ prefix (e.g. ৳2,450).
 */
export function formatBdtEn(amount: number): string {
  return `৳${formatTakaGrouping(amount)}`;
}

/**
 * Computes line total in whole taka; rejects non-integer prices or non-positive quantities.
 */
export function computeLineTotal(unitPrice: number, qty: number): number {
  if (!Number.isInteger(unitPrice) || unitPrice <= 0) {
    throw new RangeError(`Invalid unitPrice: ${unitPrice}`);
  }
  if (!Number.isInteger(qty) || qty <= 0) {
    throw new RangeError(`Invalid qty: ${qty}`);
  }
  return unitPrice * qty;
}

/**
 * Computes order totals strictly in whole taka.
 */
export function computeOrderTotals(
  items: ReadonlyArray<{ unitPrice: number; qty: number }>,
  deliveryFee: number
): { subtotal: number; deliveryFee: number; total: number } {
  if (!Number.isInteger(deliveryFee) || deliveryFee < 0) {
    throw new RangeError(`Invalid deliveryFee: ${deliveryFee}`);
  }
  if (items.length === 0) {
    throw new RangeError("Order must contain at least one item");
  }
  const subtotal = items.reduce((sum, item) => sum + computeLineTotal(item.unitPrice, item.qty), 0);
  return {
    subtotal,
    deliveryFee,
    total: subtotal + deliveryFee,
  };
}
