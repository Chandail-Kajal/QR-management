/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useMemo, useState } from "react";
import { useDebounce } from "use-debounce";
import { TQRDTO, TCreateQRDTO } from "@/types";
import { QRActionsDropdown } from "./components/qr-action-dropdown";
import { QRPreviewModal } from "./components/qr-preview-modal";
import { useFolderQRs, useQRs, useQrTypeCounts } from "@/hooks/use-qrs";
import { QrModalForm } from "./components/add-update-modal";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  changeStatus,
  createQR,
  deleteQR,
  updateQr,
} from "@/services/qr.service";
import { toast } from "sonner";
import { getQRTypeIcon } from "@/lib/preview-type-icon";
import {
  ArrowUpDown,
  BarChart2,
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  FolderOpen,
  LayoutGrid,
  List,
  Plus,
  QrCode,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import { BreadcrumbItem, useUIStore } from "@/stores/ui.store";
import { useRouter } from "next/navigation";
import { getFolderByName } from "@/services/folder.service";
import { Breadcrumbs } from "../bread-crumbs";
import { useFolderOptions } from "@/hooks/use-folders";
import { useAuthStore } from "@/stores/auth.store";
import { useUserById } from "@/hooks/use-users";
import { useMounted } from "@/hooks/use-mounted";
import clsx from "clsx";
import { Switch } from "../ui/switch";
import { MobileExpandableCard } from "../mobile-expandable-card";

const TYPE_STYLES: Record<string, string> = {
  URL: "bg-purple-500/15 text-purple-300 border-purple-500/25",
  TEXT: "bg-indigo-500/15 text-indigo-300 border-indigo-500/25",
  EMAIL: "bg-sky-500/15 text-sky-300 border-sky-500/25",
  PHONE: "bg-emerald-500/15 text-emerald-300 border-emerald-500/25",
  SMS: "bg-amber-500/15 text-amber-300 border-amber-500/25",
  WHATSAPP: "bg-emerald-500/15 text-emerald-300 border-emerald-500/25",
  WIFI: "bg-violet-500/15 text-violet-300 border-violet-500/25",
  VCARD: "bg-amber-500/15 text-amber-300 border-amber-500/25",
  FILE: "bg-slate-500/20 text-slate-300 border-slate-500/30",
  GOOGLE_REVIEW: "bg-yellow-500/15 text-yellow-300 border-yellow-500/25",
  INSTAGRAM: "bg-fuchsia-500/15 text-fuchsia-300 border-fuchsia-500/25",
  FACEBOOK: "bg-blue-500/15 text-blue-300 border-blue-500/25",
  LINKEDIN: "bg-sky-500/15 text-sky-300 border-sky-500/25",
  X: "bg-slate-500/20 text-slate-200 border-slate-500/30",
  YOUTUBE: "bg-rose-500/15 text-rose-300 border-rose-500/25",
  TIKTOK: "bg-pink-500/15 text-pink-300 border-pink-500/25",
  SOCIAL: "bg-purple-500/15 text-purple-300 border-purple-500/25",
};

function getTypeStyle(type: string) {
  return (
    TYPE_STYLES[type] ??
    "bg-purple-500/15 text-purple-300 border-purple-500/25"
  );
}

function getContentPreview(qr: TQRDTO) {
  const content = qr.content as any;
  if (!content) return "-";
  switch (qr.type) {
    case "URL":
      return content.url;
    case "TEXT":
      return content.text;
    case "EMAIL":
      return content.email;
    case "PHONE":
      return content.phone;
    case "SMS":
      return content.message || content.phone;
    case "WIFI":
      return `SSID: ${content.ssid}`;
    case "VCARD":
      return `${content.firstName ?? ""} ${content.lastName ?? ""}`.trim();
    case "WHATSAPP":
      return content.phone;
    case "FILE":
      return content.fileName || content.url || "-";
    case "GOOGLE_REVIEW":
      return content.reviewUrl || (content.placeId ? `Place ID: ${content.placeId}` : "-");
    case "INSTAGRAM":
    case "FACEBOOK":
    case "LINKEDIN":
    case "X":
    case "YOUTUBE":
    case "TIKTOK":
    case "SOCIAL":
      return (
        content.url ||
        (content.platform
          ? `${content.platform}: ${content.username || content.url}`
          : content.title || "Social Links")
      );
    default:
      return "-";
  }
}

type SortKey = "newest" | "scans" | "name";
type StatusFilter = "all" | "active" | "inactive";
type ViewMode = "table" | "grid";

export function QRsPage({
  folderName,
  userId,
}: {
  folderName?: string;
  userId?: string;
}) {
  const { setBreadcrumbs, theme } = useUIStore();
  const mounted = useMounted();
  const isLight = mounted && theme === "light";
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [search, setSearch] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [type, setType] = useState<string>(() => {
    if (typeof window === "undefined") return "all";
    return new URLSearchParams(window.location.search).get("type") ?? "all";
  });
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [sortBy, setSortBy] = useState<SortKey>("newest");
  const [viewMode, setViewMode] = useState<ViewMode>("table");
  const [copiedId, setCopiedId] = useState<number | null>(null);
  const [previewQr, setPreviewQr] = useState<TQRDTO | null>(null);
  const [folderSearch, setFolderSearch] = useState<string>("");
  const [debouncedFolderSearch] = useDebounce(folderSearch, 500);
  const [debouncedSearch] = useDebounce(search, 400);
  const [editValues, setEditValues] = useState<TQRDTO | null>(null);
  const [expandedMobileQrId, setExpandedMobileQrId] = useState<number | null>(null);

  const queryClient = useQueryClient();
  const { user } = useAuthStore();
  const router = useRouter();

  const isAdmin = user?.role === "ADMIN";
  const decodedFolderName = folderName ? decodeURIComponent(folderName) : "";

  const { data: userDetails } = useUserById(userId, !!userId);

  const { data: folder } = useQuery({
    queryKey: [`folders/${folderName}`],
    queryFn: async () => getFolderByName({ name: folderName as string }),
    enabled: !!folderName,
  });

  const { data: typeCountArray = [] } = useQrTypeCounts({
    folderId: folder?.id,
    userId,
  });

  const folderOptions = useFolderOptions(debouncedFolderSearch, !folderName);

  const folderQRs = useFolderQRs(
    {
      page,
      limit,
      search: debouncedSearch,
      ...(type !== "all" && { type }),
    },
    {
      folderId: folder?.id as number,
      userId,
    },
    !!folderName && !!folder?.id,
  );

  const allQRs = useQRs(
    {
      page,
      search: debouncedSearch,
      ...(type !== "all" && { type }),
    },
    !folderName,
  );

  const { data, isLoading } = folderName ? folderQRs : allQRs;

  useEffect(() => {
    const crumbs = [];
    if (folderName && !userId) {
      crumbs.push({ label: "Folders", href: "/admin/folders" });
      crumbs.push({ label: decodedFolderName, href: "" });
    } else if (folderName && userId) {
      crumbs.push({ label: "Users", href: "/admin/users" });
      crumbs.push({
        label: userDetails?.name ?? "User",
        href: `/admin/users/${userId}/folders`,
      });
      crumbs.push({
        label: decodedFolderName,
        href: `/admin/users/${userId}/folders/${folderName}`,
      });
    } else {
      crumbs.push({ label: "All QR Codes", href: "/admin/qr-codes" });
    }

    setBreadcrumbs(crumbs as BreadcrumbItem[]);
  }, [setBreadcrumbs, folderName, decodedFolderName, userId, userDetails]);

  const mutation = useMutation({
    mutationFn: async (formData: TCreateQRDTO) => {
      if (editValues) {
        await updateQr(editValues.id, {
          ...formData,
          ...(folderName && { folderId: folder?.id }),
          ...(userId && { userId }),
        });
      } else {
        await createQR({
          ...formData,
          ...(folderName && { folderId: folder?.id }),
          ...(userId && { userId }),
        });
      }
    },
    onError: (err) => toast.error(`Error: ${err.message}`),
    onSuccess: () => {
      toast.success(
        editValues ? "QR code updated successfully" : "QR code created successfully",
      );
      setCreateOpen(false);
      setEditValues(null);
      queryClient.invalidateQueries({
        queryKey: [folderName ? `qrs/${folder?.id}` : "qrs"],
      });
      queryClient.invalidateQueries({ queryKey: ["qr-type-with-counts"] });
    },
  });

  const statusMutation = useMutation({
    mutationFn: changeStatus,
    onError: (err) => toast.error(`Error: ${err.message}`),
    onSuccess: () => {
      toast.success("QR status updated");
      queryClient.invalidateQueries({
        queryKey: [folderName ? `qrs/${folder?.id}` : "qrs"],
      });
      queryClient.invalidateQueries({ queryKey: ["qr-type-with-counts"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: deleteQR,
    onError: (err) => toast.error(`Error: ${err.message}`),
    onSuccess: () => {
      toast.success("QR code deleted");
      queryClient.invalidateQueries({
        queryKey: [folderName ? `qrs/${folder?.id}` : "qrs"],
      });
      queryClient.invalidateQueries({ queryKey: ["qr-type-with-counts"] });
    },
  });

  const onEdit = (qr: TQRDTO) => {
    setEditValues(qr);
    setCreateOpen(true);
  };

  const onDelete = (id: string | number) => {
    deleteMutation.mutate(id);
  };

  const goToAnalytics = (qrId: number | string) => {
    router.push(
      folderName
        ? `/admin/folders/${folderName}/analytics/${qrId}`
        : `/admin/qr-codes/${qrId}/analytics`,
    );
  };

  const handleCopyShortUrl = async (qr: TQRDTO) => {
    const url = `${window.location.origin}/r/${qr.token}`;
    await navigator.clipboard.writeText(url);
    setCopiedId(qr.id);
    toast.success("QR redirect link copied");
    setTimeout(() => {
      setCopiedId((prev) => (prev === qr.id ? null : prev));
    }, 1800);
  };

  const rawItems = useMemo(() => data?.items ?? [], [data]);

  const pageStats = useMemo(() => {
    const active = rawItems.filter((q) => q.isActive).length;
    const inactive = rawItems.length - active;
    const scans = rawItems.reduce((sum, q) => sum + Number(q.scanCount || 0), 0);
    return { active, inactive, scans };
  }, [rawItems]);

  const visibleItems = useMemo(() => {
    const filtered = rawItems.filter((qr) => {
      if (statusFilter === "active") return qr.isActive;
      if (statusFilter === "inactive") return !qr.isActive;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === "scans") {
        return Number(b.scanCount || 0) - Number(a.scanCount || 0);
      }
      if (sortBy === "name") {
        return a.name.localeCompare(b.name);
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [rawItems, statusFilter, sortBy]);

  const maxScansInView = useMemo(
    () => Math.max(1, ...visibleItems.map((q) => Number(q.scanCount || 0))),
    [visibleItems],
  );

  const totalCount = useMemo(
    () => typeCountArray.reduce((acc, curr) => acc + curr.count, 0),
    [typeCountArray],
  );

  const paginationInfo = {
    page,
    limit,
    totalItems: data?.pagination?.totalItems ?? rawItems.length,
    totalPages: data?.pagination?.totalPages ?? 1,
  };

  const canCreateHere = Boolean(folderName && folder);

  return (
    <div
      className={clsx(
        "-m-3.5 sm:-m-5 lg:-m-6 min-h-[calc(100%+1.75rem)] sm:min-h-[calc(100%+2.5rem)] lg:min-h-[calc(100%+3rem)] p-3.5 sm:p-5 lg:p-6 transition-colors duration-200",
        isLight
          ? "bg-[#f5f6fc] text-slate-900 selection:bg-purple-500/20"
          : "bg-linear-to-b from-[#110a28] via-[#0d0822] to-[#090518] text-slate-100 selection:bg-purple-500/30 selection:text-purple-200",
      )}
    >
      <div className="w-full space-y-6 pb-16">
        <Breadcrumbs variant={isLight ? "light" : "dark"} />

        {/* ================= HERO HEADER (Rich Dark-Purple Theme) ================= */}
        <section className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-4 sm:p-6">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 -bottom-24 h-56 w-56 rounded-full bg-indigo-600/20 blur-3xl" />

          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
                {folderName ? (
                  <>
                    <FolderOpen className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                    <span>Folder Collection</span>
                  </>
                ) : (
                  <>
                    <Sparkles className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                    <span>QR Library</span>
                  </>
                )}
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {folderName ? (
                  <>
                    Folder:{" "}
                    <span className="bg-linear-to-r from-purple-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                      {decodedFolderName}
                    </span>
                  </>
                ) : (
                  <>
                    All{" "}
                    <span className="bg-linear-to-r from-purple-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                      QR Codes
                    </span>
                  </>
                )}
              </h1>

              <p className="text-sm text-purple-200/70">
                {folderName
                  ? "Preview, share, toggle status, or create new dynamic QR codes inside this folder."
                  : "Browse, filter, preview, and monitor every dynamic QR code across your workspace."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {canCreateHere ? (
                <button
                  type="button"
                  onClick={() => {
                    setEditValues(null);
                    setCreateOpen(true);
                  }}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-5 text-xs font-bold text-white shadow-lg shadow-purple-950/50 transition-all hover:opacity-95 hover:-translate-y-0.5 cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Create New QR
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => router.push("/admin/folders")}
                  className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-5 text-xs font-bold text-white shadow-lg shadow-purple-950/50 transition-all hover:opacity-95 hover:-translate-y-0.5 cursor-pointer"
                >
                  <FolderOpen className="h-4 w-4" />
                  Open Folders to Create QR
                </button>
              )}
            </div>
          </div>

          {/* Interactive Quick Stats Strip */}
          <div className="relative mt-5 pt-5 border-t border-purple-900/35 grid grid-cols-2 sm:grid-cols-4 gap-3">
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={clsx(
                "rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer",
                statusFilter === "all"
                  ? "border-purple-500/50 bg-purple-500/20"
                  : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3a]",
              )}
            >
              <p className="text-[11px] uppercase tracking-wider text-purple-200/60">
                Total QR Codes
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-white">
                {paginationInfo.totalItems.toLocaleString()}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFilter((s) => (s === "active" ? "all" : "active"))
              }
              className={clsx(
                "rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer",
                statusFilter === "active"
                  ? "border-emerald-500/50 bg-emerald-500/15"
                  : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3a]",
              )}
            >
              <p className="text-[11px] uppercase tracking-wider text-purple-200/60">
                Active (Page)
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-400">
                {pageStats.active}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setStatusFilter((s) => (s === "inactive" ? "all" : "inactive"))
              }
              className={clsx(
                "rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer",
                statusFilter === "inactive"
                  ? "border-rose-500/50 bg-rose-500/15"
                  : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3a]",
              )}
            >
              <p className="text-[11px] uppercase tracking-wider text-purple-200/60">
                Inactive (Page)
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-rose-400">
                {pageStats.inactive}
              </p>
            </button>

            <div className="rounded-xl border border-purple-900/40 bg-[#130b2c]/80 px-3.5 py-2.5">
              <p className="text-[11px] uppercase tracking-wider text-purple-200/60">
                Scans (Page)
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-purple-300">
                {pageStats.scans.toLocaleString()}
              </p>
            </div>
          </div>
        </section>

        {/* ================= INTERACTIVE FILTER & CONTROL BAR (Rich Dark-Purple Theme) ================= */}
        <section className="rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-4 space-y-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search */}
            <div className="relative flex-1 max-w-md">
              <Search className={clsx("pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2", isLight ? "text-black" : "text-white")} />
              <input
                type="text"
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
                placeholder="Search by QR name or token..."
                className="h-10 w-full rounded-xl border border-purple-900/50 bg-[#120a2a] pl-10 pr-9 text-sm text-slate-100 placeholder:text-purple-300/40 outline-none transition focus:border-purple-400 focus:ring-2 focus:ring-purple-500/20"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setPage(1);
                  }}
                  aria-label="Clear search"
                  className={clsx("absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 transition cursor-pointer", isLight ? "text-black hover:opacity-80" : "text-purple-300/60 hover:text-white")}
                >
                  <X className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                </button>
              )}
            </div>

            {/* Right Controls: Status + Sort + View Mode */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Status Filter Pills */}
              <div className="inline-flex rounded-xl border border-purple-900/40 bg-[#120a2a] p-1">
                {(["all", "active", "inactive"] as StatusFilter[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={clsx(
                      "px-3 py-1 rounded-lg text-xs font-semibold capitalize transition cursor-pointer",
                      statusFilter === st
                        ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white"
                        : "text-purple-200/60 hover:text-white",
                    )}
                  >
                    {st}
                  </button>
                ))}
              </div>

              {/* Sort Pills */}
              <div className="inline-flex items-center rounded-xl border border-purple-900/40 bg-[#120a2a] p-1">
                <span className={clsx("hidden sm:inline-flex items-center gap-1 px-2 text-[11px] font-medium", isLight ? "text-slate-600" : "text-purple-300/60")}>
                  <ArrowUpDown className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} /> Sort:
                </span>
                {(
                  [
                    { id: "newest", label: "Newest" },
                    { id: "scans", label: "Scans" },
                    { id: "name", label: "Name" },
                  ] as { id: SortKey; label: string }[]
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => setSortBy(s.id)}
                    className={clsx(
                      "px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer",
                      sortBy === s.id
                        ? "bg-[#20144a] text-purple-300"
                        : "text-purple-200/60 hover:text-white",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>

              {/* Table / Grid Switcher */}
              <div className="inline-flex rounded-xl border border-purple-900/40 bg-[#120a2a] p-1">
                <button
                  type="button"
                  onClick={() => setViewMode("table")}
                  title="Table layout"
                  className={clsx(
                    "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer",
                    viewMode === "table"
                      ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white"
                      : "text-purple-200/60 hover:text-white",
                  )}
                >
                  <List className={clsx("h-3.5 w-3.5", viewMode === "table" ? "text-white" : isLight ? "text-black" : "text-white")} />
                  Table
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  title="Card grid layout"
                  className={clsx(
                    "flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold transition cursor-pointer",
                    viewMode === "grid"
                      ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white"
                      : "text-purple-200/60 hover:text-white",
                  )}
                >
                  <LayoutGrid className={clsx("h-3.5 w-3.5", viewMode === "grid" ? "text-white" : isLight ? "text-black" : "text-white")} />
                  Grid
                </button>
              </div>
            </div>
          </div>

          {/* Interactive QR Format Filter Chips */}
          <div className="flex flex-wrap items-center gap-2 pt-3 border-t border-purple-900/35">
            <button
              type="button"
              onClick={() => {
                setType("all");
                setPage(1);
              }}
              className={clsx(
                "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer",
                type === "all"
                  ? "bg-linear-to-r from-purple-600 to-indigo-600 border-transparent text-white shadow-md shadow-purple-950/40"
                  : "border-purple-900/40 bg-[#130b2c]/80 text-purple-200/80 hover:border-purple-500/40 hover:bg-[#1e1346] hover:text-white",
              )}
            >
              <span>All Formats</span>
              <span
                className={clsx(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                  type === "all"
                    ? "bg-white/20 text-white"
                    : "bg-[#20144a] text-purple-300",
                )}
              >
                {totalCount}
              </span>
            </button>

            {typeCountArray.map((ob) => {
              const active = type === ob.type;
              return (
                <button
                  key={ob.type}
                  type="button"
                  onClick={() => {
                    setType(ob.type);
                    setPage(1);
                  }}
                  className={clsx(
                    "inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap transition-all cursor-pointer",
                    active
                      ? "bg-linear-to-r from-purple-600 to-indigo-600 border-transparent text-white shadow-md shadow-purple-950/40"
                      : "border-purple-900/40 bg-[#130b2c]/80 text-purple-200/80 hover:border-purple-500/40 hover:bg-[#1e1346] hover:text-white",
                  )}
                >
                  <span>{ob.type.replaceAll("_", " ")}</span>
                  <span
                    className={clsx(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                      active
                        ? "bg-white/20 text-white"
                        : "bg-[#20144a] text-purple-300",
                    )}
                  >
                    {ob.count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* ================= MAIN CONTENT (TABLE OR GRID) ================= */}
        {isLoading ? (
          <div className="space-y-3 animate-pulse">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-20 rounded-2xl border border-purple-900/30 bg-[#17103a]/50"
              />
            ))}
          </div>
        ) : visibleItems.length === 0 ? (
          <div className="rounded-2xl border border-purple-500/20 bg-[#17103a]/60 p-14 text-center flex flex-col items-center justify-center">
            <div className={clsx("flex h-14 w-14 items-center justify-center rounded-2xl mb-4 border", isLight ? "border-slate-200 bg-slate-100 text-black" : "bg-linear-to-br from-purple-600/20 to-indigo-600/20 border-purple-500/30 text-white")}>
              <QrCode className={clsx("h-7 w-7", isLight ? "text-black" : "text-white")} strokeWidth={1.6} />
            </div>
            <h3 className="text-base font-bold text-white mb-1.5">
              No QR codes match your current view
            </h3>
            <p className="text-xs text-purple-200/60 max-w-sm leading-relaxed mb-5">
              {search || type !== "all" || statusFilter !== "all"
                ? "Try clearing your search query or filters to see more QR codes."
                : "Create your first dynamic QR code to start tracking scans and analytics."}
            </p>
            <div className="flex items-center gap-2.5">
              {(search || type !== "all" || statusFilter !== "all") && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setType("all");
                    setStatusFilter("all");
                    setPage(1);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-purple-900/40 bg-[#120a2a] px-4 text-xs font-semibold text-purple-200 hover:border-purple-500/40 cursor-pointer"
                >
                  Reset Filters
                </button>
              )}
              {canCreateHere && (
                <button
                  type="button"
                  onClick={() => {
                    setEditValues(null);
                    setCreateOpen(true);
                  }}
                  className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-4 text-xs font-bold text-white cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Create New QR
                </button>
              )}
            </div>
          </div>
        ) : viewMode === "table" ? (
          /* ================= RESPONSIVE MOBILE EXPANDABLE CARDS + DESKTOP TABLE ================= */
          <section className="space-y-3 md:space-y-0 md:overflow-hidden md:rounded-2xl md:border md:border-purple-500/20 md:bg-[#17103a]/75 md:shadow-2xl md:shadow-purple-950/25">
            {/* Mobile Tap-to-Expand Cards (< md) */}
            <div className="space-y-3 md:hidden">
              {visibleItems.map((qr) => {
                const Icon = getQRTypeIcon(qr.type);
                const scanNum = Number(qr.scanCount || 0);
                const scanBarPct = Math.max(
                  4,
                  Math.round((scanNum / maxScansInView) * 100),
                );
                const isCopied = copiedId === qr.id;
                const isExpanded = expandedMobileQrId === qr.id;

                return (
                  <MobileExpandableCard
                    key={qr.id}
                    expanded={isExpanded}
                    onToggle={() =>
                      setExpandedMobileQrId((prev) =>
                        prev === qr.id ? null : qr.id,
                      )
                    }
                    isLight={isLight}
                    header={
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={clsx(
                            "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                            isLight
                              ? "bg-slate-100 border-slate-200 text-black"
                              : getTypeStyle(qr.type),
                          )}
                        >
                          <Icon
                            className={clsx(
                              "h-4 w-4",
                              isLight ? "text-black" : "text-white",
                            )}
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={clsx(
                                "text-sm font-bold truncate",
                                isLight ? "text-slate-900" : "text-white",
                              )}
                            >
                              {qr.name}
                            </span>
                            <span
                              className={clsx(
                                "h-2 w-2 rounded-full shrink-0",
                                qr.isActive ? "bg-emerald-400" : "bg-rose-400",
                              )}
                              title={qr.isActive ? "Active" : "Inactive"}
                            />
                          </div>
                          <div className="mt-0.5 flex items-center gap-2 text-[11px]">
                            <span
                              className={clsx(
                                "rounded border px-1.5 py-0.2 text-[10px] font-semibold uppercase tracking-wider",
                                getTypeStyle(qr.type),
                              )}
                            >
                              {qr.type.replaceAll("_", " ")}
                            </span>
                            <span
                              className={clsx(
                                "tabular-nums font-medium",
                                isLight ? "text-slate-500" : "text-purple-200/70",
                              )}
                            >
                              {scanNum.toLocaleString()} scans
                            </span>
                          </div>
                        </div>
                      </div>
                    }
                    rows={[
                      {
                        label: "Destination",
                        value: (
                          <span className="text-xs break-all">
                            {getContentPreview(qr)}
                          </span>
                        ),
                      },
                      {
                        label: "Short Link",
                        value: (
                          <button
                            type="button"
                            onClick={() => handleCopyShortUrl(qr)}
                            className={clsx(
                              "inline-flex items-center gap-1.5 rounded-md border px-2 py-1 text-[11px] font-mono transition cursor-pointer",
                              isLight
                                ? "border-slate-200 bg-slate-50 text-slate-700 hover:border-purple-300"
                                : "border-purple-900/40 bg-[#18103c] text-purple-200 hover:border-purple-500/40",
                            )}
                          >
                            <span>/r/{qr.token}</span>
                            {isCopied ? (
                              <Check className="h-3 w-3 text-emerald-400" />
                            ) : (
                              <Copy
                                className={clsx(
                                  "h-3 w-3",
                                  isLight ? "text-black" : "text-white",
                                )}
                              />
                            )}
                          </button>
                        ),
                      },
                      {
                        label: "Status",
                        value: (
                          <div className="flex items-center gap-2.5 flex-wrap">
                            <span
                              className={clsx(
                                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold",
                                qr.isActive
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                  : "border-rose-500/30 bg-rose-500/10 text-rose-400",
                              )}
                            >
                              <span
                                className={clsx(
                                  "h-1.5 w-1.5 rounded-full",
                                  qr.isActive ? "bg-emerald-400" : "bg-rose-400",
                                )}
                              />
                              {qr.isActive ? "Active" : "Inactive"}
                            </span>
                            {isAdmin && (
                              <Switch
                                id={`mobile-switch-${qr.id}`}
                                checked={qr.isActive}
                                aria-label={`Toggle ${qr.name} status`}
                                className={clsx(
                                  "transition-colors",
                                  qr.isActive
                                    ? "!bg-emerald-500 data-[state=checked]:!bg-emerald-500"
                                    : "!bg-[#281c50] data-[state=unchecked]:!bg-[#281c50]",
                                )}
                                onCheckedChange={(checked) => {
                                  statusMutation.mutate({
                                    id: qr.id,
                                    isActive: checked,
                                  });
                                }}
                              />
                            )}
                          </div>
                        ),
                      },
                      {
                        label: "Scans",
                        value: (
                          <div className="w-full max-w-[160px] space-y-1">
                            <div className="flex items-baseline justify-between gap-2 tabular-nums">
                              <span className="font-bold">
                                {scanNum.toLocaleString()}
                              </span>
                              <span
                                className={clsx(
                                  "text-[10px]",
                                  isLight ? "text-slate-500" : "text-purple-300/60",
                                )}
                              >
                                {qr.scanLimit
                                  ? `/ ${qr.scanLimit.toLocaleString()}`
                                  : "scans"}
                              </span>
                            </div>
                            <div
                              className={clsx(
                                "h-1.5 w-full overflow-hidden rounded-full",
                                isLight ? "bg-slate-200" : "bg-[#1e1445]",
                              )}
                            >
                              <div
                                className="h-full rounded-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500"
                                style={{ width: `${scanBarPct}%` }}
                              />
                            </div>
                          </div>
                        ),
                      },
                      {
                        label: "Created",
                        value: (
                          <span>
                            {new Date(qr.createdAt).toLocaleDateString(
                              undefined,
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              },
                            )}
                          </span>
                        ),
                      },
                      {
                        label: "Actions",
                        value: (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewQr(qr)}
                              title="Preview & Download QR"
                              className={clsx(
                                "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-purple-300"
                                  : "border-purple-900/40 bg-[#18103c] text-white hover:border-purple-500/45",
                              )}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              Preview
                            </button>
                            <button
                              type="button"
                              onClick={() => goToAnalytics(qr.id)}
                              title="View analytics"
                              className={clsx(
                                "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-semibold transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-indigo-300"
                                  : "border-purple-900/40 bg-[#18103c] text-white hover:border-indigo-500/45",
                              )}
                            >
                              <BarChart2 className="h-3.5 w-3.5" />
                              Stats
                            </button>
                            <QRActionsDropdown
                              qr={qr}
                              onPreview={setPreviewQr}
                              onAnalytics={goToAnalytics}
                              onEdit={onEdit}
                              onDelete={onDelete}
                            />
                          </div>
                        ),
                      },
                    ]}
                  />
                );
              })}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[680px] border-collapse text-left">
                <thead>
                  <tr className="border-b border-purple-900/40 bg-[#160d38]/90 text-[11px] font-semibold uppercase tracking-wider text-purple-200/70">
                    <th className="py-3.5 pl-5 pr-4">
                      <button
                        type="button"
                        onClick={() => setSortBy("name")}
                        className={clsx(
                          "inline-flex items-center gap-1.5 hover:text-white transition cursor-pointer",
                          sortBy === "name" && "text-purple-300",
                        )}
                      >
                        QR Code
                        <ArrowUpDown className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                      </button>
                    </th>
                    <th className="py-3.5 px-4">Status</th>
                    <th className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => setSortBy("scans")}
                        className={clsx(
                          "inline-flex items-center gap-1.5 hover:text-white transition cursor-pointer",
                          sortBy === "scans" && "text-purple-300",
                        )}
                      >
                        Scans
                        <ArrowUpDown className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                      </button>
                    </th>
                    <th className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => setSortBy("newest")}
                        className={clsx(
                          "inline-flex items-center gap-1.5 hover:text-white transition cursor-pointer",
                          sortBy === "newest" && "text-purple-300",
                        )}
                      >
                        Created
                        <ArrowUpDown className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                      </button>
                    </th>
                    <th className="py-3.5 pl-4 pr-5 text-right">Actions</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-purple-900/30">
                  {visibleItems.map((qr) => {
                    const Icon = getQRTypeIcon(qr.type);
                    const scanNum = Number(qr.scanCount || 0);
                    const scanBarPct = Math.max(
                      4,
                      Math.round((scanNum / maxScansInView) * 100),
                    );
                    const isCopied = copiedId === qr.id;

                    return (
                      <tr
                        key={qr.id}
                        className="group transition-colors duration-150 hover:bg-[#1f1349]/50"
                      >
                        {/* QR Details */}
                        <td className="py-4 pl-5 pr-4 max-w-md">
                          <div className="flex items-start gap-3.5">
                            <button
                              type="button"
                              onClick={() => setPreviewQr(qr)}
                              title="Click to preview QR code"
                              className={clsx(
                                "mt-0.5 flex h-10 w-10 items-center justify-center rounded-xl border shrink-0 transition-transform duration-200 hover:scale-105 cursor-pointer",
                                isLight
                                  ? "bg-slate-100 border-slate-200 text-black"
                                  : getTypeStyle(qr.type),
                              )}
                            >
                              <Icon className={clsx("h-5 w-5", isLight ? "text-black" : "text-white")} />
                            </button>

                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => setPreviewQr(qr)}
                                  className="text-sm font-semibold text-white hover:text-purple-300 transition truncate text-left cursor-pointer"
                                >
                                  {qr.name}
                                </button>
                                <span
                                  className={clsx(
                                    "rounded-md border px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                                    getTypeStyle(qr.type),
                                  )}
                                >
                                  {qr.type.replaceAll("_", " ")}
                                </span>
                              </div>

                              <p className="mt-1 truncate text-xs text-purple-200/60 max-w-sm">
                                {getContentPreview(qr)}
                              </p>

                              <button
                                type="button"
                                onClick={() => handleCopyShortUrl(qr)}
                                title="Click to copy short redirect URL"
                                className={clsx(
                                  "mt-1.5 inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-[11px] font-mono transition cursor-pointer",
                                  isLight
                                    ? "border-slate-200 bg-slate-50 text-slate-700 hover:border-purple-300 hover:bg-slate-100"
                                    : "border-purple-900/40 bg-[#120a2a] text-purple-300/70 hover:border-purple-500/40 hover:bg-[#1e1346] hover:text-purple-200",
                                )}
                              >
                                <span>/r/{qr.token}</span>
                                {isCopied ? (
                                  <Check className="h-3 w-3 text-emerald-400" />
                                ) : (
                                  <Copy className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                                )}
                              </button>
                            </div>
                          </div>
                        </td>

                        {/* Status + Inline Admin Switch */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <span
                              className={clsx(
                                "inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold",
                                qr.isActive
                                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                                  : "border-rose-500/30 bg-rose-500/10 text-rose-400",
                              )}
                            >
                              <span
                                className={clsx(
                                  "h-1.5 w-1.5 rounded-full",
                                  qr.isActive ? "bg-emerald-400" : "bg-rose-400",
                                )}
                              />
                              {qr.isActive ? "Active" : "Inactive"}
                            </span>

                            {isAdmin && (
                              <Switch
                                id={`switch-${qr.id}`}
                                checked={qr.isActive}
                                aria-label={`Toggle ${qr.name} status`}
                                className={clsx(
                                  "transition-colors",
                                  qr.isActive
                                    ? "!bg-emerald-500 data-[state=checked]:!bg-emerald-500"
                                    : "!bg-[#281c50] data-[state=unchecked]:!bg-[#281c50]",
                                )}
                                onCheckedChange={(checked) => {
                                  statusMutation.mutate({
                                    id: qr.id,
                                    isActive: checked,
                                  });
                                }}
                              />
                            )}
                          </div>
                        </td>

                        {/* Scans + Visual Progress */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <div className="w-28 space-y-1.5">
                            <div className="flex items-baseline justify-between gap-2 tabular-nums">
                              <span className="text-sm font-bold text-white">
                                {scanNum.toLocaleString()}
                              </span>
                              {qr.scanLimit ? (
                                <span className="text-[10px] text-purple-300/50">
                                  / {qr.scanLimit.toLocaleString()}
                                </span>
                              ) : (
                                <span className="text-[10px] text-purple-300/50">
                                  scans
                                </span>
                              )}
                            </div>
                            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#110a26]">
                              <div
                                className="h-full rounded-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500 transition-all duration-500"
                                style={{ width: `${scanBarPct}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        {/* Created Date */}
                        <td className="py-4 px-4 whitespace-nowrap">
                          <span className="text-xs font-medium text-purple-200/70">
                            {new Date(qr.createdAt).toLocaleDateString(
                              undefined,
                              {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              },
                            )}
                          </span>
                        </td>

                        {/* Always-Visible Interactive Actions */}
                        <td className="py-4 pl-4 pr-5 whitespace-nowrap text-right">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setPreviewQr(qr)}
                              title="Preview & Download QR"
                              className={clsx(
                                "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100 shadow-xs"
                                  : "border-purple-900/40 bg-[#18103c] text-white hover:border-purple-500/45 hover:bg-purple-600/20",
                              )}
                            >
                              <Eye className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                            </button>

                            <button
                              type="button"
                              onClick={() => handleCopyShortUrl(qr)}
                              title="Copy redirect URL"
                              className={clsx(
                                "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100 shadow-xs"
                                  : "border-purple-900/40 bg-[#18103c] text-white hover:border-purple-500/45 hover:bg-purple-600/20",
                              )}
                            >
                              {isCopied ? (
                                <Check className="h-4 w-4 text-emerald-400" />
                              ) : (
                                <Copy className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() => goToAnalytics(qr.id)}
                              title="View analytics"
                              className={clsx(
                                "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-indigo-300 hover:bg-slate-100 shadow-xs"
                                  : "border-purple-900/40 bg-[#18103c] text-white hover:border-indigo-500/45 hover:bg-indigo-600/20",
                              )}
                            >
                              <BarChart2 className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                            </button>

                            <QRActionsDropdown
                              qr={qr}
                              onPreview={setPreviewQr}
                              onAnalytics={goToAnalytics}
                              onEdit={onEdit}
                              onDelete={onDelete}
                            />
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination Footer */}
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 rounded-2xl border border-purple-500/20 md:rounded-none md:border-0 md:border-t md:border-purple-900/35 bg-[#120a2a]/80 px-5 py-3.5 text-xs text-purple-200/60">
              <div className="flex items-center gap-2.5">
                <span>Rows:</span>
                <div className="inline-flex rounded-lg border border-purple-900/40 bg-[#160d36] p-0.5">
                  {[10, 20, 50].map((size) => (
                    <button
                      key={size}
                      type="button"
                      onClick={() => {
                        setLimit(size);
                        setPage(1);
                      }}
                      className={clsx(
                        "px-2 py-0.5 rounded-md text-xs font-semibold transition cursor-pointer",
                        limit === size
                          ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white"
                          : "text-purple-200/60 hover:text-white",
                      )}
                    >
                      {size}
                    </button>
                  ))}
                </div>
                <span className="text-purple-300/50 tabular-nums">
                  Showing{" "}
                  {paginationInfo.totalItems === 0
                    ? 0
                    : (page - 1) * limit + 1}
                  –{Math.min(page * limit, paginationInfo.totalItems)} of{" "}
                  {paginationInfo.totalItems}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={clsx(
                    "flex h-8 w-8 items-center justify-center rounded-lg border transition disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed",
                    isLight
                      ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100"
                      : "border-purple-900/40 bg-[#160d36] text-white hover:border-purple-500/40",
                  )}
                  aria-label="Previous page"
                >
                  <ChevronLeft className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                </button>

                <span
                  className={clsx(
                    "rounded-lg border px-3 py-1.5 text-xs font-medium tabular-nums",
                    isLight
                      ? "border-slate-200 bg-white text-slate-700"
                      : "border-purple-900/40 bg-[#160d36] text-purple-200",
                  )}
                >
                  Page{" "}
                  <strong className={isLight ? "text-slate-900 font-bold" : "text-purple-300 font-bold"}>{page}</strong>{" "}
                  of {paginationInfo.totalPages}
                </span>

                <button
                  type="button"
                  disabled={page >= paginationInfo.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(paginationInfo.totalPages, p + 1))
                  }
                  className={clsx(
                    "flex h-8 w-8 items-center justify-center rounded-lg border transition disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed",
                    isLight
                      ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100"
                      : "border-purple-900/40 bg-[#160d36] text-white hover:border-purple-500/40",
                  )}
                  aria-label="Next page"
                >
                  <ChevronRight className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                </button>
              </div>
            </div>
          </section>
        ) : (
          /* ================= INTERACTIVE GRID VIEW (Rich Dark-Purple Card Style) ================= */
          <section className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {visibleItems.map((qr) => {
                const Icon = getQRTypeIcon(qr.type);
                const isCopied = copiedId === qr.id;

                return (
                  <div
                    key={qr.id}
                    className="group relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-5 transition-all duration-300 hover:-translate-y-1 hover:border-purple-500/45 hover:bg-[#1e1448]/85 hover:shadow-xl hover:shadow-purple-950/30 flex flex-col justify-between gap-4"
                  >
                    <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-purple-600 via-fuchsia-500 to-indigo-500 opacity-60 group-hover:opacity-100 transition-opacity" />

                    <div className="space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <button
                            type="button"
                            onClick={() => setPreviewQr(qr)}
                            className={clsx(
                              "flex h-11 w-11 items-center justify-center rounded-xl border shrink-0 transition-transform group-hover:scale-105 cursor-pointer",
                              isLight
                                ? "bg-slate-100 border-slate-200 text-black"
                                : getTypeStyle(qr.type),
                            )}
                          >
                            <Icon className={clsx("h-5 w-5", isLight ? "text-black" : "text-white")} />
                          </button>
                          <div className="min-w-0">
                            <h3 className="text-sm font-bold text-white truncate">
                              {qr.name}
                            </h3>
                            <p className="text-[11px] uppercase tracking-wider text-purple-200/60">
                              {qr.type.replaceAll("_", " ")}
                            </p>
                          </div>
                        </div>

                        <QRActionsDropdown
                          qr={qr}
                          onPreview={setPreviewQr}
                          onAnalytics={goToAnalytics}
                          onEdit={onEdit}
                          onDelete={onDelete}
                        />
                      </div>

                      <p className="truncate text-xs text-purple-200/60">
                        {getContentPreview(qr)}
                      </p>

                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyShortUrl(qr)}
                          className={clsx(
                            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] font-mono transition cursor-pointer",
                            isLight
                              ? "border-slate-200 bg-slate-50 text-slate-700 hover:border-purple-300 hover:bg-slate-100"
                              : "border-purple-900/40 bg-[#120a2a] text-purple-200 transition hover:border-purple-500/40 hover:text-white",
                          )}
                        >
                          <span>/r/{qr.token}</span>
                          {isCopied ? (
                            <Check className="h-3 w-3 text-emerald-400" />
                          ) : (
                            <Copy className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                          )}
                        </button>

                        <span
                          className={clsx(
                            "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                            qr.isActive
                              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-400"
                              : "border-rose-500/30 bg-rose-500/10 text-rose-400",
                          )}
                        >
                          <span
                            className={clsx(
                              "h-1.5 w-1.5 rounded-full",
                              qr.isActive ? "bg-emerald-400" : "bg-rose-400",
                            )}
                          />
                          {qr.isActive ? "Active" : "Inactive"}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-purple-900/35 pt-3.5">
                      <div className="tabular-nums">
                        <span className="text-base font-extrabold text-white">
                          {Number(qr.scanCount).toLocaleString()}
                        </span>
                        <span className="ml-1.5 text-xs text-purple-200/60">
                          scans
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setPreviewQr(qr)}
                          className="inline-flex items-center gap-1 rounded-lg bg-linear-to-r from-purple-600 to-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:opacity-95 cursor-pointer"
                        >
                          <QrCode className="h-3.5 w-3.5 text-white" />
                          Preview
                        </button>
                        <button
                          type="button"
                          onClick={() => goToAnalytics(qr.id)}
                          className={clsx(
                            "inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition cursor-pointer",
                            isLight
                              ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100 shadow-xs"
                              : "border-purple-900/40 bg-[#120a2a] text-white transition hover:border-purple-500/40 hover:text-white",
                          )}
                        >
                          <BarChart2 className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                          Stats
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Grid Pagination */}
            {paginationInfo.totalPages > 1 && (
              <div className="flex items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className={clsx(
                    "inline-flex h-9 items-center gap-1 rounded-xl border px-3.5 text-xs font-semibold disabled:opacity-40 cursor-pointer",
                    isLight
                      ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100"
                      : "border-purple-900/40 bg-[#160d36] text-white hover:border-purple-500/40",
                  )}
                >
                  <ChevronLeft className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} /> Prev
                </button>
                <span className="rounded-xl border border-purple-900/40 bg-[#160d36] px-4 py-2 text-xs text-purple-200 tabular-nums">
                  Page{" "}
                  <strong className="text-purple-300 font-bold">{page}</strong> of{" "}
                  {paginationInfo.totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= paginationInfo.totalPages}
                  onClick={() =>
                    setPage((p) => Math.min(paginationInfo.totalPages, p + 1))
                  }
                  className={clsx(
                    "inline-flex h-9 items-center gap-1 rounded-xl border px-3.5 text-xs font-semibold disabled:opacity-40 cursor-pointer",
                    isLight
                      ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100"
                      : "border-purple-900/40 bg-[#160d36] text-white hover:border-purple-500/40",
                  )}
                >
                  Next <ChevronRight className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                </button>
              </div>
            )}
          </section>
        )}

        {/* Live QR Preview Modal */}
        <QRPreviewModal
          qr={previewQr}
          onClose={() => setPreviewQr(null)}
          onAnalytics={(qr) => goToAnalytics(qr.id)}
        />

        {/* Create / Update QR Modal */}
        <QrModalForm
          open={createOpen}
          onOpenChange={(val) => {
            if (!val) {
              setCreateOpen(false);
              setEditValues(null);
            }
          }}
          showFolderOptions={!folderName && user?.role !== "ADMIN"}
          onFolderSearch={setFolderSearch}
          folderOptions={
            folderOptions.data as { label: string; value: number }[]
          }
          folderSearchQuery={folderSearch}
          folderSearchLoading={folderOptions.isLoading}
          mode={editValues ? "edit" : "create"}
          initialData={
            editValues
              ? {
                  folderId: folderName ? folder?.id : editValues.folderId,
                  name: editValues.name,
                  content: editValues.content,
                  isActive: editValues.isActive,
                  type: editValues.type,
                  scanLimit: editValues.scanLimit ?? null,
                }
              : undefined
          }
          onSubmit={
            !folderName && !editValues?.folderId
              ? () =>
                  toast.info(
                    "Open a folder to create or save QR codes.",
                  )
              : mutation.mutate
          }
        />
      </div>
    </div>
  );
}
