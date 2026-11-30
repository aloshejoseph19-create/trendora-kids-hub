/**
 * Trendora Kids Hub - Formatting Utilities
 * Standardizes currency to INR (₹) across storefront and admin dashboard.
 */

export const CURRENCY_SYMBOL = "₹";
export const CURRENCY_CODE = "INR";

/**
 * Formats a numeric amount to Indian Rupee (₹) format.
 * Examples:
 *   formatPrice(36) => "₹36.00"
 *   formatPrice(1499.5) => "₹1,499.50"
 */
export function formatPrice(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null || amount === "") {
    return `${CURRENCY_SYMBOL}0.00`;
  }
  const numeric = typeof amount === "string" ? parseFloat(amount) : Number(amount);
  if (isNaN(numeric)) {
    return `${CURRENCY_SYMBOL}0.00`;
  }
  return `${CURRENCY_SYMBOL}${numeric.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Compact currency format without decimals if whole number
 */
export function formatCompactPrice(amount: number | string | undefined | null): string {
  if (amount === undefined || amount === null || amount === "") {
    return `${CURRENCY_SYMBOL}0`;
  }
  const numeric = typeof amount === "string" ? parseFloat(amount) : Number(amount);
  if (isNaN(numeric)) {
    return `${CURRENCY_SYMBOL}0`;
  }
  return `${CURRENCY_SYMBOL}${numeric.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

