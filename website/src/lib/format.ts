/** 602383 -> "602.4K", 23967 -> "24K", 939 -> "939". */
export function formatCompact(value: number) {
  return new Intl.NumberFormat("en", { notation: "compact", maximumFractionDigits: 1 }).format(value);
}
