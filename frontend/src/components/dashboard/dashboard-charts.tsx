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
  ArrowRight,
  BarChart3,
  Globe2,
  MapPin,
  Monitor,
  Search,
  Smartphone,
  Sparkles,
  Tablet,
  TrendingUp,
} from "lucide-react";
import clsx from "clsx";
import { DeviceSplitItem, ScanVolumePoint } from "@/types/analytics";
import { useUIStore } from "@/stores/ui.store";
import { useMounted } from "@/hooks/use-mounted";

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
  const theme = useUIStore((s) => s.theme);
  const mounted = useMounted();
  const isLight = mounted && theme === "light";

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
    <div
      className={clsx(
        "relative overflow-hidden rounded-2xl border backdrop-blur-md p-4 sm:p-6 transition-colors duration-200",
        isLight
          ? "bg-white border-slate-200/90 text-slate-900 shadow-sm hover:border-purple-300"
          : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20 hover:border-purple-500/40",
      )}
    >
      <div
        className={clsx(
          "pointer-events-none absolute -right-24 -top-24 h-56 w-56 rounded-full blur-3xl",
          isLight ? "bg-purple-300/25" : "bg-purple-600/15",
        )}
      />

      {/* Header */}
      <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <span
            className={clsx(
              "flex h-9 w-9 items-center justify-center rounded-xl border",
              isLight
                ? "border-slate-200 bg-slate-100 text-black"
                : "border-purple-500/30 bg-linear-to-br from-purple-600/20 to-indigo-600/20 text-white",
            )}
          >
            <TrendingUp className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
          </span>
          <div>
            <h3
              className={clsx(
                "text-base font-semibold tracking-tight",
                isLight ? "text-slate-900" : "text-white",
              )}
            >
              Scan Activity
            </h3>
            <p
              className={clsx(
                "text-xs",
                isLight ? "text-slate-500" : "text-purple-200/60",
              )}
            >
              Daily QR scan trends over the past {range} days
            </p>
          </div>
        </div>

        {/* Interactive Controls */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className={clsx(
              "inline-flex rounded-xl border p-1",
              isLight
                ? "border-slate-200 bg-slate-100"
                : "border-purple-900/40 bg-[#120a2a]",
            )}
          >
            {([7, 14, 30] as RangeKey[]).map((days) => (
              <button
                key={days}
                type="button"
                onClick={() => setRange(days)}
                className={clsx(
                  "px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  range === days
                    ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white shadow-xs"
                    : isLight
                      ? "text-slate-600 hover:text-slate-900"
                      : "text-purple-200/60 hover:text-white",
                )}
              >
                {days}D
              </button>
            ))}
          </div>

          <div
            className={clsx(
              "inline-flex rounded-xl border p-1",
              isLight
                ? "border-slate-200 bg-slate-100"
                : "border-purple-900/40 bg-[#120a2a]",
            )}
          >
            <button
              type="button"
              onClick={() => setChartStyle("area")}
              aria-label="Area chart"
              className={clsx(
                "flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                chartStyle === "area"
                  ? isLight
                    ? "bg-white text-black shadow-xs"
                    : "bg-[#20144a] text-white"
                  : isLight
                    ? "text-slate-600 hover:text-slate-900"
                    : "text-purple-200/60 hover:text-white",
              )}
            >
              <Activity className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
              Area
            </button>
            <button
              type="button"
              onClick={() => setChartStyle("bar")}
              aria-label="Bar chart"
              className={clsx(
                "flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                chartStyle === "bar"
                  ? isLight
                    ? "bg-white text-black shadow-xs"
                    : "bg-[#20144a] text-white"
                  : isLight
                    ? "text-slate-600 hover:text-slate-900"
                    : "text-purple-200/60 hover:text-white",
              )}
            >
              <BarChart3 className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
              Bar
            </button>
          </div>
        </div>
      </div>

      {/* Period Summary with Hover Icons and Text */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 sm:gap-3 mb-5">
        <div
          className={clsx(
            "group rounded-xl border px-3.5 py-2.5 transition-all",
            isLight
              ? "border-slate-200/80 bg-slate-50/80 hover:border-purple-300 hover:bg-purple-50/40 hover:shadow-xs"
              : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3b]",
          )}
        >
          <div className="flex items-center justify-between min-h-[18px]">
            <p
              className={clsx(
                "text-[11px] font-medium uppercase tracking-wider transition-opacity duration-200 group-hover:opacity-0",
                isLight ? "text-slate-500" : "text-purple-300/60",
              )}
            >
              Period Scans
            </p>
            <span
              className={clsx(
                "inline-flex items-center gap-1 text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap",
                isLight ? "text-black" : "text-white",
              )}
            >
              <Activity className={clsx("h-3 w-3 animate-pulse", isLight ? "text-black" : "text-white")} />
              Last {range}d
              <ArrowRight className={clsx("h-3 w-3 transition-transform group-hover:translate-x-0.5", isLight ? "text-black" : "text-white")} />
            </span>
          </div>
          <p
            className={clsx(
              "mt-0.5 text-lg font-bold tabular-nums",
              isLight ? "text-slate-900" : "text-white",
            )}
          >
            {stats.total.toLocaleString()}
          </p>
        </div>

        <div
          className={clsx(
            "group rounded-xl border px-3.5 py-2.5 transition-all",
            isLight
              ? "border-slate-200/80 bg-slate-50/80 hover:border-purple-300 hover:bg-purple-50/40 hover:shadow-xs"
              : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3b]",
          )}
        >
          <div className="flex items-center justify-between min-h-[18px]">
            <p
              className={clsx(
                "text-[11px] font-medium uppercase tracking-wider transition-opacity duration-200 group-hover:opacity-0",
                isLight ? "text-slate-500" : "text-purple-300/60",
              )}
            >
              Daily Peak
            </p>
            <span
              className={clsx(
                "inline-flex items-center gap-1 text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap",
                isLight ? "text-black" : "text-white",
              )}
            >
              <TrendingUp className={clsx("h-3 w-3 animate-pulse", isLight ? "text-black" : "text-white")} />
              Peak rate
              <ArrowRight className={clsx("h-3 w-3 transition-transform group-hover:translate-x-0.5", isLight ? "text-black" : "text-white")} />
            </span>
          </div>
          <p
            className={clsx(
              "mt-0.5 text-lg font-bold tabular-nums",
              isLight ? "text-purple-700" : "text-purple-300",
            )}
          >
            {stats.peak.toLocaleString()}
          </p>
        </div>

        <div
          className={clsx(
            "group rounded-xl border px-3.5 py-2.5 transition-all",
            isLight
              ? "border-slate-200/80 bg-slate-50/80 hover:border-indigo-300 hover:bg-indigo-50/40 hover:shadow-xs"
              : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3b]",
          )}
        >
          <div className="flex items-center justify-between min-h-[18px]">
            <p
              className={clsx(
                "text-[11px] font-medium uppercase tracking-wider transition-opacity duration-200 group-hover:opacity-0",
                isLight ? "text-slate-500" : "text-purple-300/60",
              )}
            >
              Daily Average
            </p>
            <span
              className={clsx(
                "inline-flex items-center gap-1 text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap",
                isLight ? "text-black" : "text-white",
              )}
            >
              <Sparkles className={clsx("h-3 w-3 animate-pulse", isLight ? "text-black" : "text-white")} />
              Daily avg
              <ArrowRight className={clsx("h-3 w-3 transition-transform group-hover:translate-x-0.5", isLight ? "text-black" : "text-white")} />
            </span>
          </div>
          <p
            className={clsx(
              "mt-0.5 text-lg font-bold tabular-nums",
              isLight ? "text-indigo-700" : "text-indigo-300",
            )}
          >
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
                  <stop offset="0%" stopColor="#a855f7" stopOpacity={isLight ? 0.25 : 0.38} />
                  <stop offset="60%" stopColor="#6366f1" stopOpacity={isLight ? 0.08 : 0.12} />
                  <stop offset="100%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="scanLineGrad" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="#9333ea" />
                  <stop offset="50%" stopColor="#c026d3" />
                  <stop offset="100%" stopColor="#6366f1" />
                </linearGradient>
              </defs>
              <CartesianGrid
                strokeDasharray="3 3"
                stroke={isLight ? "#e2e8f0" : "#2a1c50"}
                vertical={false}
              />
              <XAxis
                dataKey="label"
                stroke={isLight ? "#94a3b8" : "#7c6f9e"}
                tick={{ fill: isLight ? "#64748b" : "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />
              <YAxis
                stroke={isLight ? "#94a3b8" : "#7c6f9e"}
                tick={{ fill: isLight ? "#64748b" : "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ stroke: "#a855f7", strokeDasharray: "4 4" }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div
                      className={clsx(
                        "rounded-xl border px-3.5 py-2.5 shadow-xl backdrop-blur-md",
                        isLight
                          ? "border-slate-200 bg-white/95 text-slate-900 shadow-slate-200/50"
                          : "border-purple-500/35 bg-[#120a2a]/95 text-white shadow-2xl",
                      )}
                    >
                      <p
                        className={clsx(
                          "text-[11px] font-medium",
                          isLight ? "text-slate-500" : "text-purple-200/70",
                        )}
                      >
                        {label}
                      </p>
                      <p
                        className={clsx(
                          "mt-0.5 text-sm font-bold tabular-nums",
                          isLight ? "text-slate-900" : "text-white",
                        )}
                      >
                        {Number(payload[0].value ?? 0).toLocaleString()}{" "}
                        <span
                          className={clsx(
                            "text-xs font-medium",
                            isLight ? "text-purple-700" : "text-purple-300",
                          )}
                        >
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
                  stroke: isLight ? "#ffffff" : "#0c081e",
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
                stroke={isLight ? "#e2e8f0" : "#2a1c50"}
                vertical={false}
              />
              <XAxis
                dataKey="label"
                stroke={isLight ? "#94a3b8" : "#7c6f9e"}
                tick={{ fill: isLight ? "#64748b" : "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                minTickGap={20}
              />
              <YAxis
                stroke={isLight ? "#94a3b8" : "#7c6f9e"}
                tick={{ fill: isLight ? "#64748b" : "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
                allowDecimals={false}
              />
              <Tooltip
                cursor={{ fill: isLight ? "rgba(147, 51, 234, 0.05)" : "rgba(139, 92, 246, 0.08)" }}
                content={({ active, payload, label }) => {
                  if (!active || !payload?.length) return null;
                  return (
                    <div
                      className={clsx(
                        "rounded-xl border px-3.5 py-2.5 shadow-xl backdrop-blur-md",
                        isLight
                          ? "border-slate-200 bg-white/95 text-slate-900 shadow-slate-200/50"
                          : "border-purple-500/35 bg-[#120a2a]/95 text-white shadow-2xl",
                      )}
                    >
                      <p
                        className={clsx(
                          "text-[11px] font-medium",
                          isLight ? "text-slate-500" : "text-purple-200/70",
                        )}
                      >
                        {label}
                      </p>
                      <p
                        className={clsx(
                          "mt-0.5 text-sm font-bold tabular-nums",
                          isLight ? "text-slate-900" : "text-white",
                        )}
                      >
                        {Number(payload[0].value ?? 0).toLocaleString()}{" "}
                        <span
                          className={clsx(
                            "text-xs font-medium",
                            isLight ? "text-purple-700" : "text-purple-300",
                          )}
                        >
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
  const theme = useUIStore((s) => s.theme);
  const mounted = useMounted();
  const isLight = mounted && theme === "light";

  const totalDeviceScans = useMemo(
    () => deviceSplit.reduce((sum, d) => sum + d.scans, 0),
    [deviceSplit],
  );

  const focused =
    activeIndex !== null && deviceSplit[activeIndex]
      ? deviceSplit[activeIndex]
      : null;

  return (
    <div
      className={clsx(
        "rounded-2xl border backdrop-blur-md p-6 flex flex-col justify-between transition-colors duration-200",
        isLight
          ? "bg-white border-slate-200/90 text-slate-900 shadow-sm hover:border-purple-300"
          : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20 hover:border-purple-500/40",
      )}
    >
      <div className="flex items-center gap-2.5 mb-4">
        <span
          className={clsx(
            "flex h-9 w-9 items-center justify-center rounded-xl border",
            isLight
              ? "border-slate-200 bg-slate-100 text-black"
              : "border-purple-500/30 bg-linear-to-br from-purple-600/20 to-indigo-600/20 text-white",
          )}
        >
          <Smartphone className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
        </span>
        <div>
          <h3
            className={clsx(
              "text-base font-semibold tracking-tight",
              isLight ? "text-slate-900" : "text-white",
            )}
          >
            Device Distribution
          </h3>
          <p
            className={clsx(
              "text-xs",
              isLight ? "text-slate-500" : "text-purple-200/60",
            )}
          >
            Scans grouped by device category
          </p>
        </div>
      </div>

      {deviceSplit.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center py-14 text-center">
          <div
            className={clsx(
              "flex h-12 w-12 items-center justify-center rounded-xl border mb-3",
              isLight
                ? "border-slate-200 bg-slate-100 text-black"
                : "border-purple-900/40 bg-[#130b2c] text-white",
            )}
          >
            <Smartphone className={clsx("h-5 w-5", isLight ? "text-black" : "text-white")} />
          </div>
          <p
            className={clsx(
              "text-sm font-semibold",
              isLight ? "text-slate-700" : "text-purple-200",
            )}
          >
            No device data available yet
          </p>
          <p
            className={clsx(
              "mt-1 text-xs max-w-52",
              isLight ? "text-slate-500" : "text-purple-300/50",
            )}
          >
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
              <span
                className={clsx(
                  "text-2xl font-bold tabular-nums",
                  isLight ? "text-slate-900" : "text-white",
                )}
              >
                {focused
                  ? `${focused.percent}%`
                  : totalDeviceScans.toLocaleString()}
              </span>
              <span
                className={clsx(
                  "text-[11px] font-medium capitalize max-w-28 truncate",
                  isLight ? "text-slate-500" : "text-purple-200/70",
                )}
              >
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
                      ? isLight
                        ? "border-purple-400 bg-purple-50/70 shadow-xs"
                        : "border-purple-500/50 bg-[#1e1346]"
                      : isLight
                        ? "border-slate-200/80 bg-slate-50/80 hover:border-purple-300 hover:bg-white hover:shadow-xs"
                        : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40",
                  )}
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0"
                        style={{ backgroundColor: color }}
                      />
                      <Icon
                        className={clsx(
                          "h-3.5 w-3.5 shrink-0",
                          isLight ? "text-black" : "text-white",
                        )}
                      />
                      <span
                        className={clsx(
                          "font-semibold capitalize truncate",
                          isLight ? "text-slate-800" : "text-purple-100",
                        )}
                      >
                        {item.device}
                      </span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0 tabular-nums">
                      <span
                        className={clsx(
                          isLight ? "text-slate-500" : "text-purple-300/60",
                        )}
                      >
                        {item.scans.toLocaleString()}
                      </span>
                      <span
                        className={clsx(
                          "font-bold",
                          isLight ? "text-slate-900" : "text-white",
                        )}
                      >
                        {item.percent}%
                      </span>
                    </div>
                  </div>
                  <div
                    className={clsx(
                      "h-1.5 w-full overflow-hidden rounded-full",
                      isLight ? "bg-slate-200" : "bg-[#110a26]",
                    )}
                  >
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
  const theme = useUIStore((s) => s.theme);
  const mounted = useMounted();
  const isLight = mounted && theme === "light";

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
    <div
      className={clsx(
        "rounded-2xl border backdrop-blur-md p-6 transition-colors duration-200",
        isLight
          ? "bg-white border-slate-200/90 text-slate-900 shadow-sm hover:border-purple-300"
          : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20 hover:border-purple-500/40",
      )}
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
        <div className="flex items-center gap-2.5">
          <span
            className={clsx(
              "flex h-9 w-9 items-center justify-center rounded-xl border",
              isLight
                ? "border-slate-200 bg-slate-100 text-black"
                : "border-purple-500/30 bg-linear-to-br from-purple-600/20 to-indigo-600/20 text-white",
            )}
          >
            <Globe2 className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
          </span>
          <div>
            <h3
              className={clsx(
                "text-base font-semibold tracking-tight",
                isLight ? "text-slate-900" : "text-white",
              )}
            >
              Top Locations
            </h3>
            <p
              className={clsx(
                "text-xs",
                isLight ? "text-slate-500" : "text-purple-200/60",
              )}
            >
              Cities and countries with the most scans
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="relative">
            <Search
              className={clsx(
                "pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2",
                isLight ? "text-black" : "text-white",
              )}
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter location..."
              className={clsx(
                "h-8 w-36 sm:w-44 rounded-lg border pl-8 pr-2.5 text-xs outline-none transition",
                isLight
                  ? "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-purple-500 focus:bg-white"
                  : "border-purple-900/50 bg-[#120a2a] text-slate-100 placeholder:text-purple-300/40 focus:border-purple-400",
              )}
            />
          </div>

          <div
            className={clsx(
              "inline-flex rounded-lg border p-0.5",
              isLight
                ? "border-slate-200 bg-slate-100"
                : "border-purple-900/40 bg-[#120a2a]",
            )}
          >
            <button
              type="button"
              onClick={() => setMode("list")}
              className={clsx(
                "px-2.5 py-1 rounded-md text-xs font-semibold transition cursor-pointer",
                mode === "list"
                  ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white shadow-xs"
                  : isLight
                    ? "text-slate-600 hover:text-slate-900"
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
                  ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white shadow-xs"
                  : isLight
                    ? "text-slate-600 hover:text-slate-900"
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
          <div
            className={clsx(
              "flex h-12 w-12 items-center justify-center rounded-xl border mb-3",
              isLight
                ? "border-slate-200 bg-slate-100 text-black"
                : "border-purple-900/40 bg-[#130b2c] text-white",
            )}
          >
            <MapPin className={clsx("h-5 w-5", isLight ? "text-black" : "text-white")} />
          </div>
          <p
            className={clsx(
              "text-sm font-semibold",
              isLight ? "text-slate-700" : "text-purple-200",
            )}
          >
            {query ? "No matching locations" : "No location data recorded yet"}
          </p>
          <p
            className={clsx(
              "mt-1 text-xs",
              isLight ? "text-slate-500" : "text-purple-300/50",
            )}
          >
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
              className={clsx(
                "rounded-xl border px-3.5 py-2.5 transition",
                isLight
                  ? "border-slate-200/80 bg-slate-50/70 hover:border-purple-300 hover:bg-white hover:shadow-xs"
                  : "border-purple-900/35 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3b]",
              )}
            >
              <div className="flex items-center justify-between gap-2 text-xs mb-1.5">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span
                    className={clsx(
                      "flex h-5 w-5 items-center justify-center rounded-md border text-[10px] font-bold shrink-0",
                      isLight
                        ? "border-purple-200 bg-purple-100 text-purple-700"
                        : "border-purple-500/25 bg-purple-500/15 text-purple-300",
                    )}
                  >
                    {idx + 1}
                  </span>
                  <span
                    className={clsx(
                      "font-semibold truncate",
                      isLight ? "text-slate-900" : "text-white",
                    )}
                  >
                    {loc.city}
                  </span>
                  <span
                    className={clsx(
                      "truncate",
                      isLight ? "text-slate-500" : "text-purple-200/60",
                    )}
                  >
                    {loc.country}
                  </span>
                </div>
                <div className="flex items-center gap-2.5 shrink-0 tabular-nums">
                  <span
                    className={clsx(
                      "font-semibold",
                      isLight ? "text-slate-800" : "text-purple-100",
                    )}
                  >
                    {loc.scans.toLocaleString()} scans
                  </span>
                  <span
                    className={clsx(
                      "rounded-md px-1.5 py-0.5 text-[10px] font-bold",
                      isLight
                        ? "bg-purple-100 text-purple-700"
                        : "bg-purple-500/15 text-purple-300",
                    )}
                  >
                    {loc.percent}%
                  </span>
                </div>
              </div>
              <div
                className={clsx(
                  "h-1.5 w-full overflow-hidden rounded-full",
                  isLight ? "bg-slate-200" : "bg-[#110a26]",
                )}
              >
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
                stroke={isLight ? "#e2e8f0" : "#2a1c50"}
                horizontal={false}
              />
              <XAxis
                type="number"
                stroke={isLight ? "#94a3b8" : "#7c6f9e"}
                tick={{ fill: isLight ? "#64748b" : "#b5a8db", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                type="category"
                dataKey="label"
                width={130}
                stroke={isLight ? "#94a3b8" : "#7c6f9e"}
                tick={{ fill: isLight ? "#475569" : "#cbd5e1", fontSize: 11 }}
                tickLine={false}
                axisLine={false}
              />
              <Tooltip
                cursor={{ fill: isLight ? "rgba(147, 51, 234, 0.05)" : "rgba(139, 92, 246, 0.08)" }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const row = payload[0].payload as {
                    label: string;
                    scans: number;
                    percent: number;
                  };
                  return (
                    <div
                      className={clsx(
                        "rounded-xl border px-3 py-2 shadow-xl",
                        isLight
                          ? "border-slate-200 bg-white/95 text-slate-900 shadow-slate-200/50"
                          : "border-purple-500/35 bg-[#120a2a]/95 text-white shadow-2xl",
                      )}
                    >
                      <p
                        className={clsx(
                          "text-xs font-semibold",
                          isLight ? "text-slate-900" : "text-white",
                        )}
                      >
                        {row.label}
                      </p>
                      <p
                        className={clsx(
                          "text-xs mt-0.5",
                          isLight ? "text-purple-700" : "text-purple-300",
                        )}
                      >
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
