const usdWhole = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const usdCents = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 2, maximumFractionDigits: 2 });
const count = new Intl.NumberFormat("en-US");

/**
 * Money for display: whole dollars from $100 up (cents there are noise),
 * cents below that so small workloads don't all read "$0".
 * Floating-point dust like -0.0000001 is shown as $0.00, never "-$0.00".
 */
export function formatUsd(value: number): string {
  const v = Math.abs(value) < 0.005 ? 0 : value;
  return Math.abs(v) >= 100 ? usdWhole.format(v) : usdCents.format(v);
}

export function formatCount(value: number): string {
  return count.format(value);
}

export function formatPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}
