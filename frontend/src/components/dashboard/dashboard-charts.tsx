"use client";

import { useMemo, useState } from "react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import {
  Activity,
  BarChart3,
  Globe2,
  MapPin,
  Monitor,
  Search,
  Smartphone,
  Tablet,
  TrendingUp,
} from "lucide-react";
import clsx from "clsx";
import { DeviceSplitItem, ScanVolumePoint } from "@/types/analytics";

const DEVICE_PALETTE = [
  "#a855f7", // purple-500
  "#6366f1", // indigo-500
  "#e879f9", // fuchsia-400
  "#38bdf8", // sky-400
  "#34d399", // emerald-400
];

type RangeKey = 7 | 14 | 30;
type ChartStyle = "area" | "bar";

interface ScanVolumeCardProps {
  scanVolume: ScanVolumePoint[];
}

export function ScanVolumeCard({ scanVolume }: ScanVolumeCardProps) {
  const [range, setRange] = useState<RangeKey>(30);
  const [chartStyle, setChartStyle] = useState<ChartStyle>("area");

  const series = useMemo(() => {
    const map = new Map<string, number>();
    for (const point of scanVolume) {
      const key = new Date(point.date).toISOString().split("T")[0];
      map.set(key, (map.get(key) ?? 0) + point.scans);
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const points: { iso: string; label: string; scans: number }[] = [];
    for (let i = range - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(today.getDate() - i);
      const iso = d.toISOString().split("T")[0];
      points.push({
        iso,
        label: d.toLocaleDateString(undefined, {
          month: "short",
          day: "numeric",
        }),
        scans: map.get(iso) ?? 0,
      });
    }
    return points;
  }, [scanVolume, range]);

  const stats = useMemo(() => {
    const total = series.reduce((sum, p) => sum + p.scans, 0);
    const peak = series.reduce((max, p) => (p.scans > max ? p.scans : max), 0);
    const avg = series.length ? Math.round((total / series.length) * 10) / 10 : 0;
    return { total, peak, avg };
  }, [series]);

  return (
    <div className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6 transition-colors hover:border-purple-500/40">
      <div className="pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full bg-purple-600/15 blur-3xl" />

      {/* Header */}
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/30 text-purple-300">
            <TrendingUp className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-semibold tracking-tight text-white">
              Scan Activity
            </h3>
            <p className="text-xs text-purple-200/60">
              Daily QR scan trends over the past {range} days
            </p>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-purple-900/40 bg-[#120a2a] p-1">
            {([7, 14, 30] as RangeKey[]).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRange(days)}
                className={clsx(
                  "px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  range === days
                    ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white shadow-xs"
                    : "text-purple-200/60 hover:text-white",
                )}
              >
                {days}D
              </button>
            ))}
          </div>

          <div className="inline-flex rounded-xl border border-purple-900/40 bg-[#120a2a] p-1">
            <button
              type="button"
              onClick={() => setChartStyle("area")}
              aria-label="Area chart"
              className={clsx(
                "flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                chartStyle === "area"
                  ? "bg-[#20144a] text-purple-300"
                  : "text-purple-200/60 hover:text-white",
              )}
            >
              <Activity className="h-3.5 w-3.5" />
              Area
            </button>
            <button
              type="button"
              onClick={() => setChartStyle("bar")}
              aria-label="Bar chart"
              className={clsx(
                "flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                chartStyle === "bar"
                  ? "bg-[#20144a] text-purple-300"
                  : "text-purple-200/60 hover:text-white",
              )}
            >
              <BarChart3 className="h-3.5 w-3.5" />
              Bar
            </button>
          </div>
        </div>
      </div>

      {/* Period Summary */}
      <div className="grid grid-cols-3 gap-3 mb-5">
        <div className="group rounded-xl border border-purple-900/40 bg-[#130b2c]/80 px-3.5 py-2.5 transition-all hover:border-purple-500/40 hover:bg-[#1a0f3b]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-wider text-purple-300/60">
              Period Scans
            </p>
            <span className="text-[10px] font-semibold text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity">
              Last {range}d
            </span>
          </div>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-white">
            {stats.total.toLocaleString()}
          </p>
        </div>
        <div className="group rounded-xl border border-purple-900/40 bg-[#130b2c]/80 px-3.5 py-2.5 transition-all hover:border-purple-500/40 hover:bg-[#1a0f3b]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-wider text-purple-300/60">
              Daily Peak
            </p>
            <span className="text-[10px] font-semibold text-purple-400 opacity-0 group-hover:opacity-100 transition-opacity">
              Highest
            </span>
          </div>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-purple-300">
            {stats.peak.toLocaleString()}
          </p>
        </div>
        <div className="group rounded-xl border border-purple-900/40 bg-[#130b2c]/80 px-3.5 py-2.5 transition-all hover:border-purple-500/40 hover:bg-[#1a0f3b]">
          <div className="flex items-center justify-between">
            <p className="text-[11px] font-medium uppercase tracking-wider text-purple-300/60">
              Daily Average
            </p>
            <span className="text-[10px] font-semibold text-indigo-400 opacity-0 group-hover:opacity-100 transition-opacity">
              Per day
            </span>
          </div>
          <p className="mt-0.5 text-lg font-bold tabular-nums text-indigo-300">
            {stats.avg.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Chart */}
      <div className="h-[285px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          {chartStyle === "area" ? (
            <AreaChart
              data={series}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="scanAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" stopOpacity={0.38} />
                  <stop offset="60%" stopColor="#6366f1" stopOpacity={0.12} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="scanLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#c084fc" />
                  <stop offset="50%" stopColor="#e879f9" />
                  <stop offset="100%" stopColor="#818cf8" />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#2a1c50"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                stroke="#7c6f9e"
                tick={{ fill: "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />
              <YAxis
                stroke="#7c6f9e"
                tick={{ fill: "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ stroke: "#a855f7", strokeDasharray: "4 4" }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="rounded-xl border border-purple-500/35 bg-[#120a2a]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
                      <p className="text-[11px] font-medium text-purple-200/70">
                        {label}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white tabular-nums">
                        {Number(payload[0].value ?? 0).toLocaleString()}{" "}
                        <span className="text-xs font-medium text-purple-300">
                          scans
                        </span>
                      </p>
                    </div>
                  );
                }}
              />
              <Area
                type="monotone"
                dataKey="scans"
                stroke="url(#scanLineGrad)"
                strokeWidth={2.5}
                fill="url(#scanAreaGrad)"
                activeDot={{
                  r: 5,
                  fill: "#e879f9",
                  stroke: "#0c081e",
                  strokeWidth: 2,
                }}
              />
            </AreaChart>
          ) : (
            <BarChart
              data={series}
              margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
            >
              <defs>
                <linearGradient id="scanBarGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#a855f7" />
                  <stop offset="100%" stopColor="#4f46e5" />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#2a1c50"
                vertical={false}
              />
              <XAxis
                dataKey="label"
                stroke="#7c6f9e"
                tick={{ fill: "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />
              <YAxis
                stroke="#7c6f9e"
                tick={{ fill: "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(139, 92, 246, 0.08)" }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div className="rounded-xl border border-purple-500/35 bg-[#120a2a]/95 px-3.5 py-2.5 shadow-2xl backdrop-blur-md">
                      <p className="text-[11px] font-medium text-purple-200/70">
                        {label}
                      </p>
                      <p className="mt-0.5 text-sm font-bold text-white tabular-nums">
                        {Number(payload[0].value ?? 0).toLocaleString()}{" "}
                        <span className="text-xs font-medium text-purple-300">
                          scans
                        </span>
                      </p>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="scans"
                fill="url(#scanBarGrad)"
                radius={[6, 6, 0, 0]}
                maxBarSize={26}
              />
            </BarChart>
          )}
        </ResponsiveContainer>
      </div>
    </div>
  );
}

interface DeviceSplitCardProps {
  deviceSplit: DeviceSplitItem[];
}

function getDeviceIcon(device: string) {
  const lower = device.toLowerCase();
  if (lower.includes("mobile") || lower.includes("phone")) return Smartphone;
  if (lower.includes("tablet") || lower.includes("ipad")) return Tablet;
  return Monitor;
}

export function DeviceSplitCard({ deviceSplit }: DeviceSplitCardProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  const totalDeviceScans = useMemo(
    () => deviceSplit.reduce((sum, d) => sum + d.scans, 0),
    [deviceSplit],
  );

  const focused =
    activeIndex !== null && deviceSplit[activeIndex]
      ? deviceSplit[activeIndex]
      : null;

  return (
    <div className="rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6 flex flex-col justify-between transition-colors hover:border-purple-500/40">
      <div className="flex items-center gap-2.5 mb-4">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/30 text-indigo-300">
          <Smartphone className="h-4 w-4" />
        </span>
        <div>
          <h3 className="text-base font-semibold tracking-tight text-white">
            Device Distribution
          </h3>
          <p className="text-xs text-purple-200/60">
            Scans grouped by device category
          </p>
        </div>
      </div>

      {deviceSplit.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-purple-900/40 bg-[#130b2c] text-purple-400/60 mb-3">
            <Smartphone className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-purple-200">
            No device data available yet
          </p>
          <p className="mt-1 text-xs text-purple-300/50 max-w-52">
            Device insights will appear automatically once scans are recorded.
          </p>
        </div>
      ) : (
        <>
          <div className="relative h-[205px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={deviceSplit}
                  dataKey="scans"
                  nameKey="device"
                  innerRadius={60}
                  outerRadius={86}
                  paddingAngle={4}
                  stroke="none"
                  onMouseEnter={(_, idx) => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                >
                  {deviceSplit.map((entry, idx) => (
                    <Cell
                      key={entry.device}
                      fill={DEVICE_PALETTE[idx % DEVICE_PALETTE.length]}
                      opacity={
                        activeIndex === null || activeIndex === idx ? 1 : 0.35
                      }
                      style={{ cursor: "pointer", transition: "opacity 200ms" }}
                    />
                  ))}
                </Pie>
              </PieChart>
            </ResponsiveContainer>

            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-2xl font-bold tabular-nums text-white">
                {focused
                  ? `${focused.percent}%`
                  : totalDeviceScans.toLocaleString()}
              </span>
              <span className="text-[11px] font-medium text-purple-200/70 capitalize max-w-28 truncate">
                {focused ? focused.device : "Total Scans"}
              </span>
            </div>
          </div>

          <div className="mt-4 space-y-2">
            {deviceSplit.map((item, idx) => {
              const Icon = getDeviceIcon(item.device);
              const color = DEVICE_PALETTE[idx % DEVICE_PALETTE.length];
              const isSelected = activeIndex === idx;

              return (
                <button
                  key={item.device}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onMouseLeave={() => setActiveIndex(null)}
                  onClick={() =>
                    setActiveIndex((prev) => (prev === idx ? null : idx))
                  }
                  className={clsx(
                    "w-full rounded-xl border px-3 py-2 text-left transition-all cursor-pointer",
                    isSelected
                      ? "border-purple-500/50 bg-[#1e1346]"
                      : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40",
                  )}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <Icon className="h-3.5 w-3.5 text-purple-300/60 shrink-0" />
                      <span className="font-semibold text-purple-100 capitalize truncate">
                        {item.device}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span className="text-purple-300/60">
                        {item.scans.toLocaleString()}
                      </span>
                      <span className="font-bold text-white">
                        {item.percent}%
                      </span>
                    </div>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#110a26]">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${Math.min(100, Math.max(4, item.percent))}%`,
                        backgroundColor: color,
                      }}
                    />
                  </div>
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

interface TopLocationsCardProps {
  locations: {
    city: string;
    country: string;
    scans: number;
    percent: number;
  }[];
}

export function TopLocationsCard({ locations }: TopLocationsCardProps) {
  const [query, setQuery] = useState("");
  const [mode, setMode] = useState<"list" | "chart">("list");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = locations.map((loc) => ({
      ...loc,
      label: `${loc.city}, ${loc.country}`,
    }));
    if (!q) return list.slice(0, 8);
    return list
      .filter((loc) => loc.label.toLowerCase().includes(q))
      .slice(0, 8);
  }, [locations, query]);

  const maxScans = useMemo(
    () => Math.max(1, ...filtered.map((l) => l.scans)),
    [filtered],
  );

  return (
    <div className="rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6 transition-colors hover:border-purple-500/40">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/30 text-indigo-300">
            <Globe2 className="h-4 w-4" />
          </span>
          <div>
            <h3 className="text-base font-semibold tracking-tight text-white">
              Top Locations
            </h3>
            <p className="text-xs text-purple-200/60">
              Cities and countries with the most scans
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-purple-400/50" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter location..."
              className="h-8 w-36 sm:w-44 rounded-lg border border-purple-900/50 bg-[#120a2a] pl-8 pr-2.5 text-xs text-slate-100 placeholder:text-purple-300/40 outline-none focus:border-purple-400 transition"
            />
          </div>

          <div className="inline-flex rounded-lg border border-purple-900/40 bg-[#120a2a] p-0.5">
            <button
              type="button"
              onClick={() => setMode("list")}
              className={clsx(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer",
                mode === "list"
                  ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white"
                  : "text-purple-200/60 hover:text-white",
              )}
            >
              List
            </button>
            <button
              type="button"
              onClick={() => setMode("chart")}
              className={clsx(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer",
                mode === "chart"
                  ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white"
                  : "text-purple-200/60 hover:text-white",
              )}
            >
              Chart
            </button>
          </div>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-purple-900/40 bg-[#130b2c] text-purple-400/60 mb-3">
            <MapPin className="h-5 w-5" />
          </div>
          <p className="text-sm font-semibold text-purple-200">
            {query ? "No matching locations" : "No location data recorded yet"}
          </p>
          <p className="mt-1 text-xs text-purple-300/50">
            {query
              ? "Try searching with a different city or country."
              : "Location analytics appear here as users scan your QR codes."}
          </p>
        </div>
      ) : mode === "list" ? (
        <div className="space-y-2.5">
          {filtered.map((loc, idx) => (
            <div
              key={`${loc.city}-${loc.country}-${idx}`}
              className="rounded-xl border border-purple-900/35 bg-[#130b2c]/80 px-3.5 py-2.5 transition hover:border-purple-500/40"
            >
              <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="flex h-5 w-5 items-center justify-center rounded-md bg-purple-500/15 border border-purple-500/25 text-[10px] font-bold text-purple-300 shrink-0">
                    {idx + 1}
                  </span>
                  <span className="font-semibold text-white truncate">
                    {loc.city}
                  </span>
                  <span className="text-purple-200/60 truncate">{loc.country}</span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span className="text-purple-100 font-semibold">
                    {loc.scans.toLocaleString()} scans
                  </span>
                  <span className="rounded-md bg-purple-500/15 px-1.5 py-0.5 text-[10px] font-bold text-purple-300">
                    {loc.percent}%
                  </span>
                </div>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#110a26]">
                <div
                  className="h-full rounded-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500 transition-all duration-500"
                  style={{
                    width: `${Math.max(5, Math.round((loc.scans / maxScans) * 100))}%`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="h-[280px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={filtered}
              layout="vertical"
              margin={{ top: 4, right: 16, left: 10, bottom: 4 }}
            >
              <defs>
                <linearGradient id="locBarGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#9333ea" />
                  <stop offset="100%" stopColor="#4f46e5" />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="#2a1c50"
                horizontal={false}
              />
              <XAxis
                type="number"
                stroke="#7c6f9e"
                tick={{ fill: "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={130}
                stroke="#7c6f9e"
                tick={{ fill: "#cbd5e1", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: "rgba(139, 92, 246, 0.08)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as {
                    label: string;
                    scans: number;
                    percent: number;
                  };
                  return (
                    <div className="rounded-xl border border-purple-500/35 bg-[#120a2a]/95 px-3 py-2 shadow-2xl">
                      <p className="text-xs font-semibold text-white">
                        {row.label}
                      </p>
                      <p className="text-xs text-purple-300 mt-0.5">
                        {row.scans.toLocaleString()} scans ({row.percent}%)
                      </p>
                    </div>
                  );
                }}
              />
              <Bar
                dataKey="scans"
                fill="url(#locBarGrad)"
                radius={[0, 6, 6, 0]}
                barSize={18}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
