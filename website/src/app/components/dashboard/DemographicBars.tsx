"use client";

export type DemographicKind = "age" | "gender" | "country" | "city";
export type DemographicRow = { name: string; value: number };

type Props = {
  kind: DemographicKind;
  rows: DemographicRow[];
  /** Total followers, used as the 100% base. Falls back to the sum of the rows. */
  followersCount?: number | null;
};

const MAX_ROWS = 8;
const regionNames =
  typeof Intl !== "undefined" && "DisplayNames" in Intl
    ? new Intl.DisplayNames(["en"], { type: "region" })
    : null;

function displayName(kind: DemographicKind, name: string) {
  if (kind === "country" && /^[A-Z]{2}$/.test(name)) {
    try {
      return regionNames?.of(name) ?? name;
    } catch {
      return name;
    }
  }
  return name;
}

function formatPercent(share: number) {
  if (share > 0 && share < 0.001) return "<0.1%";
  return `${(share * 100).toFixed(1)}%`;
}

/**
 * Follower demographics as a ranked list of thin horizontal bars:
 * label, bar, share of followers and the exact count from Meta.
 */
export function DemographicBars({ kind, rows, followersCount }: Props) {
  const clean = rows.filter((row) => Number.isFinite(row.value) && row.value > 0);
  if (clean.length === 0) {
    return (
      <div className="h-[300px] flex items-center justify-center text-sm text-gray-500">
        Meta has not reported this breakdown yet.
      </div>
    );
  }

  const rowTotal = clean.reduce((sum, row) => sum + row.value, 0);
  const total = Math.max(followersCount ?? 0, rowTotal);

  // Age keeps its natural order (13-17 ... 65+); everything else is ranked.
  let shown = kind === "age" ? clean : [...clean].sort((a, b) => b.value - a.value);
  let other = 0;
  if (shown.length > MAX_ROWS) {
    shown = shown.slice(0, MAX_ROWS);
  }
  if (kind === "country" || kind === "city") {
    // Meta lists only the top 45 places, so "Other" also covers unlisted places.
    other = total - shown.reduce((sum, row) => sum + row.value, 0);
  }

  const items = [
    ...shown.map((row) => ({ label: displayName(kind, row.name), value: row.value, isOther: false })),
    ...(other > 0 ? [{ label: `Other ${kind === "city" ? "cities" : "countries"}`, value: other, isOther: true }] : []),
  ];

  return (
    <div className="min-h-[300px] flex flex-col justify-center">
      <ul className="space-y-3" aria-label={`Followers by ${kind}`}>
        {items.map((item) => {
          const share = item.value / total;
          return (
            <li
              key={item.label}
              className="group grid grid-cols-[minmax(0,9rem)_1fr_auto] sm:grid-cols-[minmax(0,11rem)_1fr_auto] items-center gap-3"
              aria-label={`${item.label}: ${formatPercent(share)} of followers, ${item.value.toLocaleString("en-IN")} people`}
              title={`${item.label}: ${item.value.toLocaleString("en-IN")} followers`}
            >
              <span className={`truncate text-sm ${item.isOther ? "text-gray-500" : "text-gray-300"}`}>
                {item.label}
              </span>
              <span className="h-2 rounded-full bg-white/5 overflow-hidden" aria-hidden="true">
                <span
                  className={`block h-full rounded-full transition-[width] duration-500 motion-reduce:transition-none ${
                    item.isOther ? "bg-gray-500/60" : "bg-purple-500 group-hover:bg-purple-400"
                  }`}
                  style={{ width: `${Math.max(share * 100, 1)}%` }}
                />
              </span>
              <span className="text-right tabular-nums whitespace-nowrap">
                <span className="text-sm font-semibold text-white">{formatPercent(share)}</span>
                <span className="ml-2 text-xs text-gray-500">{item.value.toLocaleString("en-IN")}</span>
              </span>
            </li>
          );
        })}
      </ul>
      <p className="mt-4 text-xs text-gray-500">
        Share of {total.toLocaleString("en-IN")} followers · Source: Meta follower demographics
      </p>
    </div>
  );
}
