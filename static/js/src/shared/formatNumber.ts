const compactFormatter = new Intl.NumberFormat("en", {
  notation: "compact",
  maximumFractionDigits: 1,
});
const numberFormatter = new Intl.NumberFormat("en");

// 950, 1.2k, 54k, 1.4M: the format used on store cards.
export const formatCompact = (value: number): string =>
  compactFormatter.format(value).replace("K", "k");

export const formatNumber = (value: number): string =>
  numberFormatter.format(value);
