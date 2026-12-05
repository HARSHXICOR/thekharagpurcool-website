"use client";

import { useState } from "react";
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

export type FollowerPeriod = {
  start: string;
  end: string;
  label: string;
  gained: number;
  lost: number;
  net: number;
  followers: number;
};

export type FollowerGrowth = {
  weekly: FollowerPeriod[];
  monthly: FollowerPeriod[];
};

const RANGES = [
  { key: "weekly", label: "Weekly", caption: "last 12 weeks" },
  { key: "monthly", label: "Monthly", caption: "last 12 months" },
] as const;
type RangeKey = (typeof RANGES)[number]["key"];

const exact = new Intl.NumberFormat("en-IN");
const compact = new Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 });
const signed = (n: number) => (n > 0 ? `+${exact.format(n)}` : n < 0 ? `−${exact.format(-n)}` : "0");

function PeriodTooltip({ active, payload }: { active?: boolean; payload?: { payload: FollowerPeriod }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const fmt = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return (
    <div className="rounded-lg border border-white/10 bg-[#1a1a24]/95 px-3 py-2 text-xs shadow-lg">
      <div className="text-gray-400 mb-1">
        {fmt(p.start)} – {fmt(p.end)}
      </div>
      <div className="text-sm text-white tabular-nums mb-1">{exact.format(p.followers)} followers</div>
      <div className="grid grid-cols-[auto_auto] gap-x-3 tabular-nums text-gray-300">
        <span>Followed</span>
        <span className="text-right">+{exact.format(p.gained)}</span>
        <span>Unfollowed</span>
        <span className="text-right">−{exact.format(p.lost)}</span>
        <span className="text-white">Net</span>
        <span className="text-right text-white">{signed(p.net)}</span>
      </div>
    </div>
  );
}

/** Follower total at the end of each week or month, from Meta's follows and unfollows. */
export function FollowerGrowthChart({ data }: { data: FollowerGrowth }) {
  const [range, setRange] = useState<RangeKey>("weekly");
  const rows = data[range];
  const totalNet = rows.reduce((sum, r) => sum + r.net, 0);
  const caption = RANGES.find((r) => r.key === range)!.caption;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex gap-2" role="group" aria-label="Follower growth period">
          {RANGES.map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setRange(key)}
              aria-pressed={range === key}
              className={`min-h-11 px-4 rounded-full text-sm transition-all ${
                range === key ? "gradient-purple-teal" : "glass-light hover:glass"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        {rows.length > 0 && (
          <div className="text-sm text-gray-400 tabular-nums">
            <span className="text-white">{signed(totalNet)}</span> followers, {caption}
          </div>
        )}
      </div>

      {rows.length === 0 ? (
        <div className="h-[260px] flex items-center justify-center text-sm text-gray-500 bg-black/20 rounded-xl border border-white/5">
          Follower history will appear after the next Meta sync.
        </div>
      ) : (
        <ResponsiveContainer width="100%" height={260}>
          <LineChart data={rows} margin={{ top: 8, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid stroke="rgba(255,255,255,0.08)" vertical={false} />
            <XAxis dataKey="label" stroke="#999" tick={{ fontSize: 12 }} tickLine={false} interval="preserveStartEnd" />
            <YAxis
              stroke="#999"
              tick={{ fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              width={48}
              domain={["dataMin - 100", "dataMax + 100"]}
              tickFormatter={(v: number) => compact.format(v)}
            />
            <Tooltip content={<PeriodTooltip />} cursor={{ stroke: "rgba(255,255,255,0.2)" }} />
            <Line
              type="monotone"
              dataKey="followers"
              stroke="#a855f7"
              strokeWidth={2}
              dot={{ r: 3, fill: "#a855f7", strokeWidth: 0 }}
              activeDot={{ r: 5, stroke: "#0a0a0f", strokeWidth: 2 }}
            />
          </LineChart>
        </ResponsiveContainer>
      )}
    </div>
  );
}
