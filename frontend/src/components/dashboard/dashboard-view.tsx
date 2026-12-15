"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { toast } from "sonner";
import {
  ArrowRight,
  BarChart2,
  Check,
  Copy,
  CreditCard,
  ExternalLink,
  Eye,
  Folder,
  FolderOpen,
  Layers,
  LayoutGrid,
  Plus,
  QrCode,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  TrendingDown,
  TrendingUp,
  Trophy,
  Users,
} from "lucide-react";
import { useMounted } from "@/hooks/use-mounted";

import { getWorkspaceDashboard } from "@/services/analytics.service";
import { getUsers } from "@/services/user.service";
import { listSubPlans } from "@/services/sub-plans.service";
import { useFolders } from "@/hooks/use-folders";
import { useQRs, useQrTypeCounts } from "@/hooks/use-qrs";
import { useAuthStore } from "@/stores/auth.store";
import { useUIStore } from "@/stores/ui.store";
import { getQRTypeIcon } from "@/lib/preview-type-icon";
import { QRType, TQRDTO } from "@/types";
import { QRPreviewModal } from "@/components/qr-code-page/components/qr-preview-modal";
import {
  DeviceSplitCard,
  ScanVolumeCard,
  TopLocationsCard,
} from "./dashboard-charts";

function formatTypeName(type: string) {
  return type
    .toLowerCase()
    .split("_")
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function getInitials(name?: string) {
  return (name ?? "U")
    .split(" ")
    .filter(Boolean)
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
}

function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      <div className="h-36 rounded-2xl border border-purple-900/30 bg-[#17103a]/50" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-32 rounded-2xl border border-purple-900/30 bg-[#17103a]/50"
          />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="h-[410px] rounded-2xl border border-purple-900/30 bg-[#17103a]/50 lg:col-span-2" />
        <div className="h-[410px] rounded-2xl border border-purple-900/30 bg-[#17103a]/50" />
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="h-72 rounded-2xl border border-purple-900/30 bg-[#17103a]/50" />
        <div className="h-72 rounded-2xl border border-purple-900/30 bg-[#17103a]/50" />
      </div>
    </div>
  );
}

export function DashboardView() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user, subscription } = useAuthStore();
  const { setBreadcrumbs, clearBreadcrumbs, theme } = useUIStore();
  const mounted = useMounted();
  const isLight = mounted && theme === "light";

  const isAdmin = user?.role === "ADMIN";
  const firstName = user?.name?.split(" ")[0] ?? (isAdmin ? "Admin" : "there");

  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [qrSearch, setQrSearch] = useState("");
  const [qrStatusFilter, setQrStatusFilter] = useState<
    "all" | "active" | "inactive"
  >("all");
  const [userSearch, setUserSearch] = useState("");
  const [previewQr, setPreviewQr] = useState<TQRDTO | null>(null);
  const [copiedId, setCopiedId] = useState<number | null>(null);

  useEffect(() => {
    setBreadcrumbs([{ label: "Dashboard", href: "/admin/dashboard" }]);
    return () => {
      clearBreadcrumbs();
    };
  }, [setBreadcrumbs, clearBreadcrumbs]);

  const {
    data: dashboard,
    isLoading,
    refetch: refetchDashboard,
  } = useQuery({
    queryKey: ["dashboard"],
    queryFn: () => getWorkspaceDashboard(),
  });

  const { data: typeCounts = [] } = useQrTypeCounts({});
  const { data: recentQRsData } = useQRs({ page: 1, search: "" });
  const { data: foldersData } = useFolders(1, "");

  const { data: usersData } = useQuery({
    queryKey: ["dashboard-users"],
    queryFn: () => getUsers({ page: 1, limit: 6 }),
    enabled: isAdmin,
  });

  const { data: subPlansData } = useQuery({
    queryKey: ["dashboard-sub-plans"],
    queryFn: () => listSubPlans({ page: 1, limit: 10 }),
    enabled: isAdmin,
  });

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        refetchDashboard(),
        queryClient.invalidateQueries({ queryKey: ["qr-type-with-counts"] }),
        queryClient.invalidateQueries({ queryKey: ["qrs"] }),
        queryClient.invalidateQueries({ queryKey: ["folders"] }),
        ...(isAdmin
          ? [
              queryClient.invalidateQueries({ queryKey: ["dashboard-users"] }),
              queryClient.invalidateQueries({
                queryKey: ["dashboard-sub-plans"],
              }),
            ]
          : []),
      ]);
      toast.success("Dashboard data refreshed");
    } finally {
      setTimeout(() => setIsRefreshing(false), 350);
    }
  };

  const handleCopyShortUrl = async (qr: TQRDTO) => {
    await navigator.clipboard.writeText(
      `${window.location.origin}/r/${qr.token}`,
    );
    setCopiedId(qr.id);
    toast.success("QR redirect link copied");
    setTimeout(() => {
      setCopiedId((prev) => (prev === qr.id ? null : prev));
    }, 1800);
  };

  const qrTypeCards = useMemo(() => {
    const sorted = [...typeCounts].sort((a, b) => b.count - a.count);
    const nonZero = sorted.filter((t) => t.count > 0);
    return (nonZero.length > 0 ? nonZero : sorted).slice(0, 6);
  }, [typeCounts]);

  const totalTypedQRs = useMemo(
    () => typeCounts.reduce((sum, t) => sum + t.count, 0),
    [typeCounts],
  );

  const filteredQRs = useMemo(() => {
    const items = recentQRsData?.items ?? [];
    const q = qrSearch.trim().toLowerCase();
    return items
      .filter((qr) => {
        if (qrStatusFilter === "active" && !qr.isActive) return false;
        if (qrStatusFilter === "inactive" && qr.isActive) return false;
        if (!q) return true;
        return (
          qr.name.toLowerCase().includes(q) ||
          qr.type.toLowerCase().includes(q) ||
          qr.token.toLowerCase().includes(q)
        );
      })
      .slice(0, 6);
  }, [recentQRsData, qrSearch, qrStatusFilter]);

  const filteredUsers = useMemo(() => {
    const items = usersData?.items ?? [];
    const q = userSearch.trim().toLowerCase();
    if (!q) return items.slice(0, 5);
    return items
      .filter(
        (u) =>
          u.name.toLowerCase().includes(q) ||
          u.email.toLowerCase().includes(q),
      )
      .slice(0, 5);
  }, [usersData, userSearch]);

  const folders = foldersData?.items ?? [];
  const totalFoldersCount =
    foldersData?.pagination?.totalItems ?? folders.length;
  const totalUsersCount =
    usersData?.pagination?.totalItems ?? usersData?.items?.length ?? 0;
  const totalPlansCount =
    subPlansData?.pagination?.totalItems ?? subPlansData?.items?.length ?? 0;

  if (isLoading) {
    return <DashboardSkeleton />;
  }

  const summary = dashboard?.summary ?? {
    totalScans: 0,
    growth: 0,
    activeQrCodes: 0,
    uniqueVisitors: 0,
    topPerformer: null,
  };

  const avgScansPerQR =
    summary.activeQrCodes > 0
      ? Math.round((summary.totalScans / summary.activeQrCodes) * 10) / 10
      : 0;

  const uniqueRate =
    summary.totalScans > 0
      ? Math.min(
          100,
          Math.round((summary.uniqueVisitors / summary.totalScans) * 100),
        )
      : 0;

  const isPositiveGrowth = summary.growth >= 0;

  const quotaItems = [
    {
      label: "QR Codes",
      used: summary.activeQrCodes,
      max: subscription?.maxQRCodes ?? null,
    },
    {
      label: "Total Scans",
      used: summary.totalScans,
      max: subscription?.maxTotalScans ?? null,
    },
    {
      label: "Folders",
      used: totalFoldersCount,
      max: subscription?.maxFolders ?? null,
    },
  ];

  return (
    <div className="space-y-6 pb-12 selection:bg-purple-500/30 selection:text-purple-200">
      {/* ================= HERO BANNER ================= */}
      <section
        className={clsx(
          "relative overflow-hidden rounded-2xl border backdrop-blur-md p-4 sm:p-6 lg:p-7 transition-colors duration-200",
          isLight
            ? "bg-white/95 border-slate-200 shadow-md shadow-slate-200/60 text-slate-900"
            : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20",
        )}
      >
        <div
          className={clsx(
            "pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl",
            isLight ? "bg-purple-300/30" : "bg-purple-600/20",
          )}
        />
        <div
          className={clsx(
            "pointer-events-none absolute -left-20 -bottom-24 h-56 w-56 rounded-full blur-3xl",
            isLight ? "bg-indigo-300/25" : "bg-indigo-600/20",
          )}
        />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div
              className={clsx(
                "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold",
                isLight
                  ? "border-purple-200 bg-purple-50 text-purple-700"
                  : "border-purple-500/30 bg-purple-500/15 text-purple-300",
              )}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              {isAdmin ? "Admin Overview" : "Workspace Overview"}
            </div>

            <h1
              className={clsx(
                "text-2xl sm:text-3xl font-extrabold tracking-tight leading-tight",
                isLight ? "text-slate-900" : "text-white",
              )}
            >
              Welcome back,{" "}
              <span className="bg-linear-to-r from-purple-600 via-fuchsia-600 to-indigo-600 dark:from-purple-400 dark:via-fuchsia-400 dark:to-indigo-400 bg-clip-text text-transparent">
                {firstName}
              </span>
            </h1>

            <p
              className={clsx(
                "text-sm leading-relaxed",
                isLight ? "text-slate-600" : "text-purple-200/70",
              )}
            >
              {isAdmin
                ? "Review platform performance, active QR codes, user accounts, and recent scan activity at a glance."
                : "Monitor your QR code performance, review recent scan activity, and manage your folders and plan usage."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className={clsx(
                "inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition cursor-pointer disabled:opacity-60",
                isLight
                  ? "border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:bg-slate-50 hover:text-purple-700 shadow-xs"
                  : "border-purple-900/40 bg-[#130b2c]/90 text-purple-200 hover:border-purple-500/40 hover:bg-[#1e1346] hover:text-white",
              )}
            >
              <RefreshCw
                className={clsx(
                  "h-3.5 w-3.5",
                  isRefreshing && "animate-spin",
                  isLight ? "text-black" : "text-white",
                )}
              />
              Refresh
            </button>

            <Link
              href="/admin/qr-codes"
              className={clsx(
                "inline-flex h-10 items-center gap-2 rounded-xl border px-4 text-xs font-semibold transition",
                isLight
                  ? "border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:bg-slate-50 hover:text-purple-700 shadow-xs"
                  : "border-purple-900/40 bg-[#130b2c]/90 text-purple-200 hover:border-purple-500/40 hover:bg-[#1e1346] hover:text-white",
              )}
            >
              <QrCode
                className={clsx(
                  "h-3.5 w-3.5",
                  isLight ? "text-black" : "text-white",
                )}
              />
              All QR Codes
            </Link>

            <Link
              href="/admin/folders"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-5 text-xs font-bold text-white shadow-lg shadow-purple-600/25 transition-all hover:opacity-95 hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4 text-white" />
              Create New QR
            </Link>
          </div>
        </div>
      </section>

      {/* ================= KPI SUMMARY CARDS ================= */}
      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {/* Total Scans */}
        <div
          onClick={() => router.push("/admin/qr-codes")}
          className={clsx(
            "group relative overflow-hidden rounded-2xl border backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-1 cursor-pointer",
            isLight
              ? "bg-white border-slate-200/90 text-slate-900 shadow-sm hover:border-purple-400 hover:shadow-lg hover:shadow-purple-500/10"
              : "border-purple-500/20 bg-[#17103a]/75 text-white hover:border-purple-500/45 hover:bg-[#1e1448]/85 hover:shadow-xl hover:shadow-purple-950/30",
          )}
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-purple-600 via-fuchsia-500 to-indigo-500 opacity-75 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-start justify-between">
            <div>
              <p
                className={clsx(
                  "text-xs font-medium",
                  isLight ? "text-slate-500" : "text-purple-200/60",
                )}
              >
                Total Scans
              </p>
              <h2
                className={clsx(
                  "mt-1.5 text-3xl font-extrabold tabular-nums tracking-tight",
                  isLight ? "text-slate-900" : "text-white",
                )}
              >
                {summary.totalScans.toLocaleString()}
              </h2>
            </div>
            <div
              className={clsx(
                "flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110",
                isLight
                  ? "bg-slate-100 border border-slate-200 shadow-xs"
                  : "bg-linear-to-br from-purple-600 to-indigo-600 shadow-lg shadow-purple-600/30",
              )}
            >
              <TrendingUp className={clsx("h-5 w-5", isLight ? "text-black" : "text-white")} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs min-h-[22px]">
            <span
              className={clsx(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold border",
                isPositiveGrowth
                  ? isLight
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-emerald-500/15 text-emerald-400 border-emerald-500/25"
                  : isLight
                    ? "bg-rose-50 text-rose-700 border-rose-200"
                    : "bg-rose-500/15 text-rose-400 border-rose-500/25",
              )}
            >
              {isPositiveGrowth ? (
                <TrendingUp className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
              ) : (
                <TrendingDown className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
              )}
              {isPositiveGrowth ? "+" : ""}
              {summary.growth}%
            </span>
            <div className="relative flex items-center justify-end">
              <span
                className={clsx(
                  "transition-all duration-200 group-hover:opacity-0 group-hover:translate-x-1",
                  isLight ? "text-slate-400" : "text-purple-300/50",
                )}
              >
                vs. previous 30 days
              </span>
              <span
                className={clsx(
                  "absolute right-0 inline-flex items-center gap-1.5 font-bold opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0 translate-x-2 whitespace-nowrap",
                  isLight ? "text-black" : "text-white",
                )}
              >
                <BarChart2 className={clsx("h-3.5 w-3.5 animate-pulse", isLight ? "text-black" : "text-white")} />
                View scan details
                <ArrowRight className={clsx("h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1", isLight ? "text-black" : "text-white")} />
              </span>
            </div>
          </div>
        </div>

        {/* Active QR Codes */}
        <div
          onClick={() => router.push("/admin/qr-codes")}
          className={clsx(
            "group relative overflow-hidden rounded-2xl border backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-1 cursor-pointer",
            isLight
              ? "bg-white border-slate-200/90 text-slate-900 shadow-sm hover:border-indigo-400 hover:shadow-lg hover:shadow-indigo-500/10"
              : "border-purple-500/20 bg-[#17103a]/75 text-white hover:border-purple-500/45 hover:bg-[#1e1448]/85 hover:shadow-xl hover:shadow-purple-950/30",
          )}
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-indigo-500 via-purple-500 to-fuchsia-500 opacity-75 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-start justify-between">
            <div>
              <p
                className={clsx(
                  "text-xs font-medium",
                  isLight ? "text-slate-500" : "text-purple-200/60",
                )}
              >
                Active QR Codes
              </p>
              <h2
                className={clsx(
                  "mt-1.5 text-3xl font-extrabold tabular-nums tracking-tight",
                  isLight ? "text-slate-900" : "text-white",
                )}
              >
                {summary.activeQrCodes.toLocaleString()}
              </h2>
            </div>
            <div
              className={clsx(
                "flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110",
                isLight
                  ? "bg-slate-100 border border-slate-200 shadow-xs"
                  : "bg-linear-to-br from-indigo-600 to-purple-600 shadow-lg shadow-indigo-600/30",
              )}
            >
              <QrCode className={clsx("h-5 w-5", isLight ? "text-black" : "text-white")} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs min-h-[22px]">
            <span
              className={clsx(
                "font-semibold",
                isLight ? "text-indigo-700" : "text-indigo-300",
              )}
            >
              {avgScansPerQR} avg scans per QR
            </span>
            <div className="relative flex items-center justify-end">
              <span
                className={clsx(
                  "transition-all duration-200 group-hover:opacity-0 group-hover:translate-x-1",
                  isLight ? "text-slate-400" : "text-purple-300/50",
                )}
              >
                in your workspace
              </span>
              <span
                className={clsx(
                  "absolute right-0 inline-flex items-center gap-1.5 font-bold opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0 translate-x-2 whitespace-nowrap",
                  isLight ? "text-black" : "text-white",
                )}
              >
                <QrCode className={clsx("h-3.5 w-3.5 animate-pulse", isLight ? "text-black" : "text-white")} />
                View all QRs
                <ArrowRight className={clsx("h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1", isLight ? "text-black" : "text-white")} />
              </span>
            </div>
          </div>
        </div>

        {/* Unique Visitors */}
        <div
          onClick={() => router.push("/admin/qr-codes")}
          className={clsx(
            "group relative overflow-hidden rounded-2xl border backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-1 cursor-pointer",
            isLight
              ? "bg-white border-slate-200/90 text-slate-900 shadow-sm hover:border-fuchsia-400 hover:shadow-lg hover:shadow-fuchsia-500/10"
              : "border-purple-500/20 bg-[#17103a]/75 text-white hover:border-purple-500/45 hover:bg-[#1e1448]/85 hover:shadow-xl hover:shadow-purple-950/30",
          )}
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-fuchsia-500 via-purple-500 to-indigo-500 opacity-75 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-start justify-between">
            <div>
              <p
                className={clsx(
                  "text-xs font-medium",
                  isLight ? "text-slate-500" : "text-purple-200/60",
                )}
              >
                Unique Visitors
              </p>
              <h2
                className={clsx(
                  "mt-1.5 text-3xl font-extrabold tabular-nums tracking-tight",
                  isLight ? "text-slate-900" : "text-white",
                )}
              >
                {summary.uniqueVisitors.toLocaleString()}
              </h2>
            </div>
            <div
              className={clsx(
                "flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-200 group-hover:scale-110",
                isLight
                  ? "bg-slate-100 border border-slate-200 shadow-xs"
                  : "bg-linear-to-br from-purple-600 to-fuchsia-600 shadow-lg shadow-purple-600/30",
              )}
            >
              <Users className={clsx("h-5 w-5", isLight ? "text-black" : "text-white")} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs min-h-[22px]">
            <span
              className={clsx(
                "rounded-full px-2 py-0.5 font-semibold border",
                isLight
                  ? "bg-fuchsia-50 text-fuchsia-700 border-fuchsia-200"
                  : "bg-purple-500/15 border-purple-500/25 text-purple-300",
              )}
            >
              {uniqueRate}% unique rate
            </span>
            <div className="relative flex items-center justify-end">
              <span
                className={clsx(
                  "transition-all duration-200 group-hover:opacity-0 group-hover:translate-x-1",
                  isLight ? "text-slate-400" : "text-purple-300/50",
                )}
              >
                distinct visitors
              </span>
              <span
                className={clsx(
                  "absolute right-0 inline-flex items-center gap-1.5 font-bold opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0 translate-x-2 whitespace-nowrap",
                  isLight ? "text-black" : "text-white",
                )}
              >
                <Users className={clsx("h-3.5 w-3.5 animate-pulse", isLight ? "text-black" : "text-white")} />
                Visitor insights
                <ArrowRight className={clsx("h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1", isLight ? "text-black" : "text-white")} />
              </span>
            </div>
          </div>
        </div>

        {/* Top Performing QR */}
        <div
          onClick={() => {
            if (summary.topPerformer?.id) {
              router.push(
                `/admin/qr-codes/${summary.topPerformer.id}/analytics`,
              );
            }
          }}
          className={clsx(
            "group relative overflow-hidden rounded-2xl border backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-1",
            isLight
              ? "bg-white border-slate-200/90 text-slate-900 shadow-sm hover:border-amber-400 hover:shadow-lg hover:shadow-amber-500/10"
              : "border-purple-500/20 bg-[#17103a]/75 text-white hover:border-purple-500/45 hover:bg-[#1e1448]/85 hover:shadow-xl hover:shadow-purple-950/30",
            summary.topPerformer?.id && "cursor-pointer",
          )}
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-indigo-500 via-fuchsia-500 to-purple-500 opacity-75 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p
                className={clsx(
                  "text-xs font-medium",
                  isLight ? "text-slate-500" : "text-purple-200/60",
                )}
              >
                Top Performing QR
              </p>
              <h2
                className={clsx(
                  "mt-2 text-lg font-bold tracking-tight truncate",
                  isLight ? "text-slate-900" : "text-white",
                )}
                title={summary.topPerformer?.name ?? "No scans yet"}
              >
                {summary.topPerformer?.name ?? "No scans yet"}
              </h2>
            </div>
            <div
              className={clsx(
                "flex h-10 w-10 items-center justify-center rounded-xl shrink-0 transition-transform duration-200 group-hover:scale-110",
                isLight
                  ? "bg-slate-100 border border-slate-200 shadow-xs"
                  : "bg-linear-to-br from-amber-500 to-orange-500 shadow-lg shadow-amber-600/30",
              )}
            >
              <Trophy className={clsx("h-5 w-5", isLight ? "text-black" : "text-white")} />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs min-h-[22px]">
            <span
              className={clsx(
                "font-semibold tabular-nums",
                isLight ? "text-amber-700" : "text-amber-300",
              )}
            >
              {(summary.topPerformer?.scans ?? 0).toLocaleString()} scans
            </span>
            <div className="relative flex items-center justify-end">
              <span
                className={clsx(
                  "transition-all duration-200 group-hover:opacity-0 group-hover:translate-x-1",
                  isLight ? "text-slate-400" : "text-purple-300/50",
                )}
              >
                {summary.topPerformer?.id ? "top performer" : "waiting for scans"}
              </span>
              <span
                className={clsx(
                  "absolute right-0 inline-flex items-center gap-1.5 font-bold opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0 translate-x-2 whitespace-nowrap",
                  isLight ? "text-black" : "text-white",
                )}
              >
                <Trophy className={clsx("h-3.5 w-3.5 animate-pulse", isLight ? "text-black" : "text-white")} />
                {summary.topPerformer?.id ? "View analytics" : "No scans yet"}
                <ArrowRight className={clsx("h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1", isLight ? "text-black" : "text-white")} />
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* ================= ANALYTICS CHARTS ================= */}
      <section className="grid gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ScanVolumeCard scanVolume={dashboard?.scanVolume ?? []} />
        </div>
        <div>
          <DeviceSplitCard deviceSplit={dashboard?.deviceSplit ?? []} />
        </div>
      </section>

      {/* ================= QR CODES BY FORMAT ================= */}
      <section
        className={clsx(
          "rounded-2xl border backdrop-blur-md p-6 transition-colors duration-200",
          isLight
            ? "bg-white border-slate-200/90 text-slate-900 shadow-sm"
            : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20",
        )}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <span
              className={clsx(
                "flex h-9 w-9 items-center justify-center rounded-xl border",
                isLight
                  ? "border-slate-200 bg-slate-100 text-black"
                  : "border-purple-500/30 bg-linear-to-br from-purple-600/20 to-indigo-600/20 text-white",
              )}
            >
              <LayoutGrid className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
            </span>
            <div>
              <h3
                className={clsx(
                  "text-base font-semibold tracking-tight",
                  isLight ? "text-slate-900" : "text-white",
                )}
              >
                QR Codes by Format
              </h3>
              <p
                className={clsx(
                  "text-xs",
                  isLight ? "text-slate-500" : "text-purple-200/60",
                )}
              >
                Click any format to filter your QR library directly
              </p>
            </div>
          </div>
          <Link
            href="/admin/qr-codes"
            className={clsx(
              "inline-flex items-center gap-1 text-xs font-semibold transition",
              isLight
                ? "text-black hover:text-purple-700"
                : "text-white hover:text-purple-300",
            )}
          >
            View all {totalTypedQRs} QR codes
            <ArrowRight className={clsx("h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5", isLight ? "text-black" : "text-white")} />
          </Link>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
          {qrTypeCards.map((item) => {
            const Icon = getQRTypeIcon(item.type as QRType);
            const isSelected = selectedType === item.type;
            const share =
              totalTypedQRs > 0
                ? Math.round((item.count / totalTypedQRs) * 100)
                : 0;

            return (
              <Link
                key={item.type}
                href={`/admin/qr-codes?type=${encodeURIComponent(item.type)}`}
                onMouseEnter={() => setSelectedType(item.type)}
                onMouseLeave={() => setSelectedType(null)}
                onFocus={() => setSelectedType(item.type)}
                className={clsx(
                  "group relative flex flex-col items-center justify-center gap-2.5 rounded-2xl border p-5 text-center transition-all duration-300 hover:-translate-y-1 hover:scale-[1.02]",
                  isSelected
                    ? "bg-linear-to-br from-purple-600 to-indigo-600 border-transparent text-white shadow-xl shadow-purple-600/30"
                    : isLight
                      ? "bg-slate-50/80 border-slate-200/80 text-slate-800 hover:border-purple-400 hover:bg-purple-50/60 hover:shadow-sm"
                      : "bg-[#130b2c]/80 border-purple-900/40 text-purple-200/80 hover:border-purple-500/40 hover:bg-[#1e1346]/70",
                )}
              >
                <div
                  className={clsx(
                    "flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                    isSelected
                      ? "bg-white/20 text-white"
                      : isLight
                        ? "bg-slate-100 border border-slate-200 text-black"
                        : "bg-purple-500/10 border border-purple-500/20 text-white",
                  )}
                >
                  <Icon className={clsx("h-5 w-5", isSelected ? "text-white" : isLight ? "text-black" : "text-white")} />
                </div>

                <div className="min-w-0 w-full">
                  <p
                    className={clsx(
                      "text-xs font-semibold truncate",
                      isSelected
                        ? "text-white"
                        : isLight
                          ? "text-slate-900"
                          : "text-white",
                    )}
                  >
                    {formatTypeName(item.type)}
                  </p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p
                      className={clsx(
                        "text-[11px] font-medium tabular-nums transition-all duration-200 group-hover:opacity-0 group-hover:translate-y-1",
                        isSelected
                          ? "text-purple-100"
                          : isLight
                            ? "text-slate-500"
                            : "text-purple-300/60",
                      )}
                    >
                      {item.count} {item.count === 1 ? "QR" : "QRs"} • {share}%
                    </p>
                    <p
                      className={clsx(
                        "absolute inset-x-0 top-0 inline-flex items-center justify-center gap-1 text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-y-0 -translate-y-1 whitespace-nowrap",
                        isSelected
                          ? "text-white"
                          : isLight
                            ? "text-black"
                            : "text-white",
                      )}
                    >
                      Filter library
                      <ExternalLink className={clsx("h-3 w-3", isSelected ? "text-white" : isLight ? "text-black" : "text-white")} />
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* ================= ROLE-SPECIFIC SECTION (ADMIN vs USER) ================= */}
      {isAdmin ? (
        <section className="grid gap-6 lg:grid-cols-5">
          {/* Quick Management */}
          <div
            className={clsx(
              "lg:col-span-2 rounded-2xl border backdrop-blur-md p-6 flex flex-col justify-between transition-colors duration-200",
              isLight
                ? "bg-white border-slate-200/90 text-slate-900 shadow-sm"
                : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20",
            )}
          >
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <span
                  className={clsx(
                    "flex h-9 w-9 items-center justify-center rounded-xl border",
                    isLight
                      ? "border-slate-200 bg-slate-100 text-black"
                      : "border-purple-500/30 bg-linear-to-br from-purple-600/20 to-indigo-600/20 text-white",
                  )}
                >
                  <ShieldCheck className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                </span>
                <div>
                  <h3
                    className={clsx(
                      "text-base font-semibold tracking-tight",
                      isLight ? "text-slate-900" : "text-white",
                    )}
                  >
                    Quick Management
                  </h3>
                  <p
                    className={clsx(
                      "text-xs",
                      isLight ? "text-slate-500" : "text-purple-200/60",
                    )}
                  >
                    Direct access to core administration tools
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Link
                  href="/admin/users"
                  className={clsx(
                    "group rounded-xl border p-4 transition-all hover:-translate-y-0.5",
                    isLight
                      ? "border-slate-200/90 bg-slate-50/80 hover:border-purple-300 hover:bg-purple-50/50 hover:shadow-sm"
                      : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1e1346]/70",
                  )}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <Users
                      className={clsx(
                        "h-5 w-5",
                        isLight ? "text-black" : "text-white",
                      )}
                    />
                    <ArrowRight
                      className={clsx(
                        "h-4 w-4 transition-transform duration-200 group-hover:translate-x-1",
                        isLight
                          ? "text-black"
                          : "text-white",
                      )}
                    />
                  </div>
                  <p
                    className={clsx(
                      "text-xl font-bold tabular-nums",
                      isLight ? "text-slate-900" : "text-white",
                    )}
                  >
                    {totalUsersCount.toLocaleString()}
                  </p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p
                      className={clsx(
                        "text-xs transition-all duration-200 group-hover:opacity-0",
                        isLight ? "text-slate-500" : "text-purple-200/60",
                      )}
                    >
                      Registered Users
                    </p>
                    <p
                      className={clsx(
                        "absolute inset-x-0 top-0 inline-flex items-center gap-1 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap",
                        isLight ? "text-black" : "text-white",
                      )}
                    >
                      <Users className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} /> Manage users
                      <ArrowRight className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                    </p>
                  </div>
                </Link>

                <Link
                  href="/admin/sub-plans"
                  className={clsx(
                    "group rounded-xl border p-4 transition-all hover:-translate-y-0.5",
                    isLight
                      ? "border-slate-200/90 bg-slate-50/80 hover:border-fuchsia-300 hover:bg-fuchsia-50/40 hover:shadow-sm"
                      : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1e1346]/70",
                  )}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <Layers
                      className={clsx(
                        "h-5 w-5",
                        isLight ? "text-black" : "text-white",
                      )}
                    />
                    <ArrowRight
                      className={clsx(
                        "h-4 w-4 transition-transform duration-200 group-hover:translate-x-1",
                        isLight
                          ? "text-black"
                          : "text-white",
                      )}
                    />
                  </div>
                  <p
                    className={clsx(
                      "text-xl font-bold tabular-nums",
                      isLight ? "text-slate-900" : "text-white",
                    )}
                  >
                    {totalPlansCount.toLocaleString()}
                  </p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p
                      className={clsx(
                        "text-xs transition-all duration-200 group-hover:opacity-0",
                        isLight ? "text-slate-500" : "text-purple-200/60",
                      )}
                    >
                      Subscription Plans
                    </p>
                    <p
                      className={clsx(
                        "absolute inset-x-0 top-0 inline-flex items-center gap-1 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap",
                        isLight ? "text-black" : "text-white",
                      )}
                    >
                      <Layers className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} /> Manage plans
                      <ArrowRight className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                    </p>
                  </div>
                </Link>

                <Link
                  href="/admin/billing"
                  className={clsx(
                    "group rounded-xl border p-4 transition-all hover:-translate-y-0.5",
                    isLight
                      ? "border-slate-200/90 bg-slate-50/80 hover:border-indigo-300 hover:bg-indigo-50/40 hover:shadow-sm"
                      : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1e1346]/70",
                  )}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <CreditCard
                      className={clsx(
                        "h-5 w-5",
                        isLight ? "text-black" : "text-white",
                      )}
                    />
                    <ArrowRight
                      className={clsx(
                        "h-4 w-4 transition-transform duration-200 group-hover:translate-x-1",
                        isLight
                          ? "text-black"
                          : "text-white",
                      )}
                    />
                  </div>
                  <p
                    className={clsx(
                      "text-sm font-semibold",
                      isLight ? "text-slate-900" : "text-white",
                    )}
                  >
                    Billing
                  </p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p
                      className={clsx(
                        "text-xs transition-all duration-200 group-hover:opacity-0",
                        isLight ? "text-slate-500" : "text-purple-200/60",
                      )}
                    >
                      Subscriptions & status
                    </p>
                    <p
                      className={clsx(
                        "absolute inset-x-0 top-0 inline-flex items-center gap-1 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap",
                        isLight ? "text-black" : "text-white",
                      )}
                    >
                      <CreditCard className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} /> View billing
                      <ArrowRight className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                    </p>
                  </div>
                </Link>

                <Link
                  href="/admin/settings"
                  className={clsx(
                    "group rounded-xl border p-4 transition-all hover:-translate-y-0.5",
                    isLight
                      ? "border-slate-200/90 bg-slate-50/80 hover:border-sky-300 hover:bg-sky-50/40 hover:shadow-sm"
                      : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1e1346]/70",
                  )}
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <Settings
                      className={clsx(
                        "h-5 w-5",
                        isLight ? "text-black" : "text-white",
                      )}
                    />
                    <ArrowRight
                      className={clsx(
                        "h-4 w-4 transition-transform duration-200 group-hover:translate-x-1",
                        isLight
                          ? "text-black"
                          : "text-white",
                      )}
                    />
                  </div>
                  <p
                    className={clsx(
                      "text-sm font-semibold",
                      isLight ? "text-slate-900" : "text-white",
                    )}
                  >
                    Settings
                  </p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p
                      className={clsx(
                        "text-xs transition-all duration-200 group-hover:opacity-0",
                        isLight ? "text-slate-500" : "text-purple-200/60",
                      )}
                    >
                      Alerts & reports
                    </p>
                    <p
                      className={clsx(
                        "absolute inset-x-0 top-0 inline-flex items-center gap-1 text-xs font-semibold opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap",
                        isLight ? "text-black" : "text-white",
                      )}
                    >
                      <Settings className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} /> Configure
                      <ArrowRight className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                    </p>
                  </div>
                </Link>
              </div>
            </div>

            <div
              className={clsx(
                "mt-4 pt-4 border-t flex items-center justify-between text-xs",
                isLight
                  ? "border-slate-200 text-slate-500"
                  : "border-purple-900/35 text-purple-200/60",
              )}
            >
              <span>Your Folders: {totalFoldersCount}</span>
              <Link
                href="/admin/folders"
                className={clsx(
                  "font-semibold transition inline-flex items-center gap-1",
                  isLight
                    ? "text-black hover:text-purple-700"
                    : "text-white hover:text-purple-300",
                )}
              >
                Open Folders <ArrowRight className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
              </Link>
            </div>
          </div>

          {/* Recent Users */}
          <div
            className={clsx(
              "lg:col-span-3 rounded-2xl border backdrop-blur-md p-6 transition-colors duration-200",
              isLight
                ? "bg-white border-slate-200/90 text-slate-900 shadow-sm"
                : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20",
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
                  <Users className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                </span>
                <div>
                  <h3
                    className={clsx(
                      "text-base font-semibold tracking-tight",
                      isLight ? "text-slate-900" : "text-white",
                    )}
                  >
                    Recent Users
                  </h3>
                  <p
                    className={clsx(
                      "text-xs",
                      isLight ? "text-slate-500" : "text-purple-200/60",
                    )}
                  >
                    Manage accounts and open user folder workspaces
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
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users..."
                    className={clsx(
                      "h-8 w-40 rounded-lg border pl-8 pr-2.5 text-xs outline-none transition",
                      isLight
                        ? "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-purple-500 focus:bg-white"
                        : "border-purple-900/50 bg-[#120a2a] text-slate-100 placeholder:text-purple-300/40 focus:border-purple-400",
                    )}
                  />
                </div>
                <Link
                  href="/admin/users"
                  className={clsx(
                    "inline-flex h-8 items-center rounded-lg border px-3 text-xs font-semibold transition",
                    isLight
                      ? "border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:text-purple-700"
                      : "border-purple-900/40 bg-[#120a2a] text-purple-300 hover:border-purple-500/40",
                  )}
                >
                  View all
                </Link>
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div
                className={clsx(
                  "py-10 text-center text-xs",
                  isLight ? "text-slate-400" : "text-purple-300/50",
                )}
              >
                No users match your search.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredUsers.map((u) => {
                  const isActiveUser = u.status === "ACTIVE";
                  return (
                    <div
                      key={u.id}
                      className={clsx(
                        "group flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition",
                        isLight
                          ? "border-slate-200/80 bg-slate-50/70 hover:border-purple-300 hover:bg-white hover:shadow-xs"
                          : "border-purple-900/35 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3b]",
                      )}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-linear-to-br from-purple-600 to-indigo-600 text-xs font-bold text-white shrink-0 shadow-xs">
                          {getInitials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <p
                            className={clsx(
                              "text-sm font-semibold truncate",
                              isLight ? "text-slate-900" : "text-white",
                            )}
                          >
                            {u.name}
                          </p>
                          <p
                            className={clsx(
                              "text-xs truncate",
                              isLight ? "text-slate-500" : "text-purple-200/60",
                            )}
                          >
                            {u.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={clsx(
                            "hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border",
                            isActiveUser
                              ? isLight
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                              : isLight
                                ? "bg-slate-100 text-slate-500 border-slate-200"
                                : "bg-[#18103c] text-purple-300/50 border-purple-900/40",
                          )}
                        >
                          <span
                            className={clsx(
                              "h-1.5 w-1.5 rounded-full",
                              isActiveUser
                                ? "bg-emerald-500"
                                : isLight
                                  ? "bg-slate-400"
                                  : "bg-purple-400/40",
                            )}
                          />
                          {u.status}
                        </span>

                        <Link
                          href={`/admin/users/${u.id}/folders`}
                          className={clsx(
                            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition",
                            isLight
                              ? "border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:text-purple-700 shadow-xs"
                              : "border-purple-900/40 bg-[#18103c] text-purple-200 hover:border-purple-500/40 hover:text-white",
                          )}
                        >
                          <Folder
                            className={clsx(
                              "h-3.5 w-3.5",
                              isLight ? "text-black" : "text-white",
                            )}
                          />
                          Folders
                          <ArrowRight className={clsx("h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity", isLight ? "text-black" : "text-white")} />
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      ) : (
        <section className="grid gap-6 lg:grid-cols-5">
          {/* Subscription Overview */}
          <div
            className={clsx(
              "lg:col-span-2 rounded-2xl border backdrop-blur-md p-6 flex flex-col justify-between transition-colors duration-200",
              isLight
                ? "bg-white border-slate-200/90 text-slate-900 shadow-sm"
                : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20",
            )}
          >
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <div className="flex items-center gap-2.5">
                  <span
                    className={clsx(
                      "flex h-9 w-9 items-center justify-center rounded-xl border",
                      isLight
                        ? "border-slate-200 bg-slate-100 text-black"
                        : "border-purple-500/30 bg-linear-to-br from-purple-600/20 to-indigo-600/20 text-white",
                    )}
                  >
                    <Sparkles className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                  </span>
                  <div>
                    <h3
                      className={clsx(
                        "text-base font-semibold tracking-tight",
                        isLight ? "text-slate-900" : "text-white",
                      )}
                    >
                      {subscription?.name ?? "Active Plan"}
                    </h3>
                    <p
                      className={clsx(
                        "text-xs",
                        isLight ? "text-slate-500" : "text-purple-200/60",
                      )}
                    >
                      Subscription usage overview
                    </p>
                  </div>
                </div>

                <span
                  className={clsx(
                    "rounded-full border px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide",
                    isLight
                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                      : "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
                  )}
                >
                  {subscription?.subscriptionStatus ?? "ACTIVE"}
                </span>
              </div>

              <div className="space-y-4">
                {quotaItems.map((q) => {
                  const unlimited = !q.max || q.max <= 0;
                  const pct = unlimited
                    ? 25
                    : Math.min(100, Math.round((q.used / q.max!) * 100));

                  return (
                    <div key={q.label}>
                      <div className="flex items-center justify-between text-xs mb-1.5">
                        <span
                          className={clsx(
                            "font-medium",
                            isLight ? "text-slate-700" : "text-purple-200",
                          )}
                        >
                          {q.label}
                        </span>
                        <span
                          className={clsx(
                            "font-semibold tabular-nums",
                            isLight ? "text-slate-900" : "text-white",
                          )}
                        >
                          {q.used.toLocaleString()}{" "}
                          <span
                            className={clsx(
                              "font-normal",
                              isLight ? "text-slate-400" : "text-purple-300/50",
                            )}
                          >
                            / {unlimited ? "Unlimited" : q.max!.toLocaleString()}
                          </span>
                        </span>
                      </div>
                      <div
                        className={clsx(
                          "h-2 w-full overflow-hidden rounded-full",
                          isLight ? "bg-slate-200" : "bg-[#110a26]",
                        )}
                      >
                        <div
                          className={clsx(
                            "h-full rounded-full transition-all duration-500",
                            pct >= 90 && !unlimited
                              ? "bg-linear-to-r from-rose-500 to-amber-400"
                              : "bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500",
                          )}
                          style={{ width: `${Math.max(4, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div
              className={clsx(
                "mt-5 pt-4 border-t flex items-center justify-between text-xs",
                isLight
                  ? "border-slate-200 text-slate-500"
                  : "border-purple-900/35 text-purple-300/60",
              )}
            >
              <span>
                {subscription?.expiryDate
                  ? `Valid until ${new Date(subscription.expiryDate).toLocaleDateString()}`
                  : "Active subscription"}
              </span>
              <span
                className={clsx(
                  "font-semibold",
                  isLight ? "text-purple-700" : "text-purple-300",
                )}
              >
                {subscription?.allowCustomDesign
                  ? "Custom Design Included"
                  : "Standard Design"}
              </span>
            </div>
          </div>

          {/* Your Folders */}
          <div
            className={clsx(
              "lg:col-span-3 rounded-2xl border backdrop-blur-md p-6 transition-colors duration-200",
              isLight
                ? "bg-white border-slate-200/90 text-slate-900 shadow-sm"
                : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20",
            )}
          >
            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2.5">
                <span
                  className={clsx(
                    "flex h-9 w-9 items-center justify-center rounded-xl border",
                    isLight
                      ? "border-slate-200 bg-slate-100 text-black"
                      : "border-purple-500/30 bg-linear-to-br from-purple-600/20 to-indigo-600/20 text-white",
                  )}
                >
                  <FolderOpen className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                </span>
                <div>
                  <h3
                    className={clsx(
                      "text-base font-semibold tracking-tight",
                      isLight ? "text-slate-900" : "text-white",
                    )}
                  >
                    Your Folders
                  </h3>
                  <p
                    className={clsx(
                      "text-xs",
                      isLight ? "text-slate-500" : "text-purple-200/60",
                    )}
                  >
                    Open a folder to manage or create QR codes
                  </p>
                </div>
              </div>
              <Link
                href="/admin/folders"
                className={clsx(
                  "inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold transition",
                  isLight
                    ? "border-slate-200 bg-white text-slate-700 hover:border-purple-300 hover:text-purple-700 shadow-xs"
                    : "border-purple-900/40 bg-[#120a2a] text-purple-300 hover:border-purple-500/40",
                )}
              >
                Manage Folders
                <ArrowRight className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
              </Link>
            </div>

            {folders.length === 0 ? (
              <div
                className={clsx(
                  "flex flex-col items-center justify-center rounded-xl border border-dashed py-10 text-center",
                  isLight
                    ? "border-slate-200 bg-slate-50/60"
                    : "border-purple-900/40 bg-[#130b2c]/50",
                )}
              >
                <Folder
                  className={clsx(
                    "h-8 w-8 mb-2",
                    isLight ? "text-black" : "text-white",
                  )}
                />
                <p
                  className={clsx(
                    "text-sm font-semibold",
                    isLight ? "text-slate-700" : "text-purple-200",
                  )}
                >
                  No folders created yet
                </p>
                <p
                  className={clsx(
                    "text-xs mt-1 mb-4",
                    isLight ? "text-slate-500" : "text-purple-300/50",
                  )}
                >
                  Organize your QR codes by creating your first folder.
                </p>
                <Link
                  href="/admin/folders"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-linear-to-r from-purple-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white shadow-xs"
                >
                  <Plus className="h-3.5 w-3.5 text-white" /> Create Folder
                </Link>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {folders.slice(0, 6).map((folder) => (
                  <Link
                    key={folder.id}
                    href={`/admin/folders/${encodeURIComponent(folder.name)}`}
                    className={clsx(
                      "group flex items-center justify-between gap-3 rounded-xl border p-4 transition-all hover:-translate-y-0.5",
                      isLight
                        ? "border-slate-200/80 bg-slate-50/80 hover:border-purple-300 hover:bg-white hover:shadow-xs"
                        : "border-purple-900/35 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1e1346]/70",
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={clsx(
                          "flex h-10 w-10 items-center justify-center rounded-xl transition-all shrink-0",
                          isLight
                            ? "border border-slate-200 bg-slate-100 text-black group-hover:bg-purple-600 group-hover:text-white group-hover:border-transparent"
                            : "bg-purple-500/10 border border-purple-500/25 text-white group-hover:bg-linear-to-br group-hover:from-purple-600 group-hover:to-indigo-600 group-hover:text-white group-hover:border-transparent",
                        )}
                      >
                        <Folder className={clsx("h-4 w-4", "group-hover:text-white", isLight ? "text-black" : "text-white")} />
                      </div>
                      <div className="min-w-0">
                        <p
                          className={clsx(
                            "text-sm font-semibold truncate",
                            isLight ? "text-slate-900" : "text-white",
                          )}
                        >
                          {folder.name}
                        </p>
                        <p
                          className={clsx(
                            "text-xs tabular-nums",
                            isLight ? "text-slate-500" : "text-purple-200/60",
                          )}
                        >
                          {folder.qrCount} {folder.qrCount === 1 ? "QR" : "QRs"}{" "}
                          • {folder.totalScans.toLocaleString()} scans
                        </p>
                      </div>
                    </div>
                    <ArrowRight
                      className={clsx(
                        "h-4 w-4 transition-transform duration-200 group-hover:translate-x-1 shrink-0",
                        isLight
                          ? "text-black"
                          : "text-white",
                      )}
                    />
                  </Link>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* ================= LOWER ANALYTICS & RECENT QRS ================= */}
      <section className="grid gap-6 lg:grid-cols-2">
        <TopLocationsCard locations={dashboard?.locationSplit ?? []} />

        {/* Recent QR Codes (With Live Preview + Copy + Analytics) */}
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
                <QrCode className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
              </span>
              <div>
                <h3
                  className={clsx(
                    "text-base font-semibold tracking-tight",
                    isLight ? "text-slate-900" : "text-white",
                  )}
                >
                  Recent QR Codes
                </h3>
                <p
                  className={clsx(
                    "text-xs",
                    isLight ? "text-slate-500" : "text-purple-200/60",
                  )}
                >
                  Preview, copy links, or open analytics in one click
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
                  value={qrSearch}
                  onChange={(e) => setQrSearch(e.target.value)}
                  placeholder="Search QRs..."
                  className={clsx(
                    "h-8 w-32 sm:w-40 rounded-lg border pl-8 pr-2.5 text-xs outline-none transition",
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
                {(["all", "active", "inactive"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setQrStatusFilter(status)}
                    className={clsx(
                      "px-2 py-1 rounded-md text-[11px] font-semibold capitalize transition cursor-pointer",
                      qrStatusFilter === status
                        ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white shadow-xs"
                        : isLight
                          ? "text-slate-600 hover:text-slate-900"
                          : "text-purple-200/60 hover:text-white",
                    )}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {filteredQRs.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 text-center">
              <div
                className={clsx(
                  "flex h-12 w-12 items-center justify-center rounded-xl border mb-3",
                  isLight
                    ? "border-slate-200 bg-slate-100 text-black"
                    : "border-purple-900/40 bg-[#130b2c] text-white",
                )}
              >
                <QrCode className={clsx("h-5 w-5", isLight ? "text-black" : "text-white")} />
              </div>
              <p
                className={clsx(
                  "text-sm font-semibold",
                  isLight ? "text-slate-700" : "text-purple-200",
                )}
              >
                No QR codes found
              </p>
              <p
                className={clsx(
                  "mt-1 text-xs",
                  isLight ? "text-slate-500" : "text-purple-300/50",
                )}
              >
                {qrSearch || qrStatusFilter !== "all"
                  ? "Try clearing your search or status filter."
                  : "Create a QR code inside any folder to begin tracking."}
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredQRs.map((qr) => {
                const Icon = getQRTypeIcon(qr.type);
                const isCopied = copiedId === qr.id;

                return (
                  <div
                    key={qr.id}
                    className={clsx(
                      "group flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition",
                      isLight
                        ? "border-slate-200/80 bg-slate-50/70 hover:border-purple-300 hover:bg-white hover:shadow-xs"
                        : "border-purple-900/35 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3b]",
                    )}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setPreviewQr(qr)}
                        title="Preview QR"
                        className={clsx(
                          "flex h-9 w-9 items-center justify-center rounded-lg border shrink-0 transition cursor-pointer",
                          isLight
                            ? "border-slate-200 bg-slate-100 text-black hover:bg-purple-600 hover:text-white"
                            : "bg-purple-500/15 border border-purple-500/30 text-white hover:bg-purple-600 hover:text-white",
                        )}
                      >
                        <Icon className={clsx("h-4 w-4", isLight ? "text-black group-hover:text-white" : "text-white")} />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewQr(qr)}
                            className={clsx(
                              "text-sm font-semibold truncate text-left cursor-pointer transition",
                              isLight
                                ? "text-slate-900 hover:text-purple-700"
                                : "text-white hover:text-purple-300",
                            )}
                          >
                            {qr.name}
                          </button>
                          <span
                            className={clsx(
                              "h-2 w-2 rounded-full shrink-0",
                              qr.isActive ? "bg-emerald-500" : "bg-rose-500",
                            )}
                            title={qr.isActive ? "Active" : "Inactive"}
                          />
                        </div>
                        <div
                          className={clsx(
                            "mt-0.5 flex items-center gap-2 text-[11px]",
                            isLight ? "text-slate-500" : "text-purple-300/50",
                          )}
                        >
                          <span className="uppercase tracking-wider">
                            {qr.type.replaceAll("_", " ")}
                          </span>
                          <span>•</span>
                          <span
                            className={clsx(
                              "font-mono truncate max-w-28",
                              isLight ? "text-purple-700" : "text-purple-200/60",
                            )}
                          >
                            /r/{qr.token}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                      <div className="text-right tabular-nums mr-1">
                        <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">
                          {Number(qr.scanCount).toLocaleString()}
                        </p>
                        <p
                          className={clsx(
                            "text-[10px]",
                            isLight ? "text-slate-400" : "text-purple-300/50",
                          )}
                        >
                          scans
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPreviewQr(qr)}
                        title="Preview QR"
                        className={clsx(
                          "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer",
                          isLight
                            ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100 shadow-xs"
                            : "border-purple-900/40 bg-[#18103c] text-white hover:border-purple-500/40 hover:bg-purple-600/20",
                        )}
                      >
                        <Eye className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyShortUrl(qr)}
                        title="Copy link"
                        className={clsx(
                          "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer",
                          isLight
                            ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100 shadow-xs"
                            : "border-purple-900/40 bg-[#18103c] text-white hover:border-purple-500/40 hover:bg-purple-600/20",
                        )}
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-500" />
                        ) : (
                          <Copy className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                        )}
                      </button>

                      <Link
                        href={`/admin/qr-codes/${qr.id}/analytics`}
                        title="View analytics"
                        className={clsx(
                          "flex h-8 w-8 items-center justify-center rounded-lg border transition",
                          isLight
                            ? "border-slate-200 bg-white text-black hover:border-indigo-300 hover:bg-slate-100 shadow-xs"
                            : "border-purple-900/40 bg-[#18103c] text-white hover:border-indigo-500/40 hover:bg-indigo-600/20",
                        )}
                      >
                        <BarChart2 className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                      </Link>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Live QR Preview Modal */}
      <QRPreviewModal
        qr={previewQr}
        onClose={() => setPreviewQr(null)}
        onAnalytics={(qr) => router.push(`/admin/qr-codes/${qr.id}/analytics`)}
      />
    </div>
  );
}
