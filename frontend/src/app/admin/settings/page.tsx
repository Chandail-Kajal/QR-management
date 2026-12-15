/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable react-hooks/set-state-in-effect */
"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import {
  ShieldAlert,
  KeyRound,
  UserCheck,
  UserX,
  Search,
  Bell,
  CheckCircle2,
  Lock,
  User,
  XCircle,
  Save,
  Clock,
  QrCode,
  CreditCard,
  Download,
  FileSpreadsheet,
  Folder,
  BarChart3,
  Calendar,
  Filter,
  Loader2,
  AlertCircle,
  X,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import { changePassword } from "@/services/auth.service";
import { BreadcrumbItem, useUIStore } from "@/stores/ui.store";
import { Breadcrumbs } from "@/components/bread-crumbs";
import { MobileExpandableCard } from "@/components/mobile-expandable-card";
import { useMounted } from "@/hooks/use-mounted";
import clsx from "clsx";

// ==========================================
// --- TYPES & INTERFACES ---
// ==========================================
export type ExportTimeRange = "1m" | "3m" | "6m" | "12m";
export type UserDurationFilter = "ALL" | "1mos" | "3mos" | "6mos" | "years";

export const DURATION_FILTER_OPTIONS = [
  { id: "ALL" as const, label: "All Users" },
  { id: "1mos" as const, label: "1mos" },
  { id: "3mos" as const, label: "3mos" },
  { id: "6mos" as const, label: "6 mos" },
  { id: "years" as const, label: "years" },
];

export interface SystemNotification {
  id: number;
  userId: number;
  userName: string;
  userEmail: string;
  type: "SUBSCRIPTION_EXPIRING" | "SCAN_LIMIT_REACHED";
  message: string;
  daysRemaining?: number;
  scansLeft?: number;
  subscriptionId?: number;
  createdAt: string;
}

export interface UserFolderInfo {
  id: number;
  name: string;
  qrCount: number;
}

export interface ManagedUser {
  id: number;
  name: string;
  email: string;
  role: "ADMIN" | "USER";
  status: "ACTIVE" | "DEACTIVATED";
  planName: string;
  subscriptionId: number | null;
  qrsCount: number;
  totalScans?: number;
  scanCount1m?: number;
  scanCount3m?: number;
  scanCount6m?: number;
  scanCount12m?: number;
  foldersCount?: number;
  folders?: UserFolderInfo[];
  createdAt?: string;
}

export interface QRScannerRecord {
  id: number;
  name: string;
  userId: number;
  userName: string;
  folderName: string;
  scanCount1m: number;
  scanCount3m: number;
  scanCount6m: number;
  scanCount12m: number;
  createdAt: string;
}

export interface AdminSettingsData {
  notifications: SystemNotification[];
  users: ManagedUser[];
  scanners: QRScannerRecord[];
}

export interface AdminSettingsApiResponse {
  success: boolean;
  data: AdminSettingsData;
}

// Helper to format relative time on tool
function formatTimeOnTool(createdAt?: string): string {
  if (!createdAt) return "Joined recently";
  const created = new Date(createdAt);
  const diffMs = Date.now() - created.getTime();
  const days = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

  if (days <= 0) return "Joined today • 0 days";
  if (days === 1) return "Joined 1 day ago • 1 day";
  if (days < 30) return `Joined ${days} days ago (< 1mos)`;

  const months = Math.floor(days / 30);
  if (months === 1) return `Joined ${days} days ago (1mos)`;
  if (months < 12) return `Joined ${days} days ago (${months}mos)`;

  const years = Math.floor(days / 365);
  return `Joined ${days} days ago (${years} yr${years > 1 ? "s" : ""} / years)`;
}

// FULL USER CARD MODAL COMPONENT (Theme Styled)
function FullUserCardModal({
  user,
  onClose,
  onResetPassword,
  onToggleStatus,
}: {
  user: ManagedUser;
  onClose: () => void;
  onResetPassword: (user: ManagedUser) => void;
  onToggleStatus: (userId: number) => void;
}) {
  const folders = user.folders ?? [];
  const totalScans = user.totalScans ?? 0;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-3 sm:p-4 animate-in fade-in-50 duration-150">
      <div className="bg-[#130b2e] w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl shadow-2xl border border-purple-500/30 overflow-hidden text-slate-100 animate-in zoom-in-95 duration-150">
        {/* Top accent gradient bar */}
        <div className="h-1 w-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500" />

        {/* Modal Banner Header */}
        <div className="border-b border-purple-900/40 bg-purple-950/40 p-4 sm:p-6 text-white relative shrink-0">
          <button
            onClick={onClose}
            className="absolute right-4 top-4 sm:right-5 sm:top-5 text-purple-300/60 hover:text-white p-1 rounded-lg hover:bg-purple-900/40 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 pr-8 sm:pr-0">
            <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl bg-purple-500/20 text-purple-200 border border-purple-500/30 flex items-center justify-center text-xl sm:text-2xl font-black shadow-xl shrink-0">
              {user.name.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate text-white">
                  {user.name}
                </h3>
                <span className="text-[10px] uppercase tracking-wider font-extrabold px-2.5 py-0.5 rounded-full bg-purple-500/20 border border-purple-500/30 text-purple-300">
                  {user.role}
                </span>
                <span
                  className={clsx(
                    "text-[10px] uppercase tracking-wider font-extrabold px-2.5 py-0.5 rounded-full border",
                    user.status === "ACTIVE"
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                      : "bg-rose-500/15 text-rose-300 border-rose-500/30",
                  )}
                >
                  {user.status}
                </span>
              </div>
              <p className="text-purple-200/70 text-xs sm:text-sm mt-0.5 truncate">{user.email}</p>
              <div className="flex items-center gap-1.5 text-xs text-purple-300/70 mt-1.5">
                <Clock className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                <span className="truncate">
                  {formatTimeOnTool(user.createdAt)}
                  {user.createdAt && (
                    <span className="text-purple-300/50 ml-1.5 font-normal">
                      • Created: {new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                    </span>
                  )}
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 space-y-5 sm:space-y-6 overflow-y-auto flex-1">
          {/* Key Metrics 4-Box Grid */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-purple-200/80 mb-2.5">
              Account Overview & Metrics
            </h4>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <div className="bg-[#0e0724] p-3 sm:p-3.5 rounded-xl border border-purple-500/20">
                <div className="flex items-center gap-1.5 text-purple-300 text-xs font-bold uppercase tracking-wider">
                  <Folder className="w-4 h-4 text-purple-400" /> Folders
                </div>
                <div className="text-xl sm:text-2xl font-black text-white mt-1">
                  {user.foldersCount ?? folders.length}
                </div>
                <div className="text-[10px] text-purple-300/50 font-medium mt-0.5">
                  Organized folders
                </div>
              </div>

              <div className="bg-[#0e0724] p-3 sm:p-3.5 rounded-xl border border-purple-500/20">
                <div className="flex items-center gap-1.5 text-indigo-300 text-xs font-bold uppercase tracking-wider">
                  <QrCode className="w-4 h-4 text-indigo-400" /> Scanners
                </div>
                <div className="text-xl sm:text-2xl font-black text-white mt-1">
                  {user.qrsCount}
                </div>
                <div className="text-[10px] text-purple-300/50 font-medium mt-0.5">
                  QR codes created
                </div>
              </div>

              <div className="bg-[#0e0724] p-3 sm:p-3.5 rounded-xl border border-purple-500/20">
                <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                  <BarChart3 className="w-4 h-4 text-emerald-400" /> Total Scans
                </div>
                <div className="text-xl sm:text-2xl font-black text-emerald-300 mt-1">
                  {totalScans.toLocaleString()}
                </div>
                <div className="text-[10px] text-purple-300/50 font-medium mt-0.5">
                  Lifetime scans
                </div>
              </div>

              <div className="bg-[#0e0724] p-3 sm:p-3.5 rounded-xl border border-purple-500/20">
                <div className="flex items-center gap-1.5 text-fuchsia-300 text-xs font-bold uppercase tracking-wider">
                  <CreditCard className="w-4 h-4 text-fuchsia-400" /> Plan
                </div>
                <div className="text-sm sm:text-base font-black text-fuchsia-300 mt-1 truncate">
                  {user.planName}
                </div>
                <div className="text-[10px] text-purple-300/50 font-medium mt-0.5">
                  Current tier
                </div>
              </div>
            </div>
          </div>

          {/* Scan Velocity Time-Window Breakdown */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-purple-200/80 mb-2.5">
              Scan Velocity Across Time Windows
            </h4>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 bg-[#0e0724] p-3 rounded-2xl border border-purple-500/20 text-center">
              <div className="p-2 sm:p-2.5 bg-[#140c30] rounded-xl border border-purple-500/20">
                <div className="text-[10px] font-bold text-purple-300/60 uppercase">
                  Last 1 Mo
                </div>
                <div className="text-sm sm:text-base font-extrabold text-purple-300 mt-0.5">
                  {(user.scanCount1m ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="p-2 sm:p-2.5 bg-[#140c30] rounded-xl border border-purple-500/20">
                <div className="text-[10px] font-bold text-purple-300/60 uppercase">
                  Last 3 Mos
                </div>
                <div className="text-sm sm:text-base font-extrabold text-purple-300 mt-0.5">
                  {(user.scanCount3m ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="p-2 sm:p-2.5 bg-[#140c30] rounded-xl border border-purple-500/20">
                <div className="text-[10px] font-bold text-purple-300/60 uppercase">
                  Last 6 Mos
                </div>
                <div className="text-sm sm:text-base font-extrabold text-purple-300 mt-0.5">
                  {(user.scanCount6m ?? 0).toLocaleString()}
                </div>
              </div>

              <div className="p-2 sm:p-2.5 bg-[#140c30] rounded-xl border border-purple-500/20">
                <div className="text-[10px] font-bold text-purple-300/60 uppercase">
                  Last 12 Mos
                </div>
                <div className="text-sm sm:text-base font-extrabold text-purple-300 mt-0.5">
                  {(user.scanCount12m ?? 0).toLocaleString()}
                </div>
              </div>
            </div>
          </div>

          {/* User Folders Breakdown */}
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-purple-200/80 mb-2.5">
              Folders Created by User ({folders.length})
            </h4>

            {folders.length === 0 ? (
              <div className="p-5 text-center text-purple-300/40 bg-[#0e0724] rounded-xl border border-dashed border-purple-900/40 text-xs">
                No folders have been created by this user yet.
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
                {folders.map((folder) => (
                  <div
                    key={folder.id}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-[#0e0724] border border-purple-500/20 hover:border-purple-500/40 transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="p-1.5 bg-purple-500/15 rounded-lg text-purple-300 border border-purple-500/25 shrink-0">
                        <Folder className="w-3.5 h-3.5 text-purple-400" />
                      </div>
                      <span className="text-xs font-bold text-white truncate">
                        {folder.name}
                      </span>
                    </div>
                    <span className="text-[10px] font-bold text-purple-300 bg-purple-500/15 border border-purple-500/25 px-2 py-0.5 rounded-md shrink-0 ml-2">
                      {folder.qrCount} QRs
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Modal Action Footer */}
        <div className="p-4 bg-purple-950/30 border-t border-purple-900/40 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 shrink-0">
          <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
            <button
              onClick={() => {
                onClose();
                onResetPassword(user);
              }}
              className="flex-1 sm:flex-initial px-4 py-2 bg-[#120a2a] hover:bg-purple-900/40 text-purple-200 hover:text-white font-bold text-xs rounded-xl border border-purple-500/25 transition-all inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
              Reset Password
            </button>

            <button
              onClick={() => onToggleStatus(user.id)}
              className={clsx(
                "flex-1 sm:flex-initial px-4 py-2 font-bold text-xs rounded-xl transition-all inline-flex items-center justify-center gap-1.5 border cursor-pointer",
                user.status === "ACTIVE"
                  ? "bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/30"
                  : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30",
              )}
            >
              {user.status === "ACTIVE" ? (
                <UserX className="w-3.5 h-3.5" />
              ) : (
                <UserCheck className="w-3.5 h-3.5" />
              )}
              {user.status === "ACTIVE" ? "Deactivate User" : "Activate User"}
            </button>
          </div>

          <button
            onClick={onClose}
            className="w-full sm:w-auto px-5 py-2 bg-linear-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white font-bold text-xs rounded-xl transition-colors text-center shadow-lg shadow-purple-950/50 cursor-pointer"
          >
            Close Card
          </button>
        </div>
      </div>
    </div>
  );
}

// Folders Cell Component with dark theme
function UserFoldersCell({ folders }: { folders?: UserFolderInfo[] }) {
  const [showMorePopover, setShowMorePopover] = useState(false);
  const items = folders ?? [];

  if (items.length === 0) {
    return <span className="text-xs text-purple-300/40 italic">No folders</span>;
  }

  const visibleFolders = items.slice(0, 2);
  const remainingCount = items.length - 2;

  return (
    <div className="flex flex-wrap items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
      {visibleFolders.map((folder) => (
        <span
          key={folder.id}
          className="inline-flex items-center gap-1.5 text-[11px] font-semibold bg-[#120a2a] text-purple-200 px-2.5 py-1 rounded-lg border border-purple-500/25 shadow-xs"
        >
          <Folder className="w-3 h-3 text-purple-400 shrink-0" />
          <span className="max-w-28 truncate">{folder.name}</span>
          <span className="text-[10px] font-bold text-purple-300 bg-purple-500/20 px-1 rounded border border-purple-500/30">
            {folder.qrCount}
          </span>
        </span>
      ))}

      {remainingCount > 0 && (
        <div
          className="relative inline-block"
          onMouseEnter={() => setShowMorePopover(true)}
          onMouseLeave={() => setShowMorePopover(false)}
        >
          <button
            type="button"
            className="inline-flex items-center gap-1 text-[11px] font-bold bg-[#120a2a] hover:bg-purple-900/40 text-purple-300 px-2 py-1 rounded-lg border border-purple-500/25 transition-colors cursor-pointer"
          >
            +{remainingCount} more...
          </button>

          {showMorePopover && (
            <div className="absolute left-0 top-full mt-1.5 w-60 bg-[#130b2e] rounded-xl shadow-2xl border border-purple-500/30 p-2.5 z-50 animate-in fade-in-50 zoom-in-95 duration-100 text-left">
              <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300/60 mb-1.5 px-1">
                All Folders ({items.length})
              </div>
              <div className="flex flex-col gap-1 max-h-36 overflow-y-auto">
                {items.map((f) => (
                  <div
                    key={f.id}
                    className="flex items-center justify-between text-xs px-2 py-1 rounded-md bg-[#0e0724] text-purple-200 font-medium border border-purple-500/20"
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Folder className="w-3 h-3 text-purple-400 shrink-0" />
                      <span className="truncate">{f.name}</span>
                    </span>
                    <span className="text-[10px] font-bold text-purple-300 bg-purple-500/20 px-1.5 py-0.2 rounded border border-purple-500/30 shrink-0">
                      {f.qrCount} QRs
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

// ==========================================
// --- REACT QUERY HOOK & FETCHER ---
// ==========================================
const fetchAdminSettingsData = async (): Promise<AdminSettingsData> => {
  const res = await api.get("/settings");
  const result: AdminSettingsApiResponse | AdminSettingsData = res.data;
  if ("data" in result) {
    return result.data;
  }
  return result as AdminSettingsData;
};

export function useAdminSettingsData(
  options?: Omit<UseQueryOptions<AdminSettingsData, Error>, "queryKey" | "queryFn">,
) {
  return useQuery<AdminSettingsData, Error>({
    queryKey: ["admin", "settings"],
    queryFn: fetchAdminSettingsData,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    ...options,
  });
}

// ==========================================
// --- MAIN COMPONENT ---
// ==========================================
export default function AdminSettingsPage() {
  const { setBreadcrumbs, theme } = useUIStore();
  const mounted = useMounted();
  const isLight = mounted && theme === "light";

  useEffect(() => {
    const crumbs: BreadcrumbItem[] = [
      { label: "Settings", href: "/admin/settings" },
    ];
    setBreadcrumbs(crumbs);
  }, [setBreadcrumbs]);

  const { data, isLoading, isError, error, refetch } = useAdminSettingsData();

  const [activeTab, setActiveTab] = useState<"users" | "exports" | "alerts" | "security">("users");

  // Admin Credentials State
  const [adminCurrentPassword, setAdminCurrentPassword] = useState("");
  const [adminNewPassword, setAdminNewPassword] = useState("");
  const [adminConfirmPassword, setAdminConfirmPassword] = useState("");
  const [securityMessage, setSecurityMessage] = useState<{ text: string; isError: boolean } | null>(null);

  // User Management State
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [userSearch, setUserSearch] = useState("");
  const [userDurationFilter, setUserDurationFilter] = useState<UserDurationFilter>("ALL");
  const [hoveredUserId, setHoveredUserId] = useState<number | null>(null);
  const [selectedUserForCard, setSelectedUserForCard] = useState<ManagedUser | null>(null);
  const [selectedUserForPassword, setSelectedUserForPassword] = useState<ManagedUser | null>(null);
  const [newUserPassword, setNewUserPassword] = useState("");
  const [userActionMessage, setUserActionMessage] = useState<string | null>(null);
  const [expandedMobileUserId, setExpandedMobileUserId] = useState<number | null>(null);

  // System Notifications State
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);

  useEffect(() => {
    if (data) {
      setUsers(data.users || []);
      setNotifications(data.notifications || []);
    }
  }, [data]);

  const scanners = data?.scanners ?? [];

  // Export state
  const [exportTimeRange, setExportTimeRange] = useState<ExportTimeRange>("3m");
  const [exportSelectedUserId, setExportSelectedUserId] = useState<string>("ALL");
  const [exportSelectedFolder, setExportSelectedFolder] = useState<string>("ALL");
  const [isExporting, setIsExporting] = useState(false);

  const availableFolders = useMemo(() => {
    return Array.from(new Set(scanners.map((s) => s.folderName)));
  }, [scanners]);

  // Reference timestamp for calculating duration (pure in render)
  const [currentTimestamp] = useState(() => Date.now());

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        !userSearch ||
        user.name.toLowerCase().includes(userSearch.toLowerCase()) ||
        user.email.toLowerCase().includes(userSearch.toLowerCase()) ||
        (user.folders && user.folders.some((f) => f.name.toLowerCase().includes(userSearch.toLowerCase())));

      if (!matchesSearch) return false;

      if (userDurationFilter === "ALL") return true;
      if (!user.createdAt) return false;

      const createdTime = new Date(user.createdAt).getTime();
      if (isNaN(createdTime)) return false;

      const diffMs = currentTimestamp - createdTime;
      const days = Math.max(0, Math.floor(diffMs / (1000 * 60 * 60 * 24)));

      if (userDurationFilter === "1mos") return days <= 30;
      if (userDurationFilter === "3mos") return days > 30 && days <= 90;
      if (userDurationFilter === "6mos") return days > 90 && days <= 180;
      if (userDurationFilter === "years") return days > 180;

      return true;
    });
  }, [users, userSearch, userDurationFilter]);

  const filteredScanners = useMemo(() => {
    return scanners.filter((scanner) => {
      const matchesUser = exportSelectedUserId === "ALL" || scanner.userId === Number(exportSelectedUserId);
      const matchesFolder = exportSelectedFolder === "ALL" || scanner.folderName === exportSelectedFolder;
      return matchesUser && matchesFolder;
    });
  }, [scanners, exportSelectedUserId, exportSelectedFolder]);

  const handleGenerateCSVExport = () => {
    setIsExporting(true);

    setTimeout(() => {
      const headers = ["Scanner ID", "Scanner Name", "User Name", "Folder Name", "Scan Count", "Creation Date"];
      const rows = filteredScanners.map((scanner) => {
        let scans = scanner.scanCount3m;
        if (exportTimeRange === "1m") scans = scanner.scanCount1m;
        if (exportTimeRange === "6m") scans = scanner.scanCount6m;
        if (exportTimeRange === "12m") scans = scanner.scanCount12m;

        return [
          scanner.id,
          `"${scanner.name}"`,
          `"${scanner.userName}"`,
          `"${scanner.folderName}"`,
          scans,
          scanner.createdAt,
        ];
      });

      const csvContent =
        "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `qr_scan_analytics_${exportTimeRange}_${Date.now()}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      setIsExporting(false);
      setUserActionMessage(`Successfully exported ${filteredScanners.length} QR scanner records.`);
    }, 600);
  };

  const handleAdminPasswordUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminCurrentPassword || !adminNewPassword || !adminConfirmPassword) {
      setSecurityMessage({ text: "Please fill in all password fields.", isError: true });
      return;
    }
    if (adminNewPassword !== adminConfirmPassword) {
      setSecurityMessage({ text: "New passwords do not match.", isError: true });
      return;
    }
    try {
      await changePassword({ newPassword: adminNewPassword, currentPassword: adminCurrentPassword });
      setSecurityMessage({ text: "Admin password updated successfully!", isError: false });
      setAdminCurrentPassword("");
      setAdminNewPassword("");
      setAdminConfirmPassword("");
    } catch (error) {
      const message = (error as Error).message;
      setSecurityMessage({ text: message, isError: true });
    }
  };

  const handleToggleUserStatus = (userId: number) => {
    setUsers((prev) =>
      prev.map((u) => {
        if (u.id === userId) {
          const newStatus = u.status === "ACTIVE" ? "DEACTIVATED" : "ACTIVE";
          setUserActionMessage(`User ${u.name} is now ${newStatus.toLowerCase()}.`);
          return { ...u, status: newStatus };
        }
        return u;
      }),
    );
  };

  const handleUserPasswordReset = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUserForPassword || !newUserPassword) return;
    setUserActionMessage(`Password successfully updated for ${selectedUserForPassword.name}.`);
    setSelectedUserForPassword(null);
    setNewUserPassword("");
  };

  if (isLoading) {
    return (
      <div
        className={clsx(
          "-m-3.5 sm:-m-5 lg:-m-6 min-h-[calc(100%+1.75rem)] sm:min-h-[calc(100%+2.5rem)] lg:min-h-[calc(100%+3rem)] p-3.5 sm:p-5 lg:p-6 flex items-center justify-center transition-colors duration-200",
          isLight
            ? "bg-[#f5f6fc] text-slate-900"
            : "bg-linear-to-b from-[#110a28] via-[#0d0822] to-[#090518] text-slate-100",
        )}
      >
        <div
          className={clsx(
            "flex flex-col items-center gap-3 rounded-2xl border p-8 shadow-xl backdrop-blur-md",
            isLight
              ? "border-slate-200 bg-white"
              : "border-purple-500/20 bg-[#17103a]/75",
          )}
        >
          <Loader2 className="w-8 h-8 text-purple-500 animate-spin" />
          <p
            className={clsx(
              "text-sm font-medium",
              isLight ? "text-slate-500" : "text-purple-200/70",
            )}
          >
            Loading settings dashboard...
          </p>
        </div>
      </div>
    );
  }

  if (isError) {
    return (
      <div
        className={clsx(
          "-m-3.5 sm:-m-5 lg:-m-6 min-h-[calc(100%+1.75rem)] sm:min-h-[calc(100%+2.5rem)] lg:min-h-[calc(100%+3rem)] p-3.5 sm:p-5 lg:p-6 flex items-center justify-center transition-colors duration-200",
          isLight
            ? "bg-[#f5f6fc] text-slate-900"
            : "bg-linear-to-b from-[#110a28] via-[#0d0822] to-[#090518] text-slate-100",
        )}
      >
        <div
          className={clsx(
            "flex flex-col items-center gap-4 rounded-2xl border p-8 max-w-md text-center shadow-xl backdrop-blur-md",
            isLight
              ? "border-rose-200 bg-white"
              : "border-rose-500/30 bg-[#17103a]/80",
          )}
        >
          <div className="p-3 bg-rose-500/20 text-rose-500 rounded-2xl border border-rose-500/30">
            <AlertCircle className="w-7 h-7" />
          </div>
          <div>
            <h3
              className={clsx(
                "font-bold text-lg",
                isLight ? "text-slate-900" : "text-white",
              )}
            >
              Failed to load data
            </h3>
            <p
              className={clsx(
                "text-xs mt-1",
                isLight ? "text-slate-500" : "text-purple-200/60",
              )}
            >
              {error?.message || "An unexpected error occurred."}
            </p>
          </div>
          <button
            onClick={() => refetch()}
            className="px-5 py-2.5 bg-linear-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-600/25 cursor-pointer"
          >
            Retry Fetching
          </button>
        </div>
      </div>
    );
  }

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

        {/* Banner Header */}
        <section className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-4 sm:p-6">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 -bottom-24 h-56 w-56 rounded-full bg-indigo-600/20 blur-3xl" />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
                <ShieldAlert className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Admin Control Center</span>
              </span>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Settings &{" "}
                <span className="bg-linear-to-r from-purple-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                  Folder Analytics
                </span>
              </h1>
              <p className="text-sm text-purple-200/70 max-w-2xl">
                Inspect user accounts, folders, scanner creation, time on tool, security credentials, and export reports.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-[#120a2a] px-4 py-2 rounded-xl border border-purple-500/30 text-xs text-purple-200">
              <Bell className="w-4 h-4 text-amber-400" />
              <span>
                Pending Alerts: <strong className="text-white">{notifications.length}</strong>
              </span>
            </div>
          </div>
        </section>

        {userActionMessage && (
          <div className="p-4 bg-[#17103a] border border-purple-500/40 text-purple-200 text-xs sm:text-sm rounded-xl flex items-center justify-between gap-2 shadow-lg">
            <div className="flex items-center gap-2 font-medium">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{userActionMessage}</span>
            </div>
            <button
              onClick={() => setUserActionMessage(null)}
              className="text-purple-300 hover:text-white shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* NAVIGATION TABS */}
        <div className="flex overflow-x-auto no-scrollbar bg-[#120a2a] p-1.5 rounded-2xl border border-purple-500/25 w-full md:w-fit gap-1">
          <button
            onClick={() => setActiveTab("users")}
            className={clsx(
              "flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer",
              activeTab === "users"
                ? "bg-purple-600 text-white shadow-lg shadow-purple-950/50"
                : "text-purple-300/70 hover:bg-purple-900/30 hover:text-white",
            )}
          >
            <User className="w-4 h-4" />
            User Accounts & Folders
          </button>

          <button
            onClick={() => setActiveTab("exports")}
            className={clsx(
              "flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer",
              activeTab === "exports"
                ? "bg-purple-600 text-white shadow-lg shadow-purple-950/50"
                : "text-purple-300/70 hover:bg-purple-900/30 hover:text-white",
            )}
          >
            <FileSpreadsheet className="w-4 h-4" />
            Scan History Exports
          </button>

          <button
            onClick={() => setActiveTab("alerts")}
            className={clsx(
              "flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 relative cursor-pointer",
              activeTab === "alerts"
                ? "bg-purple-600 text-white shadow-lg shadow-purple-950/50"
                : "text-purple-300/70 hover:bg-purple-900/30 hover:text-white",
            )}
          >
            <Bell className="w-4 h-4" />
            Expiry Alerts
            {notifications.length > 0 && (
              <span className="ml-1 bg-amber-400 text-purple-950 font-extrabold text-[10px] px-1.5 py-0.2 rounded-full">
                {notifications.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveTab("security")}
            className={clsx(
              "flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer",
              activeTab === "security"
                ? "bg-purple-600 text-white shadow-lg shadow-purple-950/50"
                : "text-purple-300/70 hover:bg-purple-900/30 hover:text-white",
            )}
          >
            <Lock className="w-4 h-4" />
            Admin Credentials
          </button>
        </div>

        {/* TAB 1: USER ACCOUNTS & FOLDERS */}
        {activeTab === "users" && (
          <div className="space-y-4">
            {/* FILTER & TIME WINDOW CONTROL PANEL */}
            <div className="bg-[#17103a]/75 backdrop-blur-md p-4 sm:p-5 rounded-2xl border border-purple-500/20 shadow-xs space-y-3 sm:space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4">
                <div className="relative flex-1 max-w-full sm:max-w-md">
                  <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400/60" />
                  <input
                    type="text"
                    placeholder="Search users or folders..."
                    value={userSearch}
                    onChange={(e) => setUserSearch(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 sm:py-2.5 rounded-xl border border-purple-500/25 text-xs font-medium focus:outline-none focus:ring-1 focus:ring-purple-400 focus:border-purple-400 transition-all bg-[#120a2a] text-white placeholder:text-purple-300/40"
                  />
                </div>

                {/* Duration Filter Headings */}
                <div className="flex items-center gap-2 shrink-0">
                  <span className="text-xs font-bold text-purple-200/70 flex items-center gap-1.5 shrink-0">
                    <Clock className="w-3.5 h-3.5 text-purple-400" />
                    Joined:
                  </span>
                  <div className="flex bg-[#120a2a] p-1 rounded-xl text-xs font-bold gap-1 overflow-x-auto border border-purple-500/25">
                    {DURATION_FILTER_OPTIONS.map((range) => {
                      const isActive = userDurationFilter === range.id;
                      return (
                        <button
                          key={range.id}
                          type="button"
                          onClick={() => setUserDurationFilter(range.id)}
                          className={clsx(
                            "px-3.5 sm:px-4 py-1.5 rounded-lg text-center transition-all shrink-0 text-xs font-bold cursor-pointer",
                            isActive
                              ? "bg-purple-600 text-white shadow"
                              : "text-purple-300/70 hover:text-white hover:bg-purple-900/40",
                          )}
                        >
                          {range.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row sm:items-center justify-between text-xs text-purple-300/60 pt-2 border-t border-purple-900/35 gap-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span>
                    Showing <strong className="text-white">{filteredUsers.length}</strong> of <strong className="text-white">{users.length}</strong> user accounts
                  </span>
                  {userDurationFilter !== "ALL" && (
                    <span className="bg-purple-500/20 text-purple-300 text-[10px] font-bold px-2 py-0.5 rounded-full border border-purple-500/30">
                      Active: {DURATION_FILTER_OPTIONS.find((o) => o.id === userDurationFilter)?.label} ({filteredUsers.length})
                    </span>
                  )}
                  {(userDurationFilter !== "ALL" || userSearch) && (
                    <button
                      type="button"
                      onClick={() => {
                        setUserDurationFilter("ALL");
                        setUserSearch("");
                      }}
                      className="text-[11px] font-bold text-rose-400 hover:text-rose-300 hover:underline cursor-pointer ml-1"
                    >
                      Reset Filter
                    </button>
                  )}
                </div>
                <span className="text-purple-400 font-medium text-[11px] sm:text-xs">
                  Hover row for quick metrics • Click row to inspect full user card
                </span>
              </div>
            </div>

            {/* MOBILE EXPANDABLE CARDS (< md) */}
            <div className="space-y-3 md:hidden">
              {filteredUsers.length === 0 ? (
                <div className="rounded-2xl border border-purple-500/20 bg-[#17103a]/75 py-10 text-center text-xs text-purple-300/50">
                  No user accounts match the selected duration or search criteria.
                </div>
              ) : (
                filteredUsers.map((user) => (
                  <MobileExpandableCard
                    key={user.id}
                    expanded={expandedMobileUserId === user.id}
                    onToggle={() =>
                      setExpandedMobileUserId((prev) =>
                        prev === user.id ? null : user.id,
                      )
                    }
                    isLight={isLight}
                    header={
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-200 flex items-center justify-center text-xs font-bold shrink-0">
                            {user.name.slice(0, 2).toUpperCase()}
                          </div>
                          <div className="min-w-0">
                            <div className={clsx("font-bold text-sm truncate", isLight ? "text-slate-900" : "text-white")}>
                              {user.name}
                            </div>
                            <div className={clsx("text-[11px] truncate", isLight ? "text-slate-500" : "text-purple-300/60")}>
                              {user.planName} • {user.totalScans ?? 0} scans
                            </div>
                          </div>
                        </div>
                        <span
                          className={clsx(
                            "text-[10px] font-bold px-2 py-0.5 rounded-full border shrink-0",
                            user.status === "ACTIVE"
                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                              : "bg-rose-500/15 text-rose-300 border-rose-500/30",
                          )}
                        >
                          {user.status}
                        </span>
                      </div>
                    }
                    rows={[
                      { label: "Email", value: <span className="break-all">{user.email}</span> },
                      { label: "Time on Tool", value: <span>{formatTimeOnTool(user.createdAt)}</span> },
                      { label: "Folders", value: <UserFoldersCell folders={user.folders} /> },
                      { label: "Scanners", value: <span>{user.qrsCount} QRs</span> },
                      { label: "Scan Counts", value: <span className="font-bold text-fuchsia-400">{(user.totalScans ?? 0).toLocaleString()}</span> },
                      { label: "Plan & Status", value: <span>{user.planName} ({user.status})</span> },
                      {
                        label: "Actions",
                        value: (
                          <div className="flex flex-wrap gap-1.5">
                            <button
                              type="button"
                              onClick={() => setSelectedUserForPassword(user)}
                              className="px-2.5 py-1.5 bg-[#120a2a] text-purple-200 font-semibold text-xs rounded-lg border border-purple-500/25 inline-flex items-center gap-1 cursor-pointer"
                            >
                              <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                              Reset
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleUserStatus(user.id)}
                              className={clsx(
                                "px-2.5 py-1.5 font-semibold text-xs rounded-lg inline-flex items-center gap-1 border cursor-pointer",
                                user.status === "ACTIVE"
                                  ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                                  : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
                              )}
                            >
                              {user.status === "ACTIVE" ? "Deactivate" : "Activate"}
                            </button>
                          </div>
                        ),
                      },
                    ]}
                  />
                ))
              )}
            </div>

            {/* USERS TABLE (md+) */}
            <div className="hidden md:block overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md shadow-xl shadow-black/40">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[720px] text-xs">
                  <thead>
                    <tr className="border-b border-purple-500/15 bg-purple-950/40 text-[11px] font-semibold uppercase tracking-wider text-purple-200/70 select-none">
                      <th className="py-3.5 sm:py-4 px-4 pl-5 sm:pl-6">User Details</th>
                      <th className="py-3.5 sm:py-4 px-4">Folders</th>
                      <th className="py-3.5 sm:py-4 px-4">Scanners</th>
                      <th className="py-3.5 sm:py-4 px-4">Scan Counts</th>
                      <th className="py-3.5 sm:py-4 px-4">Plan & Status</th>
                      <th className="py-3.5 sm:py-4 px-4 text-right pr-5 sm:pr-6">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-900/30 text-xs">
                    {filteredUsers.map((user) => (
                      <React.Fragment key={user.id}>
                        <tr
                          onMouseEnter={() => setHoveredUserId(user.id)}
                          onMouseLeave={() => setHoveredUserId(null)}
                          onClick={() => setSelectedUserForCard(user)}
                          className={clsx(
                            "transition-colors group cursor-pointer",
                            hoveredUserId === user.id ? "bg-purple-500/15" : "hover:bg-purple-500/10",
                          )}
                        >
                          {/* USER DETAILS CELL */}
                          <td
                            className="py-3.5 sm:py-4 px-4 pl-5 sm:pl-6 cursor-default"
                            onClick={(e) => e.stopPropagation()}
                            onMouseEnter={(e) => {
                              e.stopPropagation();
                              setHoveredUserId(null);
                            }}
                          >
                            <div className="flex items-center gap-2.5 p-1 select-text">
                              <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-200 flex items-center justify-center text-xs font-bold shadow-xs shrink-0">
                                {user.name.slice(0, 2).toUpperCase()}
                              </div>
                              <div className="min-w-0">
                                <div className="font-bold text-white truncate">
                                  {user.name}
                                </div>
                                <div className="text-xs text-purple-300/60 truncate">{user.email}</div>
                              </div>
                            </div>

                            <div className="text-[11px] text-purple-300/60 mt-1.5 flex flex-col gap-0.5 font-medium select-text">
                              <div className="flex items-center gap-1.5 text-purple-300/80">
                                <Clock className="w-3 h-3 text-purple-400 shrink-0" />
                                <span>{formatTimeOnTool(user.createdAt)}</span>
                              </div>
                              {user.createdAt && (
                                <div className="text-[10px] text-purple-300/40 pl-4.5">
                                  Created: {new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                                </div>
                              )}
                            </div>
                          </td>

                          {/* Folders Column */}
                          <td className="py-3.5 sm:py-4 px-4 max-w-xs">
                            <UserFoldersCell folders={user.folders} />
                          </td>

                          {/* Scanners Created */}
                          <td className="py-3.5 sm:py-4 px-4">
                            <div className="font-bold text-white text-xs flex items-center gap-1.5">
                              <QrCode className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                              <span>{user.qrsCount} QRs</span>
                            </div>
                          </td>

                          {/* Scan Counts */}
                          <td className="py-3.5 sm:py-4 px-4">
                            <div className="font-extrabold text-fuchsia-300 font-mono text-sm">
                              {(user.totalScans ?? 0).toLocaleString()}
                            </div>
                            <div className="text-[10px] text-purple-300/50 font-medium mt-0.5">
                              Total Scans
                            </div>
                          </td>

                          {/* Plan & Status */}
                          <td className="py-3.5 sm:py-4 px-4">
                            <div className="font-semibold text-white text-xs">
                              {user.planName}
                            </div>
                            <div className="mt-1">
                              <span
                                className={clsx(
                                  "inline-flex items-center text-[10px] font-bold px-2 py-0.5 rounded-full border",
                                  user.status === "ACTIVE"
                                    ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                                    : "bg-rose-500/15 border-rose-500/30 text-rose-300",
                                )}
                              >
                                {user.status}
                              </span>
                            </div>
                          </td>

                          {/* Action Buttons */}
                          <td
                            className="py-3.5 sm:py-4 px-4 text-right pr-5 sm:pr-6"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center justify-end gap-2 shrink-0 whitespace-nowrap">
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedUserForPassword(user);
                                }}
                                className="px-3 py-1.5 bg-[#120a2a] hover:bg-purple-900/40 text-purple-200 hover:text-white font-semibold text-xs rounded-lg border border-purple-500/25 transition-all inline-flex items-center gap-1 shrink-0 cursor-pointer"
                              >
                                <KeyRound className="w-3.5 h-3.5 text-amber-400" />
                                Reset Password
                              </button>

                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleToggleUserStatus(user.id);
                                }}
                                className={clsx(
                                  "px-3 py-1.5 font-semibold text-xs rounded-lg transition-all inline-flex items-center gap-1 shrink-0 border cursor-pointer",
                                  user.status === "ACTIVE"
                                    ? "bg-rose-500/15 hover:bg-rose-500/25 text-rose-300 border-rose-500/30"
                                    : "bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border-emerald-500/30",
                                )}
                              >
                                {user.status === "ACTIVE" ? (
                                  <UserX className="w-3.5 h-3.5" />
                                ) : (
                                  <UserCheck className="w-3.5 h-3.5" />
                                )}
                                {user.status === "ACTIVE" ? "Deactivate" : "Activate"}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* FULL-WIDTH CARD EXPANSION ON HOVER */}
                        {hoveredUserId === user.id && (
                          <tr
                            key={`dropdown-${user.id}`}
                            onMouseEnter={() => setHoveredUserId(user.id)}
                            onMouseLeave={() => setHoveredUserId(null)}
                            onClick={() => setSelectedUserForCard(user)}
                            className="bg-purple-950/30 border-b border-purple-900/30 transition-all animate-in fade-in-50 duration-150 cursor-pointer"
                          >
                            <td colSpan={6} className="p-3 sm:p-4">
                              <div className="bg-[#120a2a] rounded-2xl p-4 sm:p-5 shadow-2xl border border-purple-500/25 space-y-4 w-full">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-purple-900/40">
                                  <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-200 flex items-center justify-center font-extrabold text-sm shadow-md shrink-0">
                                      {user.name.slice(0, 2).toUpperCase()}
                                    </div>
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-extrabold text-white text-sm">{user.name}</span>
                                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                          {user.role}
                                        </span>
                                        <span
                                          className={clsx(
                                            "text-[10px] font-bold px-2 py-0.5 rounded-full border",
                                            user.status === "ACTIVE"
                                              ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                                              : "bg-rose-500/15 text-rose-300 border-rose-500/30",
                                          )}
                                        >
                                          {user.status}
                                        </span>
                                      </div>
                                      <div className="text-xs text-purple-300/60 mt-0.5">{user.email}</div>
                                    </div>
                                  </div>

                                  <div className="flex flex-col sm:flex-row sm:items-center gap-1.5 sm:gap-2.5 text-xs text-purple-300 bg-[#0e0724] px-3.5 py-1.5 rounded-xl border border-purple-500/25 font-semibold w-fit">
                                    <div className="flex items-center gap-1.5">
                                      <Clock className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                      <span>{formatTimeOnTool(user.createdAt)}</span>
                                    </div>
                                    {user.createdAt && (
                                      <span className="text-purple-300/50 font-normal text-[11px] sm:border-l sm:border-purple-800/60 sm:pl-2.5">
                                        Created: {new Date(user.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                                      </span>
                                    )}
                                  </div>
                                </div>

                                {/* 4-Box Metrics Grid */}
                                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                                  <div className="bg-[#0e0724] p-3 rounded-xl border border-purple-500/20">
                                    <div className="flex items-center gap-1.5 text-purple-300 text-xs font-bold uppercase tracking-wider">
                                      <Folder className="w-3.5 h-3.5 text-purple-400" /> Folders
                                    </div>
                                    <div className="text-xl font-black text-white mt-0.5">
                                      {user.foldersCount ?? (user.folders?.length || 0)}
                                    </div>
                                    <div className="text-[10px] text-purple-300/50 font-medium">Organized folders</div>
                                  </div>

                                  <div className="bg-[#0e0724] p-3 rounded-xl border border-purple-500/20">
                                    <div className="flex items-center gap-1.5 text-indigo-300 text-xs font-bold uppercase tracking-wider">
                                      <QrCode className="w-3.5 h-3.5 text-indigo-400" /> Scanners Created
                                    </div>
                                    <div className="text-xl font-black text-white mt-0.5">
                                      {user.qrsCount}
                                    </div>
                                    <div className="text-[10px] text-purple-300/50 font-medium">QR codes created</div>
                                  </div>

                                  <div className="bg-[#0e0724] p-3 rounded-xl border border-purple-500/20">
                                    <div className="flex items-center gap-1.5 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                                      <BarChart3 className="w-3.5 h-3.5 text-emerald-400" /> Lifetime Scans
                                    </div>
                                    <div className="text-xl font-black text-emerald-300 mt-0.5">
                                      {(user.totalScans ?? 0).toLocaleString()}
                                    </div>
                                    <div className="text-[10px] text-purple-300/50 font-medium">Total scans aggregated</div>
                                  </div>

                                  <div className="bg-[#0e0724] p-3 rounded-xl border border-purple-500/20">
                                    <div className="flex items-center gap-1.5 text-fuchsia-300 text-xs font-bold uppercase tracking-wider">
                                      <CreditCard className="w-3.5 h-3.5 text-fuchsia-400" /> Subscription Plan
                                    </div>
                                    <div className="text-base font-black text-fuchsia-300 mt-0.5 truncate">
                                      {user.planName}
                                    </div>
                                    <div className="text-[10px] text-purple-300/50 font-medium">Current active tier</div>
                                  </div>
                                </div>

                                {/* Full Width Folders Breakdown List */}
                                <div className="pt-1">
                                  <div className="text-[10px] font-bold uppercase tracking-wider text-purple-300/60 mb-2">
                                    User Folders ({user.folders?.length || 0})
                                  </div>
                                  {!user.folders || user.folders.length === 0 ? (
                                    <div className="text-xs text-purple-300/40 italic bg-[#0e0724] p-2.5 rounded-xl border border-dashed border-purple-900/40 text-center">
                                      No folders created by this user yet
                                    </div>
                                  ) : (
                                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                                      {user.folders.map((f) => (
                                        <div
                                          key={f.id}
                                          className="flex items-center justify-between p-2 rounded-xl bg-[#0e0724] text-purple-200 border border-purple-500/20 shadow-xs hover:border-purple-500/40 transition-colors"
                                        >
                                          <div className="flex items-center gap-1.5 min-w-0">
                                            <Folder className="w-3.5 h-3.5 text-purple-400 shrink-0" />
                                            <span className="text-xs font-bold truncate text-white">{f.name}</span>
                                          </div>
                                          <span className="text-[10px] font-extrabold text-purple-300 bg-purple-500/15 px-1.5 py-0.2 rounded border border-purple-500/25 shrink-0 ml-1">
                                            {f.qrCount} QRs
                                          </span>
                                        </div>
                                      ))}
                                    </div>
                                  )}
                                </div>

                                <div className="text-center pt-1 border-t border-purple-900/35 text-[11px] font-bold text-purple-400">
                                  Click anywhere on card or row to open full detailed account view
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    ))}

                    {filteredUsers.length === 0 && (
                      <tr>
                        <td
                          colSpan={6}
                          className="py-12 text-center text-purple-300/40 font-medium text-xs sm:text-sm"
                        >
                          No user accounts match the selected duration or search criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 2: SCAN HISTORY EXPORTS */}
        {activeTab === "exports" && (
          <div className="space-y-5">
            <div className="bg-[#17103a]/75 backdrop-blur-md p-5 rounded-2xl border border-purple-500/20 shadow-xs space-y-4">
              <div>
                <h3 className="text-base font-bold text-white">Export Scan Analytics</h3>
                <p className="text-xs text-purple-200/60 mt-0.5">
                  Generate CSV reports of user QR code scan performance filtered by account and time frame.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                <div>
                  <label className="block text-xs font-bold text-purple-200/80 mb-1.5">Time Duration</label>
                  <select
                    value={exportTimeRange}
                    onChange={(e) => setExportTimeRange(e.target.value as ExportTimeRange)}
                    className="w-full px-3 py-2.5 rounded-xl border border-purple-500/30 text-xs font-semibold text-white bg-[#0e0724] focus:outline-none focus:ring-1 focus:ring-purple-400"
                  >
                    <option value="1m" className="bg-[#130b2e]">Last 1 Month</option>
                    <option value="3m" className="bg-[#130b2e]">Last 3 Months</option>
                    <option value="6m" className="bg-[#130b2e]">Last 6 Months</option>
                    <option value="12m" className="bg-[#130b2e]">Last 12 Months</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-purple-200/80 mb-1.5">User Account</label>
                  <select
                    value={exportSelectedUserId}
                    onChange={(e) => setExportSelectedUserId(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-purple-500/30 text-xs font-semibold text-white bg-[#0e0724] focus:outline-none focus:ring-1 focus:ring-purple-400"
                  >
                    <option value="ALL" className="bg-[#130b2e]">All Users ({users.length})</option>
                    {users.map((u) => (
                      <option key={u.id} value={u.id} className="bg-[#130b2e]">
                        {u.name} ({u.email})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-purple-200/80 mb-1.5">Folder</label>
                  <select
                    value={exportSelectedFolder}
                    onChange={(e) => setExportSelectedFolder(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-purple-500/30 text-xs font-semibold text-white bg-[#0e0724] focus:outline-none focus:ring-1 focus:ring-purple-400"
                  >
                    <option value="ALL" className="bg-[#130b2e]">All Folders</option>
                    {availableFolders.map((folderName) => (
                      <option key={folderName} value={folderName} className="bg-[#130b2e]">
                        {folderName}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-purple-900/35">
                <span className="text-xs text-purple-200/60">
                  Found <strong className="text-white">{filteredScanners.length}</strong> matching QR scanner records
                </span>
                <button
                  onClick={handleGenerateCSVExport}
                  disabled={isExporting || filteredScanners.length === 0}
                  className="px-5 py-2.5 bg-linear-to-r from-purple-600 to-indigo-600 hover:opacity-95 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-950/50 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  {isExporting ? "Exporting CSV..." : "Export to CSV"}
                </button>
              </div>
            </div>

            {/* Scanner preview table */}
            <div className="overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md shadow-xl shadow-black/40">
              <div className="p-4 border-b border-purple-500/15 bg-purple-950/40">
                <h4 className="text-xs font-bold text-purple-200 uppercase tracking-wider">
                  Report Preview ({filteredScanners.length} records)
                </h4>
              </div>
              <div className="overflow-x-auto max-h-96">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-purple-500/15 bg-purple-950/30 text-[11px] font-semibold uppercase tracking-wider text-purple-200/70">
                      <th className="py-2.5 px-4">Scanner Name</th>
                      <th className="py-2.5 px-4">User</th>
                      <th className="py-2.5 px-4">Folder</th>
                      <th className="py-2.5 px-4 text-right">Scans ({exportTimeRange})</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-purple-900/30 text-xs">
                    {filteredScanners.slice(0, 15).map((scanner) => (
                      <tr key={scanner.id} className="hover:bg-purple-500/10">
                        <td className="py-2.5 px-4 font-semibold text-white">{scanner.name}</td>
                        <td className="py-2.5 px-4 text-purple-200/70">{scanner.userName}</td>
                        <td className="py-2.5 px-4">
                          <span className="bg-[#120a2a] text-purple-200 px-2 py-0.5 rounded text-[11px] font-semibold border border-purple-500/25">
                            {scanner.folderName}
                          </span>
                        </td>
                        <td className="py-2.5 px-4 text-right font-extrabold text-fuchsia-300">
                          {exportTimeRange === "1m"
                            ? scanner.scanCount1m
                            : exportTimeRange === "3m"
                              ? scanner.scanCount3m
                              : exportTimeRange === "6m"
                                ? scanner.scanCount6m
                                : scanner.scanCount12m}
                        </td>
                      </tr>
                    ))}
                    {filteredScanners.length === 0 && (
                      <tr>
                        <td colSpan={4} className="py-8 text-center text-purple-300/40">
                          No records match selected criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {/* TAB 3: EXPIRY ALERTS */}
        {activeTab === "alerts" && (
          <div className="space-y-4">
            <div className="bg-[#17103a]/75 backdrop-blur-md p-5 rounded-2xl border border-purple-500/20 shadow-xs">
              <h3 className="text-base font-bold text-white mb-1">Expiration & Limit Warnings</h3>
              <p className="text-xs text-purple-200/60">
                Automated alerts triggered when user plans or QR scanner scan limits are near expiration.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {notifications.length === 0 ? (
                <div className="col-span-full p-8 text-center text-purple-300/40 bg-[#17103a]/50 rounded-2xl border border-purple-900/40 border-dashed">
                  No active expiration or limit alerts right now.
                </div>
              ) : (
                notifications.map((item) => (
                  <div key={item.id} className="bg-[#17103a]/75 backdrop-blur-md p-5 rounded-2xl border border-purple-500/25 shadow-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="bg-amber-500/15 border border-amber-500/30 text-amber-300 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold flex items-center gap-1">
                        <CreditCard className="w-3 h-3 text-amber-400" /> Expiry Warning
                      </span>
                    </div>
                    <div className="font-bold text-white text-sm">{item.userName}</div>
                    <p className="text-xs text-purple-200/80 bg-[#0e0724] p-3 rounded-xl border border-purple-500/20 font-medium">
                      {item.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {/* TAB 4: ADMIN SECURITY CREDENTIALS */}
        {activeTab === "security" && (
          <div className="bg-[#17103a]/75 backdrop-blur-md p-6 rounded-2xl border border-purple-500/20 shadow-xl max-w-2xl space-y-6">
            <div>
              <h3 className="text-lg font-bold text-white">Change Admin Password</h3>
              <p className="text-xs text-purple-200/60 mt-0.5">
                Update your personal administrative login credentials.
              </p>
            </div>

            {securityMessage && (
              <div
                className={clsx(
                  "p-3.5 rounded-xl text-xs font-semibold border",
                  securityMessage.isError
                    ? "bg-rose-500/15 text-rose-300 border-rose-500/30"
                    : "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
                )}
              >
                {securityMessage.text}
              </div>
            )}

            <form onSubmit={handleAdminPasswordUpdate} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-purple-200/80">Current Password</label>
                <input
                  type="password"
                  required
                  value={adminCurrentPassword}
                  onChange={(e) => setAdminCurrentPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-purple-500/30 text-sm text-white bg-[#0e0724] focus:outline-none focus:ring-1 focus:ring-purple-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-purple-200/80">New Password</label>
                <input
                  type="password"
                  required
                  value={adminNewPassword}
                  onChange={(e) => setAdminNewPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-purple-500/30 text-sm text-white bg-[#0e0724] focus:outline-none focus:ring-1 focus:ring-purple-400"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-purple-200/80">Confirm New Password</label>
                <input
                  type="password"
                  required
                  value={adminConfirmPassword}
                  onChange={(e) => setAdminConfirmPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-purple-500/30 text-sm text-white bg-[#0e0724] focus:outline-none focus:ring-1 focus:ring-purple-400"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-linear-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-950/50 transition-all flex items-center gap-2 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  Save Password
                </button>
              </div>
            </form>
          </div>
        )}

        {/* RESET USER PASSWORD DIALOG */}
        {selectedUserForPassword && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 animate-in fade-in-50 duration-150">
            <div className="bg-[#130b2e] w-full max-w-md rounded-2xl shadow-2xl border border-purple-500/30 overflow-hidden text-slate-100">
              <div className="h-1 w-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500" />
              <div className="p-6 space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-purple-900/40">
                  <div className="flex items-center gap-2.5 text-white font-bold text-base">
                    <div className="p-2 bg-purple-500/15 border border-purple-500/30 rounded-xl text-purple-300">
                      <KeyRound className="w-4 h-4 text-fuchsia-400" />
                    </div>
                    Reset User Password
                  </div>
                  <button
                    onClick={() => setSelectedUserForPassword(null)}
                    className="text-purple-300/60 hover:text-white cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <p className="text-xs text-purple-200/70">
                  Set a new password for account{" "}
                  <strong className="text-white">
                    {selectedUserForPassword.name}
                  </strong>{" "}
                  ({selectedUserForPassword.email}).
                </p>

                <form onSubmit={handleUserPasswordReset} className="space-y-4 pt-1">
                  <div className="space-y-1.5">
                    <label className="block text-xs font-bold uppercase tracking-wider text-purple-200/80">
                      New Account Password
                    </label>
                    <input
                      type="password"
                      required
                      placeholder="Enter new password..."
                      value={newUserPassword}
                      onChange={(e) => setNewUserPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-purple-500/30 text-sm text-white bg-[#0e0724] placeholder:text-purple-300/40 focus:outline-none focus:ring-1 focus:ring-purple-400"
                    />
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t border-purple-900/40">
                    <button
                      type="button"
                      onClick={() => setSelectedUserForPassword(null)}
                      className="px-4 py-2 rounded-xl text-xs font-semibold border border-purple-500/25 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50 hover:text-white transition-colors cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 bg-linear-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white text-xs font-bold rounded-xl shadow-lg shadow-purple-950/50 transition-all cursor-pointer"
                    >
                      Update Password
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        )}

        {/* FULL USER DETAILS CARD MODAL */}
        {selectedUserForCard && (
          <FullUserCardModal
            user={selectedUserForCard}
            onClose={() => setSelectedUserForCard(null)}
            onResetPassword={(u) => {
              setSelectedUserForCard(null);
              setSelectedUserForPassword(u);
            }}
            onToggleStatus={(userId) => {
              handleToggleUserStatus(userId);
              setSelectedUserForCard((prev) =>
                prev && prev.id === userId
                  ? {
                      ...prev,
                      status:
                        prev.status === "ACTIVE" ? "DEACTIVATED" : "ACTIVE",
                    }
                  : prev,
              );
            }}
          />
        )}
      </div>
    </div>
  );
}
