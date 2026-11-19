"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import clsx from "clsx";
import { toast } from "sonner";
import {
  ArrowUpRight,
  BarChart2,
  Check,
  Copy,
  CreditCard,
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
  const { setBreadcrumbs, clearBreadcrumbs } = useUIStore();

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
      {/* ================= HERO BANNER (Rich Dark-Purple Theme) ================= */}
      <section className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6 sm:p-7">
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />
        <div className="pointer-events-none absolute -left-20 -bottom-24 h-56 w-56 rounded-full bg-indigo-600/20 blur-3xl" />

        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              {isAdmin ? "Admin Overview" : "Workspace Overview"}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white leading-tight">
              Welcome back,{" "}
              <span className="bg-linear-to-r from-purple-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                {firstName}
              </span>
            </h1>

            <p className="text-sm text-purple-200/70 leading-relaxed">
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
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-purple-900/40 bg-[#130b2c]/90 px-4 text-xs font-semibold text-purple-200 transition hover:border-purple-500/40 hover:bg-[#1e1346] hover:text-white cursor-pointer disabled:opacity-60"
            >
              <RefreshCw
                className={clsx("h-3.5 w-3.5", isRefreshing && "animate-spin")}
              />
              Refresh
            </button>

            <Link
              href="/admin/qr-codes"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-purple-900/40 bg-[#130b2c]/90 px-4 text-xs font-semibold text-purple-200 transition hover:border-purple-500/40 hover:bg-[#1e1346] hover:text-white"
            >
              <QrCode className="h-3.5 w-3.5 text-purple-400" />
              All QR Codes
            </Link>

            <Link
              href="/admin/folders"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-5 text-xs font-bold text-white shadow-lg shadow-purple-950/50 transition-all hover:opacity-95 hover:-translate-y-0.5"
            >
              <Plus className="h-4 w-4" />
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
          className="group relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/45 hover:bg-[#1e1448]/85 hover:shadow-xl hover:shadow-purple-950/30 cursor-pointer"
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-purple-600 via-fuchsia-500 to-indigo-500 opacity-75 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-purple-200/60">Total Scans</p>
              <h2 className="mt-1.5 text-3xl font-extrabold tabular-nums tracking-tight text-white">
                {summary.totalScans.toLocaleString()}
              </h2>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-purple-600 to-indigo-600 text-white shadow-lg shadow-purple-950/50 transition-transform duration-200 group-hover:scale-105">
              <TrendingUp className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs min-h-[22px]">
            <span
              className={clsx(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold border",
                isPositiveGrowth
                  ? "bg-emerald-500/15 text-emerald-400 border-emerald-500/25"
                  : "bg-rose-500/15 text-rose-400 border-rose-500/25",
              )}
            >
              {isPositiveGrowth ? (
                <TrendingUp className="h-3 w-3" />
              ) : (
                <TrendingDown className="h-3 w-3" />
              )}
              {isPositiveGrowth ? "+" : ""}
              {summary.growth}%
            </span>
            <div className="relative flex items-center justify-end">
              <span className="text-slate-400 transition-all duration-200 group-hover:opacity-0 group-hover:translate-x-1">
                vs. previous 30 days
              </span>
              <span className="absolute right-0 inline-flex items-center gap-1 font-semibold text-purple-400 group-hover:text-purple-300 opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0 translate-x-1 whitespace-nowrap">
                View scan details <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>

        {/* Active QR Codes */}
        <div
          onClick={() => router.push("/admin/qr-codes")}
          className="group relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/45 hover:bg-[#1e1448]/85 hover:shadow-xl hover:shadow-purple-950/30 cursor-pointer"
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-indigo-500 via-purple-500 to-fuchsia-500 opacity-75 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-purple-200/60">
                Active QR Codes
              </p>
              <h2 className="mt-1.5 text-3xl font-extrabold tabular-nums tracking-tight text-white">
                {summary.activeQrCodes.toLocaleString()}
              </h2>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-950/50 transition-transform duration-200 group-hover:scale-105">
              <QrCode className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs min-h-[22px]">
            <span className="font-semibold text-indigo-300">
              {avgScansPerQR} avg scans per QR
            </span>
            <div className="relative flex items-center justify-end">
              <span className="text-slate-400 transition-all duration-200 group-hover:opacity-0 group-hover:translate-x-1">
                in your workspace
              </span>
              <span className="absolute right-0 inline-flex items-center gap-1 font-semibold text-indigo-400 group-hover:text-indigo-300 opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0 translate-x-1 whitespace-nowrap">
                View all QRs <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </div>
          </div>
        </div>

        {/* Unique Visitors */}
        <div
          onClick={() => router.push("/admin/qr-codes")}
          className="group relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/45 hover:bg-[#1e1448]/85 hover:shadow-xl hover:shadow-purple-950/30 cursor-pointer"
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-fuchsia-500 via-purple-500 to-indigo-500 opacity-75 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs font-medium text-purple-200/60">
                Unique Visitors
              </p>
              <h2 className="mt-1.5 text-3xl font-extrabold tabular-nums tracking-tight text-white">
                {summary.uniqueVisitors.toLocaleString()}
              </h2>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-purple-600 to-fuchsia-600 text-white shadow-lg shadow-purple-950/50 transition-transform duration-200 group-hover:scale-105">
              <Users className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs min-h-[22px]">
            <span className="rounded-full bg-purple-500/15 border border-purple-500/25 px-2 py-0.5 font-semibold text-purple-300">
              {uniqueRate}% unique rate
            </span>
            <div className="relative flex items-center justify-end">
              <span className="text-purple-300/60 transition-all duration-200 group-hover:opacity-0 group-hover:translate-x-1">
                distinct visitors
              </span>
              <span className="absolute right-0 inline-flex items-center gap-1 font-semibold text-fuchsia-400 group-hover:text-fuchsia-300 opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0 translate-x-1 whitespace-nowrap">
                Visitor insights <ArrowUpRight className="h-3.5 w-3.5" />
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
            "group relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/45 hover:bg-[#1e1448]/85 hover:shadow-xl hover:shadow-purple-950/30",
            summary.topPerformer?.id && "cursor-pointer",
          )}
        >
          <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-indigo-500 via-fuchsia-500 to-purple-500 opacity-75 group-hover:opacity-100 transition-opacity" />
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="text-xs font-medium text-purple-200/60">
                Top Performing QR
              </p>
              <h2
                className="mt-2 text-lg font-bold tracking-tight text-white truncate"
                title={summary.topPerformer?.name ?? "No scans yet"}
              >
                {summary.topPerformer?.name ?? "No scans yet"}
              </h2>
            </div>
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-950/40 shrink-0 transition-transform duration-200 group-hover:scale-105">
              <Trophy className="h-5 w-5" />
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-xs min-h-[22px]">
            <span className="font-semibold text-amber-300 tabular-nums">
              {(summary.topPerformer?.scans ?? 0).toLocaleString()} scans
            </span>
            <div className="relative flex items-center justify-end">
              <span className="text-purple-300/50 transition-all duration-200 group-hover:opacity-0 group-hover:translate-x-1">
                {summary.topPerformer?.id ? "top performer" : "waiting for scans"}
              </span>
              <span className="absolute right-0 inline-flex items-center gap-1 font-semibold text-amber-400 group-hover:text-amber-300 opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0 translate-x-1 whitespace-nowrap">
                {summary.topPerformer?.id ? "View analytics" : "No scans yet"} <ArrowUpRight className="h-3.5 w-3.5" />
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

      {/* ================= QR CODES BY FORMAT (Rich Dark-Purple Theme) ================= */}
      <section className="rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between mb-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/30 text-purple-300">
              <LayoutGrid className="h-4 w-4" />
            </span>
            <div>
              <h3 className="text-base font-semibold tracking-tight text-white">
                QR Codes by Format
              </h3>
              <p className="text-xs text-purple-200/60">
                Click any format to filter your QR library directly
              </p>
            </div>
          </div>
          <Link
            href="/admin/qr-codes"
            className="inline-flex items-center gap-1 text-xs font-semibold text-purple-400 hover:text-purple-300 transition"
          >
            View all {totalTypedQRs} QR codes
            <ArrowUpRight className="h-3.5 w-3.5" />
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
                    ? "bg-linear-to-br from-purple-600 to-indigo-600 border-transparent text-white shadow-xl shadow-purple-950/40"
                    : "bg-[#130b2c]/80 border-purple-900/40 text-purple-200/80 hover:border-purple-500/40 hover:bg-[#1e1346]/70",
                )}
              >
                <div
                  className={clsx(
                    "flex h-10 w-10 items-center justify-center rounded-xl transition-transform duration-300 group-hover:scale-110",
                    isSelected
                      ? "bg-white/20 text-white"
                      : "bg-purple-500/10 border border-purple-500/20 text-purple-400",
                  )}
                >
                  <Icon className="h-5 w-5" />
                </div>

                <div className="min-w-0 w-full">
                  <p className="text-xs font-semibold truncate">
                    {formatTypeName(item.type)}
                  </p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p
                      className={clsx(
                        "text-[11px] font-medium tabular-nums transition-all duration-200 group-hover:opacity-0 group-hover:translate-y-1",
                        isSelected ? "text-purple-100" : "text-purple-300/60",
                      )}
                    >
                      {item.count} {item.count === 1 ? "QR" : "QRs"} • {share}%
                    </p>
                    <p
                      className={clsx(
                        "absolute inset-x-0 top-0 inline-flex items-center justify-center gap-0.5 text-[11px] font-bold opacity-0 group-hover:opacity-100 transition-all duration-200 group-hover:translate-y-0 -translate-y-1 whitespace-nowrap",
                        isSelected ? "text-white" : "text-purple-400 group-hover:text-purple-300",
                      )}
                    >
                      Filter library <ArrowUpRight className="h-3 w-3" />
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
          <div className="lg:col-span-2 rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2.5 mb-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/30 text-purple-300">
                  <ShieldCheck className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-white">
                    Quick Management
                  </h3>
                  <p className="text-xs text-purple-200/60">
                    Direct access to core administration tools
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/admin/users"
                  className="group rounded-xl border border-purple-900/40 bg-[#130b2c]/80 p-4 transition-all hover:-translate-y-0.5 hover:border-purple-500/40 hover:bg-[#1e1346]/70"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <Users className="h-5 w-5 text-purple-400" />
                    <ArrowUpRight className="h-4 w-4 text-purple-400/40 group-hover:text-purple-300 transition-colors" />
                  </div>
                  <p className="text-xl font-bold text-white tabular-nums">
                    {totalUsersCount.toLocaleString()}
                  </p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p className="text-xs text-purple-200/60 transition-all duration-200 group-hover:opacity-0">
                      Registered Users
                    </p>
                    <p className="absolute inset-x-0 top-0 text-xs font-semibold text-purple-400 group-hover:text-purple-300 opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap">
                      Manage users →
                    </p>
                  </div>
                </Link>

                <Link
                  href="/admin/sub-plans"
                  className="group rounded-xl border border-purple-900/40 bg-[#130b2c]/80 p-4 transition-all hover:-translate-y-0.5 hover:border-purple-500/40 hover:bg-[#1e1346]/70"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <Layers className="h-5 w-5 text-fuchsia-400" />
                    <ArrowUpRight className="h-4 w-4 text-purple-400/40 group-hover:text-fuchsia-400 transition-colors" />
                  </div>
                  <p className="text-xl font-bold text-white tabular-nums">
                    {totalPlansCount.toLocaleString()}
                  </p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p className="text-xs text-purple-200/60 transition-all duration-200 group-hover:opacity-0">
                      Subscription Plans
                    </p>
                    <p className="absolute inset-x-0 top-0 text-xs font-semibold text-fuchsia-400 group-hover:text-fuchsia-300 opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap">
                      Manage plans →
                    </p>
                  </div>
                </Link>

                <Link
                  href="/admin/billing"
                  className="group rounded-xl border border-purple-900/40 bg-[#130b2c]/80 p-4 transition-all hover:-translate-y-0.5 hover:border-purple-500/40 hover:bg-[#1e1346]/70"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <CreditCard className="h-5 w-5 text-indigo-400" />
                    <ArrowUpRight className="h-4 w-4 text-purple-400/40 group-hover:text-indigo-400 transition-colors" />
                  </div>
                  <p className="text-sm font-semibold text-white">Billing</p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p className="text-xs text-purple-200/60 transition-all duration-200 group-hover:opacity-0">
                      Subscriptions & status
                    </p>
                    <p className="absolute inset-x-0 top-0 text-xs font-semibold text-indigo-400 group-hover:text-indigo-300 opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap">
                      View billing →
                    </p>
                  </div>
                </Link>

                <Link
                  href="/admin/settings"
                  className="group rounded-xl border border-purple-900/40 bg-[#130b2c]/80 p-4 transition-all hover:-translate-y-0.5 hover:border-purple-500/40 hover:bg-[#1e1346]/70"
                >
                  <div className="flex items-center justify-between mb-2.5">
                    <Settings className="h-5 w-5 text-sky-400" />
                    <ArrowUpRight className="h-4 w-4 text-purple-400/40 group-hover:text-sky-400 transition-colors" />
                  </div>
                  <p className="text-sm font-semibold text-white">Settings</p>
                  <div className="relative mt-0.5 min-h-[16px]">
                    <p className="text-xs text-purple-200/60 transition-all duration-200 group-hover:opacity-0">
                      Alerts & reports
                    </p>
                    <p className="absolute inset-x-0 top-0 text-xs font-semibold text-sky-400 group-hover:text-sky-300 opacity-0 group-hover:opacity-100 transition-all duration-200 whitespace-nowrap">
                      Configure →
                    </p>
                  </div>
                </Link>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-purple-900/35 flex items-center justify-between text-xs text-purple-200/60">
              <span>Your Folders: {totalFoldersCount}</span>
              <Link
                href="/admin/folders"
                className="font-semibold text-purple-400 hover:text-purple-300 transition"
              >
                Open Folders →
              </Link>
            </div>
          </div>

          {/* Recent Users */}
          <div className="lg:col-span-3 rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/30 text-indigo-300">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-white">
                    Recent Users
                  </h3>
                  <p className="text-xs text-purple-200/60">
                    Manage accounts and open user folder workspaces
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-purple-400/50" />
                  <input
                    type="search"
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    placeholder="Search users..."
                    className="h-8 w-40 rounded-lg border border-purple-900/50 bg-[#120a2a] pl-8 pr-2.5 text-xs text-slate-100 placeholder:text-purple-300/40 outline-none focus:border-purple-400 transition"
                  />
                </div>
                <Link
                  href="/admin/users"
                  className="inline-flex h-8 items-center rounded-lg border border-purple-900/40 bg-[#120a2a] px-3 text-xs font-semibold text-purple-300 hover:border-purple-500/40 transition"
                >
                  View all
                </Link>
              </div>
            </div>

            {filteredUsers.length === 0 ? (
              <div className="py-10 text-center text-xs text-purple-300/50">
                No users match your search.
              </div>
            ) : (
              <div className="space-y-2.5">
                {filteredUsers.map((u) => {
                  const isActiveUser = u.status === "ACTIVE";
                  return (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-purple-900/35 bg-[#130b2c]/80 px-3.5 py-2.5 transition hover:border-purple-500/40"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-linear-to-br from-purple-600 to-indigo-600 text-xs font-bold text-white shrink-0">
                          {getInitials(u.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">
                            {u.name}
                          </p>
                          <p className="text-xs text-purple-200/60 truncate">
                            {u.email}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <span
                          className={clsx(
                            "hidden sm:inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border",
                            isActiveUser
                              ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/25"
                              : "bg-[#18103c] text-purple-300/50 border-purple-900/40",
                          )}
                        >
                          <span
                            className={clsx(
                              "h-1.5 w-1.5 rounded-full",
                              isActiveUser ? "bg-emerald-400" : "bg-purple-400/40",
                            )}
                          />
                          {u.status}
                        </span>

                        <Link
                          href={`/admin/users/${u.id}/folders`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-purple-900/40 bg-[#18103c] px-2.5 py-1.5 text-xs font-semibold text-purple-200 transition hover:border-purple-500/40 hover:text-white"
                        >
                          <Folder className="h-3.5 w-3.5 text-purple-400" />
                          Folders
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
          <div className="lg:col-span-2 rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between gap-2 mb-5">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-purple-600 to-indigo-600 text-white">
                    <Sparkles className="h-4 w-4" />
                  </span>
                  <div>
                    <h3 className="text-base font-semibold tracking-tight text-white">
                      {subscription?.name ?? "Active Plan"}
                    </h3>
                    <p className="text-xs text-purple-200/60">
                      Subscription usage overview
                    </p>
                  </div>
                </div>

                <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wide text-emerald-300">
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
                        <span className="font-medium text-purple-200">
                          {q.label}
                        </span>
                        <span className="font-semibold tabular-nums text-white">
                          {q.used.toLocaleString()}{" "}
                          <span className="font-normal text-purple-300/50">
                            / {unlimited ? "Unlimited" : q.max!.toLocaleString()}
                          </span>
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#110a26]">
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

            <div className="mt-5 pt-4 border-t border-purple-900/35 flex items-center justify-between text-xs">
              <span className="text-purple-300/60">
                {subscription?.expiryDate
                  ? `Valid until ${new Date(subscription.expiryDate).toLocaleDateString()}`
                  : "Active subscription"}
              </span>
              <span className="font-semibold text-purple-300">
                {subscription?.allowCustomDesign
                  ? "Custom Design Included"
                  : "Standard Design"}
              </span>
            </div>
          </div>

          {/* Your Folders */}
          <div className="lg:col-span-3 rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/30 text-indigo-300">
                  <FolderOpen className="h-4 w-4" />
                </span>
                <div>
                  <h3 className="text-base font-semibold tracking-tight text-white">
                    Your Folders
                  </h3>
                  <p className="text-xs text-purple-200/60">
                    Open a folder to manage or create QR codes
                  </p>
                </div>
              </div>
              <Link
                href="/admin/folders"
                className="inline-flex items-center gap-1 rounded-lg border border-purple-900/40 bg-[#120a2a] px-3 py-1.5 text-xs font-semibold text-purple-300 hover:border-purple-500/40 transition"
              >
                Manage Folders
                <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {folders.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-purple-900/40 bg-[#130b2c]/50 py-10 text-center">
                <Folder className="h-8 w-8 text-purple-400/50 mb-2" />
                <p className="text-sm font-semibold text-purple-200">
                  No folders created yet
                </p>
                <p className="text-xs text-purple-300/50 mt-1 mb-4">
                  Organize your QR codes by creating your first folder.
                </p>
                <Link
                  href="/admin/folders"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-linear-to-r from-purple-600 to-indigo-600 px-4 py-2 text-xs font-semibold text-white"
                >
                  <Plus className="h-3.5 w-3.5" /> Create Folder
                </Link>
              </div>
            ) : (
              <div className="grid gap-3 sm:grid-cols-2">
                {folders.slice(0, 6).map((folder) => (
                  <Link
                    key={folder.id}
                    href={`/admin/folders/${encodeURIComponent(folder.name)}`}
                    className="group flex items-center justify-between gap-3 rounded-xl border border-purple-900/35 bg-[#130b2c]/80 p-4 transition-all hover:-translate-y-0.5 hover:border-purple-500/40 hover:bg-[#1e1346]/70"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-500/10 border border-purple-500/25 text-purple-400 shrink-0 group-hover:bg-linear-to-br group-hover:from-purple-600 group-hover:to-indigo-600 group-hover:text-white group-hover:border-transparent transition-all">
                        <Folder className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {folder.name}
                        </p>
                        <p className="text-xs text-purple-200/60 tabular-nums">
                          {folder.qrCount} {folder.qrCount === 1 ? "QR" : "QRs"}{" "}
                          • {folder.totalScans.toLocaleString()} scans
                        </p>
                      </div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-purple-400/40 group-hover:text-purple-300 transition-colors shrink-0" />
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
        <div className="rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-6 transition-colors hover:border-purple-500/40">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between mb-5">
            <div className="flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-linear-to-br from-purple-600/20 to-indigo-600/20 border border-purple-500/30 text-purple-300">
                <QrCode className="h-4 w-4" />
              </span>
              <div>
                <h3 className="text-base font-semibold tracking-tight text-white">
                  Recent QR Codes
                </h3>
                <p className="text-xs text-purple-200/60">
                  Preview, copy links, or open analytics in one click
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-purple-400/50" />
                <input
                  type="search"
                  value={qrSearch}
                  onChange={(e) => setQrSearch(e.target.value)}
                  placeholder="Search QRs..."
                  className="h-8 w-32 sm:w-40 rounded-lg border border-purple-900/50 bg-[#120a2a] pl-8 pr-2.5 text-xs text-slate-100 placeholder:text-purple-300/40 outline-none focus:border-purple-400 transition"
                />
              </div>

              <div className="inline-flex rounded-lg border border-purple-900/40 bg-[#120a2a] p-0.5">
                {(["all", "active", "inactive"] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setQrStatusFilter(status)}
                    className={clsx(
                      "px-2 py-1 rounded-md text-[11px] font-semibold capitalize transition cursor-pointer",
                      qrStatusFilter === status
                        ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white"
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
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-purple-900/40 bg-[#130b2c] text-purple-400/60 mb-3">
                <QrCode className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-purple-200">
                No QR codes found
              </p>
              <p className="mt-1 text-xs text-purple-300/50">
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
                    className="flex items-center justify-between gap-3 rounded-xl border border-purple-900/35 bg-[#130b2c]/80 px-3.5 py-2.5 transition hover:border-purple-500/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => setPreviewQr(qr)}
                        title="Preview QR"
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-purple-500/15 border border-purple-500/30 text-purple-300 shrink-0 transition hover:bg-purple-600 hover:text-white cursor-pointer"
                      >
                        <Icon className="h-4 w-4" />
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setPreviewQr(qr)}
                            className="text-sm font-semibold text-white hover:text-purple-300 truncate text-left cursor-pointer"
                          >
                            {qr.name}
                          </button>
                          <span
                            className={clsx(
                              "h-2 w-2 rounded-full shrink-0",
                              qr.isActive ? "bg-emerald-400" : "bg-rose-400",
                            )}
                            title={qr.isActive ? "Active" : "Inactive"}
                          />
                        </div>
                        <div className="mt-0.5 flex items-center gap-2 text-[11px] text-purple-300/50">
                          <span className="uppercase tracking-wider">
                            {qr.type.replaceAll("_", " ")}
                          </span>
                          <span>•</span>
                          <span className="font-mono text-purple-200/60 truncate max-w-28">
                            /r/{qr.token}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right tabular-nums mr-1">
                        <p className="text-sm font-bold text-emerald-400">
                          {Number(qr.scanCount).toLocaleString()}
                        </p>
                        <p className="text-[10px] text-purple-300/50">scans</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => setPreviewQr(qr)}
                        title="Preview QR"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-900/40 bg-[#18103c] text-purple-300 transition hover:border-purple-500/40 hover:bg-purple-600/20 hover:text-white cursor-pointer"
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopyShortUrl(qr)}
                        title="Copy link"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-900/40 bg-[#18103c] text-purple-300 transition hover:border-purple-500/40 hover:bg-purple-600/20 hover:text-white cursor-pointer"
                      >
                        {isCopied ? (
                          <Check className="h-3.5 w-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" />
                        )}
                      </button>

                      <Link
                        href={`/admin/qr-codes/${qr.id}/analytics`}
                        title="View analytics"
                        className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-900/40 bg-[#18103c] text-purple-300 transition hover:border-indigo-500/40 hover:bg-indigo-600/20 hover:text-white"
                      >
                        <BarChart2 className="h-3.5 w-3.5" />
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
