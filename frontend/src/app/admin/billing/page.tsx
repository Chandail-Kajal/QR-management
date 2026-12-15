/* eslint-disable react-hooks/exhaustive-deps */
/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import React, { useState, useMemo, useEffect } from "react";
import { useQuery, UseQueryOptions } from "@tanstack/react-query";
import {
  Search,
  Filter,
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  Clock,
  QrCode,
  Users,
  CreditCard,
  DollarSign,
  Loader2,
  AlertCircle,
  Sparkles,
  CheckCircle2,
  X,
  Zap,
} from "lucide-react";
import { api } from "@/lib/api";
import { BreadcrumbItem, useUIStore } from "@/stores/ui.store";
import { Breadcrumbs } from "@/components/bread-crumbs";
import { MobileExpandableCard } from "@/components/mobile-expandable-card";
import { useMounted } from "@/hooks/use-mounted";
import clsx from "clsx";

// ==========================================
// --- TYPES & INTERFACES ---
// ==========================================
export type Role = "ADMIN" | "USER";
export type PlanType = "Free Trial" | "Monthly Pro" | "3-Month Pro" | "Yearly Enterprise" | string;
export type Status = "ACTIVE" | "EXPIRING_SOON" | "EXPIRED";
export type DurationUnit = "auto" | "days" | "months" | "years";

export interface QrBreakdown {
  url: number;
  vcard: number;
  social: number;
  file: number;
}

export interface UserBillingData {
  id: number;
  name: string;
  email: string;
  role: Role;
  plan: PlanType;
  planId?: number | null;
  subscriptionId?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  status: Status;
  totalQRs: number;
  maxQRs: number;
  totalScans: number;
  firstQrDate: string; // ISO String
  monthlyRevenue: number;
  qrBreakdown: QrBreakdown;
}

export interface PlanOption {
  id: number;
  name: string;
  price: string | number;
  currency?: string;
  isFree?: boolean;
  intervalType?: string;
  intervalValue?: number;
  maxQRCodes?: number | null;
  maxTotalScans?: number | null;
  maxFolders?: number | null;
  allowCustomDesign?: boolean;
}

export interface BillingDataResult {
  users: UserBillingData[];
  plans: PlanOption[];
}

export interface BillingApiResponse {
  success?: boolean;
  users: UserBillingData[];
  plans?: PlanOption[];
}

// ==========================================
// --- REACT QUERY HOOK & FETCHER ---
// ==========================================
const fetchBillingData = async (): Promise<BillingDataResult> => {
  const res = await api.get("/billing");
  const data: BillingApiResponse | UserBillingData[] = res.data;
  if (Array.isArray(data)) {
    return { users: data, plans: [] };
  }
  return {
    users: data.users || [],
    plans: data.plans || [],
  };
};

export function useUserBillingData(
  options?: Omit<UseQueryOptions<BillingDataResult, Error>, "queryKey" | "queryFn">,
) {
  return useQuery<BillingDataResult, Error>({
    queryKey: ["admin", "billing-data"],
    queryFn: fetchBillingData,
    staleTime: 1000 * 60 * 5,
    refetchOnWindowFocus: false,
    ...options,
  });
}

// ==========================================
// --- HELPER DURATION CALCULATOR ---
// ==========================================
function calculateDuration(
  startDateStr: string,
  unit: DurationUnit,
  nowDate: Date = new Date("2026-07-20T13:00:00Z"),
): string {
  const start = new Date(startDateStr);
  const diffMs = nowDate.getTime() - start.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays < 0) return "Just created";
  if (unit === "days") return `${diffDays} days`;

  if (unit === "months") {
    const months = (diffDays / 30.4375).toFixed(1);
    return `${months} mos`;
  }

  if (unit === "years") {
    const years = (diffDays / 365.25).toFixed(1);
    return `${years} yrs`;
  }

  // AUTO MODE
  if (diffDays < 60) {
    return `${diffDays} days`;
  } else if (diffDays < 730) {
    const months = (diffDays / 30.4375).toFixed(1);
    return `${months} mos`;
  } else {
    const years = (diffDays / 365.25).toFixed(1);
    return `${years} yrs`;
  }
}

// ==========================================
// --- ASSIGN PLAN MODAL COMPONENT ---
// ==========================================
interface AssignPlanModalProps {
  user: UserBillingData;
  plans: PlanOption[];
  onClose: () => void;
  onSuccess: (msg: string) => void;
}

function AssignPlanModal({ user, plans, onClose, onSuccess }: AssignPlanModalProps) {
  const [selectedPlanId, setSelectedPlanId] = useState<number | null>(
    user.planId ?? (plans.length > 0 ? plans[0].id : null),
  );
  const [subStatus, setSubStatus] = useState<"ACTIVE" | "TRIALING">("ACTIVE");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedPlanId) {
      setErrorMsg("Please select a subscription plan.");
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const res = await api.post("/billing/assign-plan", {
        userId: user.id,
        planId: selectedPlanId,
        status: subStatus,
      });

      if (res.data?.success) {
        onSuccess(res.data.message || `Successfully connected ${user.name} to the plan.`);
        onClose();
      } else {
        setErrorMsg(res.data?.message || "Failed to connect plan.");
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || "An error occurred while connecting plan.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-[#130b2e] w-full max-w-lg rounded-2xl shadow-2xl border border-purple-500/30 overflow-hidden text-slate-100 animate-in fade-in zoom-in-95 duration-200">
        {/* Top accent gradient bar */}
        <div className="h-1 w-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500" />

        {/* MODAL HEADER */}
        <div className="border-b border-purple-900/40 bg-purple-950/40 px-6 py-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-purple-500/15 border border-purple-500/30 rounded-xl text-purple-300">
              <Zap className="w-5 h-5 text-fuchsia-400" />
            </div>
            <div>
              <h3 className="font-bold text-lg text-white">Connect User to Plan</h3>
              <p className="text-xs text-purple-200/60">Assign or update subscription for {user.name}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-purple-300/60 hover:text-white hover:bg-purple-900/40 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* MODAL BODY */}
        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-5 overflow-y-auto max-h-[75dvh]">
          {/* User Preview Card */}
          <div className="bg-[#0e0724] border border-purple-500/25 p-3.5 sm:p-4 rounded-xl flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="font-bold text-sm text-white">{user.name}</p>
              <p className="text-xs text-purple-300/60">{user.email}</p>
            </div>
            <div className="text-right">
              <span className="text-[10px] uppercase font-bold text-purple-300 bg-purple-500/15 border border-purple-500/25 px-2 py-0.5 rounded-full">
                Current Plan
              </span>
              <p className="text-xs font-bold text-white mt-1">{user.plan}</p>
            </div>
          </div>

          {errorMsg && (
            <div className="p-3 bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs rounded-xl flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Plan Selection List */}
          <div>
            <label className="block text-xs font-bold text-purple-200/80 uppercase tracking-wider mb-2.5">
              Select Subscription Plan
            </label>
            {plans.length === 0 ? (
              <div className="p-4 bg-[#0e0724] border border-purple-900/40 rounded-xl text-center text-xs text-purple-300/60">
                No active plans found in the system.
              </div>
            ) : (
              <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                {plans.map((p) => {
                  const isSelected = selectedPlanId === p.id;
                  const priceDisplay = p.isFree || Number(p.price) === 0 ? "Free" : `$${p.price}`;
                  const intervalText = p.intervalType ? ` / ${p.intervalValue ?? 1} ${p.intervalType.toLowerCase()}` : "";

                  return (
                    <div
                      key={p.id}
                      onClick={() => setSelectedPlanId(p.id)}
                      className={clsx(
                        "p-3.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between",
                        isSelected
                          ? "border-purple-500/60 bg-purple-500/20 shadow-md shadow-purple-950/40"
                          : "border-purple-900/40 bg-[#0e0724]/70 hover:border-purple-500/30 hover:bg-[#150a33]",
                      )}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={clsx(
                            "w-5 h-5 rounded-full border flex items-center justify-center transition-all",
                            isSelected
                              ? "border-purple-400 bg-purple-600 text-white"
                              : "border-purple-500/30 bg-[#0c071d]",
                          )}
                        >
                          {isSelected && <div className="w-2 h-2 rounded-full bg-white" />}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-white">{p.name}</span>
                            {p.isFree && (
                              <span className="text-[10px] bg-emerald-500/20 border border-emerald-500/30 text-emerald-300 font-bold px-1.5 py-0.2 rounded">
                                FREE
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-purple-300/60">
                            Max {p.maxQRCodes ?? "Unlimited"} QRs • {p.maxFolders ?? "Custom"} Folders
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="font-extrabold text-sm text-fuchsia-300">{priceDisplay}</span>
                        <span className="text-[11px] text-purple-300/50 block">{intervalText}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Status Selection */}
          <div>
            <label className="block text-xs font-bold text-purple-200/80 uppercase tracking-wider mb-2">
              Subscription Status
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setSubStatus("ACTIVE")}
                className={clsx(
                  "py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer",
                  subStatus === "ACTIVE"
                    ? "bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-950/50"
                    : "bg-[#0e0724] text-purple-300/80 border-purple-900/40 hover:bg-purple-900/30 hover:text-white",
                )}
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                Active Subscription
              </button>
              <button
                type="button"
                onClick={() => setSubStatus("TRIALING")}
                className={clsx(
                  "py-2 px-3 rounded-xl text-xs font-bold border transition-all flex items-center justify-center gap-2 cursor-pointer",
                  subStatus === "TRIALING"
                    ? "bg-purple-600 text-white border-purple-500 shadow-md shadow-purple-950/50"
                    : "bg-[#0e0724] text-purple-300/80 border-purple-900/40 hover:bg-purple-900/30 hover:text-white",
                )}
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                Trial Mode
              </button>
            </div>
          </div>

          {/* ACTION BUTTONS */}
          <div className="flex items-center justify-end gap-3 pt-4 border-t border-purple-900/40">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-xs font-semibold rounded-xl border border-purple-500/25 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50 hover:text-white transition-all cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedPlanId}
              className="px-5 py-2.5 bg-linear-to-r from-purple-600 to-indigo-600 hover:opacity-95 disabled:opacity-50 text-white font-bold text-xs rounded-xl shadow-lg shadow-purple-950/50 flex items-center gap-2 transition-all cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Connecting...
                </>
              ) : (
                <>
                  <Zap className="w-4 h-4" />
                  Connect Plan Now
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

// ==========================================
// --- MAIN COMPONENT ---
// ==========================================
export default function AdminBillingPage() {
  const { setBreadcrumbs, theme } = useUIStore();
  const mounted = useMounted();
  const isLight = mounted && theme === "light";

  useEffect(() => {
    const crumbs: BreadcrumbItem[] = [
      { label: "Billing", href: "/admin/billing" },
    ];
    setBreadcrumbs(crumbs);
  }, [setBreadcrumbs]);

  const { data = { users: [], plans: [] }, isLoading, isError, error, refetch } = useUserBillingData();

  const users = data.users || [];
  const plans = data.plans || [];

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<string>("ALL");
  const [durationUnit, setDurationUnit] = useState<DurationUnit>("auto");
  const [sortField, setSortField] = useState<keyof UserBillingData | "duration">("firstQrDate");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");
  const [expandedUserId, setExpandedUserId] = useState<number | null>(null);

  const [selectedUserForPlan, setSelectedUserForPlan] = useState<UserBillingData | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const planCounts = useMemo(() => {
    const counts: Record<string, number> = { ALL: users.length };

    plans.forEach((p) => {
      counts[p.name] = users.filter(
        (u) =>
          u.plan.toLowerCase() === p.name.toLowerCase() ||
          (u.planId !== null && u.planId !== undefined && u.planId === p.id),
      ).length;
    });

    const freeTrialCount = users.filter(
      (u) => u.plan.toLowerCase() === "free trial" || !u.planId,
    ).length;
    counts["Free Trial"] = freeTrialCount;

    return counts;
  }, [users, plans]);

  function uPlanMatchesAnyPaid(u: UserBillingData) {
    return plans.some(
      (p) =>
        u.plan.toLowerCase() === p.name.toLowerCase() ||
        (u.planId !== null && u.planId !== undefined && u.planId === p.id),
    );
  }

  const isUserMatchingPlan = (user: UserBillingData, planFilter: string) => {
    if (planFilter === "ALL") return true;
    if (planFilter.toLowerCase() === "free trial") {
      return user.plan.toLowerCase() === "free trial" || !uPlanMatchesAnyPaid(user);
    }
    return (
      user.plan.toLowerCase() === planFilter.toLowerCase() ||
      (user.planId !== null && user.planId !== undefined && String(user.planId) === planFilter)
    );
  };

  const stats = useMemo(() => {
    const totalUsers = users.length;
    const activePaid = users.filter((u) => u.plan !== "Free Trial" && u.status === "ACTIVE").length;
    const totalQRs = users.reduce((acc, u) => acc + u.totalQRs, 0);
    const totalRevenue = users.reduce((acc, u) => acc + u.monthlyRevenue, 0);
    return { totalUsers, activePaid, totalQRs, totalRevenue };
  }, [users]);

  const filteredUsers = useMemo(() => {
    return users
      .filter((user) => {
        const matchesSearch =
          !searchQuery.trim() ||
          user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          user.email.toLowerCase().includes(searchQuery.toLowerCase());
        const matchesPlan = isUserMatchingPlan(user, selectedPlan);
        return matchesSearch && matchesPlan;
      })
      .sort((a, b) => {
        let aVal: any = a[sortField as keyof UserBillingData];
        let bVal: any = b[sortField as keyof UserBillingData];

        if (sortField === "duration" || sortField === "firstQrDate") {
          aVal = new Date(a.firstQrDate).getTime();
          bVal = new Date(b.firstQrDate).getTime();
        }

        if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
        if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
        return 0;
      });
  }, [users, searchQuery, selectedPlan, sortField, sortOrder]);

  const toggleSort = (field: keyof UserBillingData | "duration") => {
    if (sortField === field) {
      setSortOrder(sortOrder === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortOrder("desc");
    }
  };

  const toggleExpand = (id: number) => {
    setExpandedUserId(expandedUserId === id ? null : id);
  };

  const handlePlanAssigned = (msg: string) => {
    setToastMessage(msg);
    refetch();
    setTimeout(() => {
      setToastMessage(null);
    }, 4000);
  };

  // --- RENDER LOADING STATE ---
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
            Fetching billing analytics...
          </p>
        </div>
      </div>
    );
  }

  // --- RENDER ERROR STATE ---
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
              Failed to load billing data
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
      {/* SUCCESS TOAST NOTIFICATION */}
      {toastMessage && (
        <div
          className={clsx(
            "fixed top-5 right-5 z-50 px-5 py-3 rounded-2xl shadow-2xl border flex items-center gap-3 animate-in slide-in-from-top-4 duration-300",
            isLight
              ? "bg-white text-slate-900 border-slate-200 shadow-slate-200/50"
              : "bg-[#17103a] text-white border-purple-500/40",
          )}
        >
          <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" />
          <span className="text-xs font-medium">{toastMessage}</span>
          <button
            onClick={() => setToastMessage(null)}
            className={clsx(
              "ml-2 cursor-pointer transition",
              isLight
                ? "text-slate-400 hover:text-slate-600"
                : "text-purple-300 hover:text-white",
            )}
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* CONNECT PLAN MODAL */}
      {selectedUserForPlan && (
        <AssignPlanModal
          user={selectedUserForPlan}
          plans={plans}
          onClose={() => setSelectedUserForPlan(null)}
          onSuccess={handlePlanAssigned}
        />
      )}

      <div className="w-full space-y-6 pb-16">
        <Breadcrumbs variant={isLight ? "light" : "dark"} />

        {/* HEADER SECTION */}
        <section className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-4 sm:p-6">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 -bottom-24 h-56 w-56 rounded-full bg-indigo-600/20 blur-3xl" />

          <div className="relative flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
                <CreditCard className="w-3.5 h-3.5 text-fuchsia-400" />
                <span>Admin Analytics & Subscriptions</span>
              </span>
              <h1 className="text-2xl md:text-3xl font-extrabold tracking-tight text-white">
                Billing &{" "}
                <span className="bg-linear-to-r from-purple-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                  Lifecycle Tracker
                </span>
              </h1>
              <p className="text-sm text-purple-200/70 max-w-2xl">
                Monitor user lifecycles, QR age duration, usage caps, and connect users directly to active subscription plans.
              </p>
            </div>

            <div className="flex items-center gap-2 bg-[#120a2a] px-4 py-2 rounded-xl border border-purple-500/30 text-xs text-purple-200">
              <Clock className="w-4 h-4 text-purple-400" />
              <span>Platform Reference: <strong className="text-white">Active (2026)</strong></span>
            </div>
          </div>

          {/* TOP KPI CARDS */}
          <div className="relative mt-5 pt-5 border-t border-purple-900/35 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="rounded-xl border border-purple-900/40 bg-[#130b2c]/80 p-4 flex items-center gap-3.5">
              <div className="p-3 bg-purple-500/15 text-purple-300 rounded-xl border border-purple-500/30">
                <Users className="w-5 h-5 text-purple-300" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-purple-200/60 uppercase tracking-wider">Total Users</p>
                <h3 className="text-xl font-bold text-white mt-0.5">{stats.totalUsers}</h3>
              </div>
            </div>

            <div className="rounded-xl border border-purple-900/40 bg-[#130b2c]/80 p-4 flex items-center gap-3.5">
              <div className="p-3 bg-fuchsia-500/15 text-fuchsia-300 rounded-xl border border-fuchsia-500/30">
                <CreditCard className="w-5 h-5 text-fuchsia-300" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-purple-200/60 uppercase tracking-wider">Paid Subscriptions</p>
                <h3 className="text-xl font-bold text-fuchsia-300 mt-0.5">{stats.activePaid}</h3>
              </div>
            </div>

            <div className="rounded-xl border border-purple-900/40 bg-[#130b2c]/80 p-4 flex items-center gap-3.5">
              <div className="p-3 bg-indigo-500/15 text-indigo-300 rounded-xl border border-indigo-500/30">
                <QrCode className="w-5 h-5 text-indigo-300" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-purple-200/60 uppercase tracking-wider">Platform QRs</p>
                <h3 className="text-xl font-bold text-indigo-300 mt-0.5">{stats.totalQRs.toLocaleString()}</h3>
              </div>
            </div>

            <div className="rounded-xl border border-purple-900/40 bg-[#130b2c]/80 p-4 flex items-center gap-3.5">
              <div className="p-3 bg-emerald-500/15 text-emerald-300 rounded-xl border border-emerald-500/30">
                <DollarSign className="w-5 h-5 text-emerald-300" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-purple-200/60 uppercase tracking-wider">Monthly Revenue</p>
                <h3 className="text-xl font-bold text-emerald-300 mt-0.5">${stats.totalRevenue.toLocaleString()}/mo</h3>
              </div>
            </div>
          </div>
        </section>

        {/* CONTROLS & FILTERS */}
        <section className="flex flex-col gap-3 rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            {/* Search Bar */}
            <div className="relative flex-1 min-w-0 w-full">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-purple-400/60" />
              <input
                type="text"
                placeholder="Search by user name or email..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="h-10 w-full rounded-xl border border-purple-500/25 bg-[#120a2a] pl-10 pr-9 text-xs text-white placeholder:text-purple-300/40 transition focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300/60 hover:text-purple-200 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Dynamic Plan Filter Dropdown */}
              <div className="flex items-center gap-2 bg-[#120a2a] px-3 py-2 rounded-xl border border-purple-500/25 text-xs">
                <Filter className="w-3.5 h-3.5 text-purple-400" />
                <select
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                  className="bg-transparent text-purple-200 focus:outline-none font-semibold cursor-pointer"
                >
                  <option value="ALL" className="bg-[#130b2e] text-white">All Plans ({users.length})</option>
                  {plans.map((p) => (
                    <option key={p.id} value={p.name} className="bg-[#130b2e] text-white">
                      {p.name} ({planCounts[p.name] ?? 0})
                    </option>
                  ))}
                  {!plans.some((p) => p.name.toLowerCase() === "free trial") && (
                    <option value="Free Trial" className="bg-[#130b2e] text-white">
                      Free Trial ({planCounts["Free Trial"] ?? 0})
                    </option>
                  )}
                </select>
              </div>

              {/* Duration Unit Selector */}
              <div className="flex items-center bg-[#120a2a] p-1 rounded-xl text-xs font-semibold text-purple-300/70 border border-purple-500/25">
                <span className="px-2.5 text-purple-400/60 text-[11px]">Unit:</span>
                {(["auto", "days", "months", "years"] as DurationUnit[]).map((unit) => (
                  <button
                    key={unit}
                    onClick={() => setDurationUnit(unit)}
                    className={clsx(
                      "px-2.5 py-1 rounded-lg capitalize transition-all cursor-pointer text-xs",
                      durationUnit === unit
                        ? "bg-purple-600 text-white shadow"
                        : "hover:text-purple-200",
                    )}
                  >
                    {unit}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Quick Plan Filter Tabs with dynamic user counts */}
          <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-purple-900/35">
            <span className="text-[11px] font-bold text-purple-400/60 uppercase tracking-wider mr-1 flex items-center gap-1.5">
              <Filter className="w-3 h-3 text-purple-400" /> Plans:
            </span>
            <button
              onClick={() => setSelectedPlan("ALL")}
              className={clsx(
                "px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
                selectedPlan === "ALL"
                  ? "bg-purple-600 text-white shadow-md shadow-purple-950/50"
                  : "bg-[#130b2c]/80 text-purple-300/70 hover:bg-[#1a0f3a] hover:text-white border border-purple-900/40",
              )}
            >
              <span>All Plans</span>
              <span
                className={clsx(
                  "px-1.5 py-0.2 text-[10px] rounded-full",
                  selectedPlan === "ALL"
                    ? "bg-white/20 text-white"
                    : "bg-purple-500/20 text-purple-300 font-bold",
                )}
              >
                {users.length}
              </span>
            </button>

            {plans.map((p) => {
              const isSelected = selectedPlan === p.name;
              const count = planCounts[p.name] ?? 0;
              return (
                <button
                  key={p.id}
                  onClick={() => setSelectedPlan(p.name)}
                  className={clsx(
                    "px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
                    isSelected
                      ? "bg-purple-600 text-white shadow-md shadow-purple-950/50"
                      : "bg-[#130b2c]/80 text-purple-300/70 hover:bg-[#1a0f3a] hover:text-white border border-purple-900/40",
                  )}
                >
                  <span>{p.name}</span>
                  <span
                    className={clsx(
                      "px-1.5 py-0.2 text-[10px] rounded-full",
                      isSelected
                        ? "bg-white/20 text-white"
                        : "bg-purple-500/20 text-purple-300 font-bold",
                    )}
                  >
                    {count}
                  </span>
                </button>
              );
            })}

            {!plans.some((p) => p.name.toLowerCase() === "free trial") && (
              <button
                onClick={() => setSelectedPlan("Free Trial")}
                className={clsx(
                  "px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer",
                  selectedPlan === "Free Trial"
                    ? "bg-purple-600 text-white shadow-md shadow-purple-950/50"
                    : "bg-[#130b2c]/80 text-purple-300/70 hover:bg-[#1a0f3a] hover:text-white border border-purple-900/40",
                )}
              >
                <span>Free Trial</span>
                <span
                  className={clsx(
                    "px-1.5 py-0.2 text-[10px] rounded-full",
                    selectedPlan === "Free Trial"
                      ? "bg-white/20 text-white"
                      : "bg-purple-500/20 text-purple-300 font-bold",
                  )}
                >
                  {planCounts["Free Trial"] ?? 0}
                </span>
              </button>
            )}
          </div>
        </section>

        {/* Section title count */}
        <div className="flex items-center justify-between px-1">
          <div className="text-xs font-bold uppercase tracking-wider text-purple-300/80">
            User Accounts · {filteredUsers.length} of {users.length}
          </div>
        </div>

        {/* MOBILE EXPANDABLE CARDS (< md) + DESKTOP DATA TABLE (md+) */}
        <div className="space-y-3 md:hidden">
          {filteredUsers.length === 0 ? (
            <div className="rounded-2xl border border-purple-500/20 bg-[#17103a]/75 py-12 text-center text-xs text-purple-300/50 font-medium">
              No matching user billing records found.
            </div>
          ) : (
            filteredUsers.map((user) => {
              const isExpanded = expandedUserId === user.id;
              const durationText = calculateDuration(user.firstQrDate, durationUnit);
              const usagePercent = Math.min(Math.round((user.totalQRs / (user.maxQRs || 1)) * 100), 100);

              return (
                <MobileExpandableCard
                  key={user.id}
                  expanded={isExpanded}
                  onToggle={() => toggleExpand(user.id)}
                  isLight={isLight}
                  header={
                    <div className="flex items-center justify-between gap-2 min-w-0">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="w-9 h-9 shrink-0 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-200 font-bold flex items-center justify-center text-xs">
                          {user.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="min-w-0">
                          <div className={clsx("font-bold text-sm truncate", isLight ? "text-slate-900" : "text-white")}>
                            {user.name}
                          </div>
                          <div className={clsx("text-[11px] truncate", isLight ? "text-slate-500" : "text-purple-300/60")}>
                            {user.plan}
                          </div>
                        </div>
                      </div>
                      <span className="text-xs font-bold text-emerald-400 shrink-0 tabular-nums">
                        ${user.monthlyRevenue}/mo
                      </span>
                    </div>
                  }
                  rows={[
                    {
                      label: "Email",
                      value: <span className="break-all">{user.email}</span>,
                    },
                    {
                      label: "Plan & Status",
                      value: (
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold">{user.plan}</span>
                            <span
                              className={clsx(
                                "inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full border",
                                user.status === "ACTIVE"
                                  ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                                  : user.status === "EXPIRING_SOON"
                                    ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                                    : "bg-rose-500/15 border-rose-500/30 text-rose-300",
                              )}
                            >
                              {user.status.replace("_", " ")}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setSelectedUserForPlan(user)}
                            className="px-2.5 py-1 bg-[#120a2a] hover:bg-purple-600/30 text-purple-300 hover:text-white font-bold text-[11px] rounded-lg border border-purple-500/25 transition-all cursor-pointer"
                          >
                            Connect Plan
                          </button>
                        </div>
                      ),
                    },
                    {
                      label: "QRs Created",
                      value: (
                        <div className="w-full max-w-[160px]">
                          <div className="font-bold">
                            {user.totalQRs} <span className="text-[11px] opacity-60 font-normal">/ {user.maxQRs}</span>
                          </div>
                          <div className="w-full bg-[#0e0724] border border-purple-900/40 h-1.5 rounded-full mt-1 overflow-hidden">
                            <div
                              className={clsx("h-full rounded-full", usagePercent > 85 ? "bg-amber-400" : "bg-purple-500")}
                              style={{ width: `${usagePercent}%` }}
                            />
                          </div>
                        </div>
                      ),
                    },
                    {
                      label: "QR Duration",
                      value: (
                        <div>
                          <span className="font-semibold">{durationText}</span>{" "}
                          <span className="text-[11px] opacity-60">
                            (since {new Date(user.firstQrDate).toLocaleDateString()})
                          </span>
                        </div>
                      ),
                    },
                    {
                      label: "Total Scans",
                      value: <span className="font-bold text-fuchsia-400">{user.totalScans.toLocaleString()}</span>,
                    },
                    {
                      label: "Monthly Rev",
                      value: <span className="font-bold text-emerald-400">${user.monthlyRevenue}</span>,
                    },
                  ]}
                  footer={
                    <div className="grid grid-cols-4 gap-2 text-center text-[11px]">
                      <div className="rounded-lg border border-purple-500/20 p-1.5">
                        <div className="opacity-60">URL</div>
                        <div className="font-bold">{user.qrBreakdown.url}</div>
                      </div>
                      <div className="rounded-lg border border-purple-500/20 p-1.5">
                        <div className="opacity-60">vCard</div>
                        <div className="font-bold">{user.qrBreakdown.vcard}</div>
                      </div>
                      <div className="rounded-lg border border-purple-500/20 p-1.5">
                        <div className="opacity-60">Social</div>
                        <div className="font-bold">{user.qrBreakdown.social}</div>
                      </div>
                      <div className="rounded-lg border border-purple-500/20 p-1.5">
                        <div className="opacity-60">File</div>
                        <div className="font-bold">{user.qrBreakdown.file}</div>
                      </div>
                    </div>
                  }
                />
              );
            })
          )}
        </div>

        {/* DATA TABLE (md+) */}
        <div className="hidden md:block overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md shadow-xl shadow-black/40">
          <div className="overflow-x-auto">
            <table className="w-full min-w-[740px] text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-purple-500/15 bg-purple-950/40 text-[11px] font-semibold uppercase tracking-wider text-purple-200/70">
                  <th className="py-3.5 px-4 pl-6">User Details</th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-white transition-colors"
                    onClick={() => toggleSort("plan")}
                  >
                    <div className="flex items-center gap-1.5">
                      Plan & Status
                      <ArrowUpDown className="w-3.5 h-3.5 opacity-70" />
                    </div>
                  </th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-white transition-colors"
                    onClick={() => toggleSort("totalQRs")}
                  >
                    <div className="flex items-center gap-1.5">
                      QRs Created
                      <ArrowUpDown className="w-3.5 h-3.5 opacity-70" />
                    </div>
                  </th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-white transition-colors"
                    onClick={() => toggleSort("duration")}
                  >
                    <div className="flex items-center gap-1.5">
                      QR Duration
                      <ArrowUpDown className="w-3.5 h-3.5 opacity-70" />
                    </div>
                  </th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-white transition-colors"
                    onClick={() => toggleSort("totalScans")}
                  >
                    <div className="flex items-center gap-1.5">
                      Total Scans
                      <ArrowUpDown className="w-3.5 h-3.5 opacity-70" />
                    </div>
                  </th>
                  <th
                    className="py-3.5 px-4 cursor-pointer hover:text-white transition-colors"
                    onClick={() => toggleSort("monthlyRevenue")}
                  >
                    <div className="flex items-center gap-1.5">
                      Monthly Rev
                      <ArrowUpDown className="w-3.5 h-3.5 opacity-70" />
                    </div>
                  </th>
                  <th className="py-3.5 px-4 text-center pr-6">Manage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-purple-900/30 text-xs">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-purple-300/50 font-medium">
                      No matching user billing records found.
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((user) => {
                    const isExpanded = expandedUserId === user.id;
                    const durationText = calculateDuration(user.firstQrDate, durationUnit);
                    const usagePercent = Math.min(Math.round((user.totalQRs / (user.maxQRs || 1)) * 100), 100);

                    return (
                      <React.Fragment key={user.id}>
                        <tr
                          onClick={() => toggleExpand(user.id)}
                          className={clsx(
                            "transition-colors hover:bg-purple-500/10 cursor-pointer",
                            isExpanded ? "bg-purple-500/15" : "",
                          )}
                        >
                          {/* User Info */}
                          <td className="py-4 px-4 pl-6">
                            <div className="flex items-center gap-3">
                              <div className="w-9 h-9 rounded-xl bg-purple-500/20 border border-purple-500/30 text-purple-200 font-bold flex items-center justify-center text-xs shadow-sm">
                                {user.name.charAt(0).toUpperCase()}
                              </div>
                              <div>
                                <div className="font-bold text-white flex items-center gap-2">
                                  {user.name}
                                  {user.role === "ADMIN" && (
                                    <span className="text-[10px] bg-purple-500/20 border border-purple-500/30 text-purple-300 font-bold px-1.5 py-0.5 rounded">
                                      ADMIN
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-purple-300/60">{user.email}</div>
                              </div>
                            </div>
                          </td>

                          {/* Plan & Status */}
                          <td className="py-4 px-4">
                            <div className="flex items-center justify-between gap-2">
                              <div>
                                <div className="font-semibold text-white">
                                  {user.plan}
                                </div>
                                <span
                                  className={clsx(
                                    "inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1 border",
                                    user.status === "ACTIVE"
                                      ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-300"
                                      : user.status === "EXPIRING_SOON"
                                        ? "bg-amber-500/15 border-amber-500/30 text-amber-300"
                                        : "bg-rose-500/15 border-rose-500/30 text-rose-300",
                                  )}
                                >
                                  <span
                                    className={clsx(
                                      "h-1.5 w-1.5 rounded-full",
                                      user.status === "ACTIVE"
                                        ? "bg-emerald-400"
                                        : user.status === "EXPIRING_SOON"
                                          ? "bg-amber-400"
                                          : "bg-rose-400",
                                    )}
                                  />
                                  {user.status.replace("_", " ")}
                                </span>
                              </div>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  setSelectedUserForPlan(user);
                                }}
                                className="px-2.5 py-1 bg-[#120a2a] hover:bg-purple-600/30 text-purple-300 hover:text-white font-bold text-[11px] rounded-lg border border-purple-500/25 transition-all shrink-0 cursor-pointer"
                              >
                                Connect Plan
                              </button>
                            </div>
                          </td>

                          {/* QRs Created + Progress Bar */}
                          <td className="py-4 px-4">
                            <div>
                              <div className="font-bold text-white">
                                {user.totalQRs}{" "}
                                <span className="text-[11px] text-purple-300/50 font-normal">
                                  / {user.maxQRs}
                                </span>
                              </div>
                              <div className="w-24 bg-[#0e0724] border border-purple-900/40 h-1.5 rounded-full mt-1.5 overflow-hidden">
                                <div
                                  className={clsx(
                                    "h-full rounded-full transition-all",
                                    usagePercent > 85 ? "bg-amber-400" : "bg-purple-500",
                                  )}
                                  style={{ width: `${usagePercent}%` }}
                                />
                              </div>
                            </div>
                          </td>

                          {/* QR Duration */}
                          <td className="py-4 px-4">
                            <div className="inline-flex items-center gap-1.5 bg-purple-500/15 border border-purple-500/25 text-purple-200 font-semibold px-2.5 py-1 rounded-lg text-xs">
                              <Clock className="w-3.5 h-3.5 text-purple-400" />
                              {durationText}
                            </div>
                            <div className="text-[11px] text-purple-300/50 mt-1">
                              Since {new Date(user.firstQrDate).toLocaleDateString()}
                            </div>
                          </td>

                          {/* Total Scans */}
                          <td className="py-4 px-4 font-bold text-fuchsia-300">
                            {user.totalScans.toLocaleString()}
                          </td>

                          {/* Monthly Revenue */}
                          <td className="py-4 px-4 font-bold text-emerald-300">
                            ${user.monthlyRevenue}
                          </td>

                          {/* Expand Toggle */}
                          <td className="py-4 px-4 text-center pr-6">
                            <button className="p-1 rounded-lg hover:bg-purple-500/20 text-purple-300 hover:text-white transition-all cursor-pointer">
                              {isExpanded ? (
                                <ChevronUp className="w-5 h-5 text-purple-300" />
                              ) : (
                                <ChevronDown className="w-5 h-5" />
                              )}
                            </button>
                          </td>
                        </tr>

                        {/* EXPANDED ROW DETAILS */}
                        {isExpanded && (
                          <tr className="bg-purple-950/30 border-b border-purple-900/30">
                            <td colSpan={7} className="p-5">
                              <div className="bg-[#120a2a]/90 p-5 rounded-2xl border border-purple-500/25 shadow-xl space-y-4">
                                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-purple-900/40">
                                  <div>
                                    <h4 className="font-bold text-white text-sm">
                                      QR Distribution & Subscription Details
                                    </h4>
                                    <p className="text-xs text-purple-300/60 mt-0.5">
                                      {user.startDate
                                        ? `Subscribed from ${new Date(user.startDate).toLocaleDateString()}`
                                        : "No active subscription start"}
                                      {user.endDate
                                        ? ` until ${new Date(user.endDate).toLocaleDateString()}`
                                        : ""}
                                    </p>
                                  </div>
                                  <button
                                    onClick={() => setSelectedUserForPlan(user)}
                                    className="px-3.5 py-1.5 bg-linear-to-r from-purple-600 to-indigo-600 hover:opacity-95 text-white font-semibold text-xs rounded-xl shadow-lg shadow-purple-950/50 flex items-center gap-1.5 transition-all cursor-pointer w-fit"
                                  >
                                    <Zap className="w-3.5 h-3.5" />
                                    Upgrade / Manage Plan
                                  </button>
                                </div>

                                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                                  <div className="bg-[#0e0724] p-3.5 rounded-xl border border-purple-500/20">
                                    <span className="text-purple-300/60 font-semibold uppercase text-[10px]">URL QRs</span>
                                    <p className="text-lg font-bold text-purple-300 mt-1">{user.qrBreakdown?.url ?? 0}</p>
                                  </div>
                                  <div className="bg-[#0e0724] p-3.5 rounded-xl border border-purple-500/20">
                                    <span className="text-purple-300/60 font-semibold uppercase text-[10px]">vCard QRs</span>
                                    <p className="text-lg font-bold text-amber-300 mt-1">{user.qrBreakdown?.vcard ?? 0}</p>
                                  </div>
                                  <div className="bg-[#0e0724] p-3.5 rounded-xl border border-purple-500/20">
                                    <span className="text-purple-300/60 font-semibold uppercase text-[10px]">Social QRs</span>
                                    <p className="text-lg font-bold text-fuchsia-300 mt-1">{user.qrBreakdown?.social ?? 0}</p>
                                  </div>
                                  <div className="bg-[#0e0724] p-3.5 rounded-xl border border-purple-500/20">
                                    <span className="text-purple-300/60 font-semibold uppercase text-[10px]">File Upload QRs</span>
                                    <p className="text-lg font-bold text-indigo-300 mt-1">{user.qrBreakdown?.file ?? 0}</p>
                                  </div>
                                </div>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* TABLE FOOTER */}
          <div className="p-4 bg-purple-950/20 border-t border-purple-900/40 flex flex-col sm:flex-row items-center justify-between text-xs text-purple-300/60 gap-2">
            <div>
              Showing <strong className="text-white">{filteredUsers.length}</strong> of <strong className="text-white">{users.length}</strong> user records
            </div>
            <div className="flex items-center gap-1">
              <span>Sorted by <strong className="capitalize text-white">{sortField}</strong> ({sortOrder.toUpperCase()})</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
