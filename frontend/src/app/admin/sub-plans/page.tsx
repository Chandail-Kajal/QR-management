/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { useEffect, useMemo, useState } from "react";
import {
  useCreateSubPlan,
  useDeleteSubPlan,
  useUpdateSubPlan,
  useSubPlans,
} from "@/hooks/use-sub-plans";
import {
  ChevronLeft,
  ChevronRight,
  Edit,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  X,
  Zap,
} from "lucide-react";
import { useDebounce } from "use-debounce";
import { TSubPlanDTO } from "@/types/sub-plan.types";
import { toast } from "sonner";
import { SubPlanDialog } from "./sub-plan-dialog";
import clsx from "clsx";
import { CreateSubPlanValues, UpdateSubPlanValues } from "./validations";
import { BreadcrumbItem, useUIStore } from "@/stores/ui.store";
import { Breadcrumbs } from "@/components/bread-crumbs";
import { MobileExpandableCard } from "@/components/mobile-expandable-card";
import { useMounted } from "@/hooks/use-mounted";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function SubPlanManagement() {
  const { setBreadcrumbs, theme } = useUIStore();
  const mounted = useMounted();
  const isLight = mounted && theme === "light";

  useEffect(() => {
    const crumbs: BreadcrumbItem[] = [
      { label: "Subscription Plans", href: "/admin/sub-plans" },
    ];
    setBreadcrumbs(crumbs);
  }, [setBreadcrumbs]);

  const [open, setOpen] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(10);
  const [statusFilter, setStatusFilter] = useState<"all" | "active" | "free">("all");
  const [planToDelete, setPlanToDelete] = useState<TSubPlanDTO | null>(null);

  const [debouncedSearch] = useDebounce(search, 400);

  const { data, isLoading } = useSubPlans(page, limit);

  const {
    mutate: createSubPlan,
    isPending: creatingPlan,
  } = useCreateSubPlan();

  const {
    mutate: updateSubPlan,
    isPending: updatingPlan,
  } = useUpdateSubPlan();

  const {
    mutate: deleteSubPlan,
    isPending: deletingPlan,
  } = useDeleteSubPlan();

  const [editingId, setEditingId] = useState<number | undefined>(undefined);
  const [editValues, setEditValues] = useState<UpdateSubPlanValues | null>(null);
  const [expandedMobilePlanId, setExpandedMobilePlanId] = useState<number | null>(null);

  const handleEdit = (plan: TSubPlanDTO) => {
    setEditingId(plan.id);
    setEditValues(plan as UpdateSubPlanValues);
    setOpen(true);
  };

  const handleCreate = () => {
    setEditingId(undefined);
    setEditValues(null);
    setOpen(true);
  };

  const handleCloseDialog = () => {
    setEditValues(null);
    setEditingId(undefined);
    setOpen(false);
  };

  const rawPlans = data?.items ?? [];

  // Filtered plans
  const filteredPlans = useMemo(() => {
    return rawPlans.filter((plan) => {
      const matchesSearch =
        !debouncedSearch.trim() ||
        plan.name.toLowerCase().includes(debouncedSearch.toLowerCase()) ||
        (plan.description && plan.description.toLowerCase().includes(debouncedSearch.toLowerCase()));

      let matchesFilter = true;
      if (statusFilter === "active") matchesFilter = Boolean(plan.isActive);
      if (statusFilter === "free") matchesFilter = Boolean(plan.isFree);

      return matchesSearch && matchesFilter;
    });
  }, [rawPlans, debouncedSearch, statusFilter]);

  const paginationInfo = {
    page: page,
    limit: limit,
    totalItems: data?.pagination?.totalItems ?? rawPlans.length,
    totalPages: data?.pagination?.totalPages ?? 1,
  };

  // Quick stats
  const activeCount = useMemo(() => rawPlans.filter((p) => p.isActive).length, [rawPlans]);
  const freeCount = useMemo(() => rawPlans.filter((p) => p.isFree).length, [rawPlans]);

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

        {/* ================= HERO HEADER ================= */}
        <section
          className={clsx(
            "relative overflow-hidden rounded-2xl border backdrop-blur-md p-4 sm:p-6 transition-colors duration-200",
            isLight
              ? "bg-white border-slate-200/90 text-slate-900 shadow-sm"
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
            <div className="space-y-2">
              <div
                className={clsx(
                  "inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium",
                  isLight
                    ? "border-purple-200 bg-purple-50 text-purple-700"
                    : "border-purple-500/30 bg-purple-500/15 text-purple-300",
                )}
              >
                <Zap className="h-3.5 w-3.5 text-fuchsia-500" />
                <span>Subscription Management</span>
              </div>

              <h1
                className={clsx(
                  "text-2xl sm:text-3xl font-extrabold tracking-tight",
                  isLight ? "text-slate-900" : "text-white",
                )}
              >
                Subscription{" "}
                <span className="bg-linear-to-r from-purple-600 via-fuchsia-600 to-indigo-600 dark:from-purple-400 dark:via-fuchsia-400 dark:to-indigo-400 bg-clip-text text-transparent">
                  Plans
                </span>
              </h1>

              <p
                className={clsx(
                  "text-sm",
                  isLight ? "text-slate-600" : "text-purple-200/70",
                )}
              >
                Configure plan pricing tiers, scan allowances, folder limits, and feature permissions for your users.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCreate}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-5 text-xs font-bold text-white shadow-lg shadow-purple-600/25 transition-all hover:opacity-95 hover:-translate-y-0.5 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add New Plan
              </button>
            </div>
          </div>

          {/* Quick Stats Strip */}
          <div
            className={clsx(
              "relative mt-5 pt-5 border-t grid grid-cols-1 sm:grid-cols-3 gap-3",
              isLight ? "border-slate-200" : "border-purple-900/35",
            )}
          >
            <button
              type="button"
              onClick={() => setStatusFilter("all")}
              className={clsx(
                "rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer",
                statusFilter === "all"
                  ? isLight
                    ? "border-purple-400 bg-purple-50 shadow-xs"
                    : "border-purple-500/50 bg-purple-500/20"
                  : isLight
                    ? "border-slate-200/80 bg-slate-50/80 hover:border-purple-300 hover:bg-white"
                    : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3a]",
              )}
            >
              <p
                className={clsx(
                  "text-[11px] uppercase tracking-wider font-semibold",
                  isLight ? "text-slate-500" : "text-purple-200/60",
                )}
              >
                Total Configured Plans
              </p>
              <p
                className={clsx(
                  "mt-0.5 text-lg font-bold tabular-nums",
                  isLight ? "text-slate-900" : "text-white",
                )}
              >
                {rawPlans.length}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("active")}
              className={clsx(
                "rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer",
                statusFilter === "active"
                  ? isLight
                    ? "border-emerald-400 bg-emerald-50 shadow-xs"
                    : "border-emerald-500/50 bg-emerald-500/20"
                  : isLight
                    ? "border-slate-200/80 bg-slate-50/80 hover:border-emerald-300 hover:bg-white"
                    : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3a]",
              )}
            >
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-500" />
                <p
                  className={clsx(
                    "text-[11px] uppercase tracking-wider font-semibold",
                    isLight ? "text-emerald-700" : "text-emerald-300",
                  )}
                >
                  Active Plans
                </p>
              </div>
              <p
                className={clsx(
                  "mt-0.5 text-lg font-bold tabular-nums",
                  isLight ? "text-emerald-700" : "text-emerald-300",
                )}
              >
                {activeCount}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("free")}
              className={clsx(
                "rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer",
                statusFilter === "free"
                  ? isLight
                    ? "border-fuchsia-400 bg-fuchsia-50 shadow-xs"
                    : "border-fuchsia-500/50 bg-fuchsia-500/20"
                  : isLight
                    ? "border-slate-200/80 bg-slate-50/80 hover:border-fuchsia-300 hover:bg-white"
                    : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3a]",
              )}
            >
              <div className="flex items-center gap-1.5">
                <Sparkles className="h-3 w-3 text-fuchsia-500" />
                <p
                  className={clsx(
                    "text-[11px] uppercase tracking-wider font-semibold",
                    isLight ? "text-fuchsia-700" : "text-fuchsia-300",
                  )}
                >
                  Free Tier Plans
                </p>
              </div>
              <p
                className={clsx(
                  "mt-0.5 text-lg font-bold tabular-nums",
                  isLight ? "text-fuchsia-700" : "text-fuchsia-300",
                )}
              >
                {freeCount}
              </p>
            </button>
          </div>
        </section>

        {/* ================= CONTROLS & SEARCH BAR ================= */}
        <section
          className={clsx(
            "flex flex-col gap-3 rounded-2xl border backdrop-blur-md p-3 sm:flex-row sm:items-center sm:justify-between transition-colors duration-200",
            isLight
              ? "border-slate-200/90 bg-white text-slate-900 shadow-sm"
              : "border-purple-500/20 bg-[#17103a]/75 text-white shadow-xl shadow-purple-950/20",
          )}
        >
          <div className="relative flex-1 max-w-md">
            <Search
              className={clsx(
                "absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4",
                isLight ? "text-slate-400" : "text-purple-400/60",
              )}
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search plans by name or description..."
              className={clsx(
                "h-10 w-full rounded-xl border pl-10 pr-9 text-xs transition focus:outline-none focus:ring-1",
                isLight
                  ? "border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-purple-500 focus:bg-white focus:ring-purple-500"
                  : "border-purple-500/25 bg-[#120a2a] text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-purple-400",
              )}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className={clsx(
                  "absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer transition",
                  isLight
                    ? "text-slate-400 hover:text-slate-600"
                    : "text-purple-300/60 hover:text-purple-200",
                )}
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div
            className={clsx(
              "flex flex-wrap items-center gap-1 rounded-xl border p-1",
              isLight
                ? "border-slate-200 bg-slate-100"
                : "border-purple-500/25 bg-[#120a2a]",
            )}
          >
            {[
              { id: "all" as const, label: "All Plans" },
              { id: "active" as const, label: "Active" },
              { id: "free" as const, label: "Free Only" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={clsx(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                  statusFilter === tab.id
                    ? "bg-purple-600 text-white shadow"
                    : isLight
                      ? "text-slate-600 hover:text-slate-900"
                      : "text-purple-300/70 hover:text-purple-200",
                )}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </section>

        {/* Section title count */}
        <div className="flex items-center justify-between px-1">
          <div
            className={clsx(
              "text-xs font-bold uppercase tracking-wider",
              isLight ? "text-slate-600" : "text-purple-300/80",
            )}
          >
            Available Plans · {filteredPlans.length}
          </div>
        </div>

        {/* ================= PLANS TABLE ================= */}
        {isLoading ? (
          <div
            className={clsx(
              "flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border p-12 text-center",
              isLight
                ? "border-slate-200 bg-white"
                : "border-purple-500/20 bg-[#17103a]/50",
            )}
          >
            <Loader2 className="h-8 w-8 animate-spin text-purple-500" />
            <p
              className={clsx(
                "text-sm font-medium",
                isLight ? "text-slate-500" : "text-purple-200/70",
              )}
            >
              Loading subscription plans...
            </p>
          </div>
        ) : filteredPlans.length === 0 ? (
          <div
            className={clsx(
              "flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-2xl border p-12 text-center",
              isLight
                ? "border-slate-200 bg-white"
                : "border-purple-500/20 bg-[#17103a]/50",
            )}
          >
            <div
              className={clsx(
                "flex h-14 w-14 items-center justify-center rounded-2xl border shadow-lg",
                isLight
                  ? "border-purple-200 bg-purple-50 text-purple-700 shadow-purple-500/10"
                  : "border-purple-500/30 bg-purple-500/15 text-purple-300 shadow-purple-950/40",
              )}
            >
              <Zap className="h-7 w-7 text-fuchsia-500" />
            </div>
            <div className="max-w-md space-y-1">
              <h3
                className={clsx(
                  "text-base font-bold",
                  isLight ? "text-slate-900" : "text-white",
                )}
              >
                {search ? "No matching plans found" : "No subscription plans created"}
              </h3>
              <p
                className={clsx(
                  "text-xs",
                  isLight ? "text-slate-500" : "text-purple-200/60",
                )}
              >
                {search
                  ? `No plans matched "${search}". Try searching another name.`
                  : "Create your first plan to start offering tiers and QR limits to users."}
              </p>
            </div>
            <button
              type="button"
              onClick={handleCreate}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-4 text-xs font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add Plan
            </button>
          </div>
        ) : (
          <div
            className={clsx(
              "space-y-3 md:space-y-0 md:overflow-hidden md:rounded-2xl md:border md:backdrop-blur-md md:shadow-xl",
              isLight
                ? "md:border-slate-200/90 md:bg-white md:text-slate-900 md:shadow-slate-200/50"
                : "md:border-purple-500/20 md:bg-[#17103a]/75 md:text-white md:shadow-black/40",
            )}
          >
            {/* Mobile Tap-to-Expand Plan Cards (< md) */}
            <div className="space-y-3 md:hidden">
              {filteredPlans.map((plan) => {
                const isExpanded = expandedMobilePlanId === plan.id;

                return (
                  <MobileExpandableCard
                    key={plan.id}
                    expanded={isExpanded}
                    onToggle={() =>
                      setExpandedMobilePlanId((prev) =>
                        prev === plan.id ? null : plan.id,
                      )
                    }
                    isLight={isLight}
                    header={
                      <div className="flex items-center justify-between gap-2 min-w-0">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div
                            className={clsx(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                              isLight
                                ? "border-purple-200 bg-purple-50 text-purple-700"
                                : "border-purple-500/30 bg-purple-500/15 text-purple-300",
                            )}
                          >
                            <Zap className="h-4 w-4 text-fuchsia-500" />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5 min-w-0">
                              <span
                                className={clsx(
                                  "font-bold text-sm truncate",
                                  isLight ? "text-slate-900" : "text-white",
                                )}
                              >
                                {plan.name}
                              </span>
                              <span
                                className={clsx(
                                  "h-2 w-2 rounded-full shrink-0",
                                  plan.isActive ? "bg-emerald-400" : "bg-rose-400",
                                )}
                              />
                            </div>
                            <span
                              className={clsx(
                                "text-[11px] font-semibold",
                                isLight ? "text-purple-700" : "text-fuchsia-300",
                              )}
                            >
                              {plan.isFree ? "Free" : `${plan.currency} ${plan.price}`} • Every {plan.intervalValue} {plan.intervalType.toLowerCase()}
                            </span>
                          </div>
                        </div>
                      </div>
                    }
                    rows={[
                      {
                        label: "Description",
                        value: (
                          <span>{plan.description || "Standard subscription tier"}</span>
                        ),
                      },
                      {
                        label: "Pricing",
                        value: (
                          <span className="font-bold text-fuchsia-500">
                            {plan.isFree ? "Free" : `${plan.currency} ${plan.price}`}
                          </span>
                        ),
                      },
                      {
                        label: "Billing Cycle",
                        value: (
                          <span>
                            Every {plan.intervalValue} {plan.intervalType.toLowerCase()}
                          </span>
                        ),
                      },
                      {
                        label: "Allowed QR Types",
                        value: (
                          <div className="flex flex-wrap gap-1">
                            {plan.allowedQRTypes && plan.allowedQRTypes.length > 0 ? (
                              plan.allowedQRTypes.map((t) => (
                                <span
                                  key={t}
                                  className={clsx(
                                    "inline-flex items-center text-[10px] font-semibold border rounded-md px-1.5 py-0.5",
                                    isLight
                                      ? "border-purple-200 bg-purple-50 text-purple-700"
                                      : "border-purple-500/30 bg-purple-500/15 text-purple-300",
                                  )}
                                >
                                  {t}
                                </span>
                              ))
                            ) : (
                              <span className="italic opacity-60">All types</span>
                            )}
                          </div>
                        ),
                      },
                      {
                        label: "Status",
                        value: (
                          <span
                            className={clsx(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold",
                              plan.isActive
                                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                                : "border-rose-500/30 bg-rose-500/15 text-rose-300",
                            )}
                          >
                            {plan.isActive ? "Active" : "Inactive"}
                          </span>
                        ),
                      },
                      {
                        label: "Actions",
                        value: (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                handleEdit({ ...plan, description: plan.description ?? "" })
                              }
                              className={clsx(
                                "inline-flex h-8 items-center gap-1 rounded-lg border px-2.5 text-xs font-semibold cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-slate-800"
                                  : "border-purple-500/25 bg-[#120a2a] text-purple-200",
                              )}
                            >
                              <Edit size={13} /> Edit
                            </button>
                            <button
                              type="button"
                              onClick={() => setPlanToDelete(plan)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg border border-rose-500/25 bg-[#120a2a] px-2.5 text-xs font-semibold text-rose-400 cursor-pointer"
                            >
                              <Trash2 size={13} /> Delete
                            </button>
                          </div>
                        ),
                      },
                    ]}
                  />
                );
              })}
            </div>

            {/* Desktop Table (md+) */}
            <div className="hidden md:block">
              <div className="overflow-x-auto">
                <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr
                    className={clsx(
                      "border-b text-[11px] font-semibold uppercase tracking-wider",
                      isLight
                        ? "border-slate-200 bg-slate-50 text-slate-500"
                        : "border-purple-500/15 bg-purple-950/40 text-purple-200/70",
                    )}
                  >
                    <th className="px-5 py-3.5">Plan Name</th>
                    <th className="px-4 py-3.5">Pricing</th>
                    <th className="px-4 py-3.5">Billing Cycle</th>
                    <th className="px-4 py-3.5">Allowed QR Types</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody
                  className={clsx(
                    "divide-y",
                    isLight ? "divide-slate-200/80" : "divide-purple-900/30",
                  )}
                >
                  {filteredPlans.map((plan) => (
                    <tr
                      key={plan.id}
                      className={clsx(
                        "group transition-colors",
                        isLight
                          ? "hover:bg-slate-50/80"
                          : "hover:bg-purple-500/10",
                      )}
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div
                            className={clsx(
                              "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
                              isLight
                                ? "border-purple-200 bg-purple-50 text-purple-700"
                                : "border-purple-500/30 bg-purple-500/15 text-purple-300",
                            )}
                          >
                            <Zap className="h-4 w-4 text-fuchsia-500" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className={clsx(
                                  "font-bold transition-colors",
                                  isLight
                                    ? "text-slate-900 group-hover:text-purple-700"
                                    : "text-white group-hover:text-purple-300",
                                )}
                              >
                                {plan.name}
                              </span>
                              {plan.isFree && (
                                <span
                                  className={clsx(
                                    "inline-flex items-center text-[10px] font-bold uppercase tracking-wider border rounded-full px-2 py-0.2",
                                    isLight
                                      ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                                      : "border-emerald-500/30 bg-emerald-500/15 text-emerald-300",
                                  )}
                                >
                                  Free
                                </span>
                              )}
                            </div>
                            <div
                              className={clsx(
                                "text-[11px] line-clamp-1 max-w-xs",
                                isLight ? "text-slate-500" : "text-purple-300/50",
                              )}
                            >
                              {plan.description || "Standard subscription tier"}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={clsx(
                            "font-extrabold text-sm",
                            isLight ? "text-purple-700" : "text-fuchsia-300",
                          )}
                        >
                          {plan.isFree ? "Free" : `${plan.currency} ${plan.price}`}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={clsx(
                            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold",
                            isLight
                              ? "border-purple-200 bg-purple-50 text-purple-700"
                              : "border-purple-500/20 bg-purple-500/10 text-purple-300",
                          )}
                        >
                          Every {plan.intervalValue} {plan.intervalType.toLowerCase()}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap gap-1 max-w-xs">
                          {plan.allowedQRTypes && plan.allowedQRTypes.length > 0 ? (
                            <>
                              {plan.allowedQRTypes.slice(0, 3).map((t) => (
                                <span
                                  key={t}
                                  className={clsx(
                                    "inline-flex items-center text-[10px] font-semibold border rounded-md px-1.5 py-0.5",
                                    isLight
                                      ? "border-purple-200 bg-purple-50 text-purple-700"
                                      : "border-purple-500/30 bg-purple-500/15 text-purple-300",
                                  )}
                                >
                                  {t}
                                </span>
                              ))}
                              {plan.allowedQRTypes.length > 3 && (
                                <span
                                  className={clsx(
                                    "text-[10px] font-semibold self-center",
                                    isLight ? "text-slate-500" : "text-purple-300/60",
                                  )}
                                >
                                  +{plan.allowedQRTypes.length - 3} more
                                </span>
                              )}
                            </>
                          ) : (
                            <span
                              className={clsx(
                                "text-xs italic",
                                isLight ? "text-slate-400" : "text-purple-300/40",
                              )}
                            >
                              All types
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-4 py-3.5">
                        <span
                          className={clsx(
                            "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold",
                            plan.isActive
                              ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                              : "border-rose-500/30 bg-rose-500/15 text-rose-300",
                          )}
                        >
                          <span
                            className={clsx(
                              "h-1.5 w-1.5 rounded-full",
                              plan.isActive ? "bg-emerald-400" : "bg-rose-400",
                            )}
                          />
                          {plan.isActive ? "Active" : "Inactive"}
                        </span>
                      </td>

                      <td className="px-5 py-3.5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleEdit({ ...plan, description: plan.description ?? "" })}
                            title="Edit Plan"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-500/25 bg-[#120a2a] text-purple-300 transition hover:border-purple-400/50 hover:bg-purple-600/20 hover:text-white cursor-pointer"
                          >
                            <Edit size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setPlanToDelete(plan)}
                            title="Delete Plan"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-[#120a2a] text-rose-400 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </div>
            </div>

            {/* Pagination footer */}
            {paginationInfo.totalPages > 1 && (
              <div className="flex items-center justify-between rounded-2xl border md:rounded-none md:border-0 md:border-t border-purple-900/40 bg-purple-950/20 px-5 py-3 text-xs">
                <span className="text-purple-300/70">
                  Page <strong className="text-white">{page}</strong> of{" "}
                  <strong className="text-white">{paginationInfo.totalPages}</strong>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className="flex h-7 items-center gap-1 rounded-lg border border-purple-500/20 bg-[#120a2a] px-2.5 text-xs text-purple-200 transition hover:border-purple-400/40 hover:bg-purple-900/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    <ChevronLeft size={13} /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= paginationInfo.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className="flex h-7 items-center gap-1 rounded-lg border border-purple-500/20 bg-[#120a2a] px-2.5 text-xs text-purple-200 transition hover:border-purple-400/40 hover:bg-purple-900/40 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                  >
                    Next <ChevronRight size={13} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= SUB PLAN MULTI-STEP DIALOG ================= */}
        <SubPlanDialog
          open={open}
          onOpenChange={handleCloseDialog}
          mode={editingId ? "edit" : "create"}
          loading={creatingPlan || updatingPlan}
          initialValues={
            editValues
              ? {
                  name: editValues.name,
                  description: editValues.description,
                  isFree: editValues.isFree,
                  isActive: editValues.isActive,
                  price: editValues.price,
                  currency: editValues.currency,
                  intervalType: editValues.intervalType,
                  intervalValue: editValues.intervalValue,
                  maxQRCodes: editValues.maxQRCodes,
                  maxTotalScans: editValues.maxTotalScans,
                  maxScansPerQR: editValues.maxScansPerQR,
                  maxFolders: editValues.maxFolders,
                  maxQRsPerFolder: editValues.maxQRsPerFolder,
                  maxFileUploads: editValues.maxFileUploads,
                  maxFileSizeMb: editValues.maxFileSizeMb,
                  maxCampaigns: editValues.maxCampaigns,
                  allowedQRTypes: editValues.allowedQRTypes ?? [],
                  analyticsHistoryDays: editValues.analyticsHistoryDays,
                  allowPasswordProtection: editValues.allowPasswordProtection ?? false,
                }
              : undefined
          }
          onSubmit={(values) => {
            if (editingId) {
              updateSubPlan(
                {
                  editingId,
                  ...values,
                },
                {
                  onSuccess: () => {
                    toast.success("Subscription plan updated successfully");
                    handleCloseDialog();
                  },
                  onError: (err: Error) => {
                    toast.error(`Update failed: ${err.message}`);
                  },
                },
              );
            } else {
              createSubPlan(values as CreateSubPlanValues, {
                onSuccess: () => {
                  toast.success("Subscription plan created successfully");
                  handleCloseDialog();
                },
                onError: (err: Error) => {
                  toast.error(`Creation failed: ${err.message}`);
                },
              });
            }
          }}
        />

        {/* ================= DELETE CONFIRMATION DIALOG ================= */}
        <Dialog
          open={Boolean(planToDelete)}
          onOpenChange={(v) => !v && setPlanToDelete(null)}
        >
          <DialogContent className="overflow-hidden border border-rose-500/30 bg-[#130b2e] p-0 text-slate-100 shadow-2xl shadow-rose-950/50 sm:max-w-md">
            <div className="h-1 w-full bg-linear-to-r from-rose-500 via-pink-500 to-purple-600" />
            <div className="p-6">
              <DialogHeader className="space-y-1.5 pb-2">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-rose-500/30 bg-rose-500/15 text-rose-300">
                    <Trash2 className="h-5 w-5 text-rose-400" />
                  </div>
                  <DialogTitle className="text-lg font-bold text-white">
                    Delete Subscription Plan
                  </DialogTitle>
                </div>
                <DialogDescription className="text-xs text-purple-200/70 pt-2">
                  Are you sure you want to delete plan{" "}
                  <span className="font-bold text-white">
                    &quot;{planToDelete?.name}&quot;
                  </span>
                  ? This will affect any new subscriptions under this tier.
                </DialogDescription>
              </DialogHeader>

              <DialogFooter className="mt-6 flex items-center justify-end gap-2 border-t border-purple-900/40 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-xl border-purple-500/25 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50 hover:text-white"
                  onClick={() => setPlanToDelete(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={deletingPlan}
                  onClick={() => {
                    if (planToDelete) {
                      deleteSubPlan(planToDelete.id, {
                        onSuccess: () => {
                          toast.success("Subscription plan deleted successfully");
                          setPlanToDelete(null);
                        },
                        onError: (err: Error) => {
                          toast.error(`Delete failed: ${err.message}`);
                        },
                      });
                    }
                  }}
                  className="h-9 rounded-xl bg-linear-to-r from-rose-600 to-pink-600 font-bold text-white shadow-lg shadow-rose-950/50 transition-all hover:opacity-95"
                >
                  {deletingPlan && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Delete Plan
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
