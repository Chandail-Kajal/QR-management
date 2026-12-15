/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { useEffect, useMemo, useState } from "react";
import { UserDialog } from "./components/add-update-user";
import {
  useCreateUser,
  useDeleteUser,
  useResetPassword,
  useUpdateUser,
  useUsers,
} from "@/hooks/use-users";
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  FolderOpen,
  KeyRound,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Search,
  Trash2,
  User,
  Users,
  X,
} from "lucide-react";
import { useDebounce } from "use-debounce";
import { TUserDTO } from "@/types/user";
import { toast } from "sonner";
import { useRouter } from "next/navigation";
import { ChangePasswordDialog } from "./components/change-password";
import { BreadcrumbItem, useUIStore } from "@/stores/ui.store";
import { Breadcrumbs } from "@/components/bread-crumbs";
import { MobileExpandableCard } from "@/components/mobile-expandable-card";
import { useMounted } from "@/hooks/use-mounted";
import clsx from "clsx";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";

export default function UserManagement() {
  const { setBreadcrumbs, theme } = useUIStore();
  const mounted = useMounted();
  const isLight = mounted && theme === "light";
  const router = useRouter();

  const [open, setOpen] = useState<boolean>(false);
  const [passwordChangeModalOpen, setPasswordChangeModalOpen] = useState<boolean>(false);
  const [search, setSearch] = useState<string>("");
  const [page, setPage] = useState<number>(1);
  const [limit] = useState<number>(10);
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [userToDelete, setUserToDelete] = useState<TUserDTO | null>(null);

  const [debouncedSearch] = useDebounce(search, 400);

  // If status is "all", query without status constraint or pass undefined
  const queryStatus = statusFilter === "all" ? undefined : statusFilter.toUpperCase();

  const { data, isLoading } = useUsers({
    page,
    search: debouncedSearch,
    status: queryStatus,
    limit,
  });

  const {
    mutate: createUser,
    isPending: creatingUser,
  } = useCreateUser();

  const {
    mutate: updateUser,
    isPending: updatingUser,
  } = useUpdateUser();

  const {
    mutate: deleteUser,
    isPending: deletingUser,
  } = useDeleteUser();

  const {
    mutate: resetPassword,
    isPending: resettingPassword,
  } = useResetPassword();

  const [editingUser, setEditingUser] = useState<TUserDTO | null>(null);
  const [userPasswordResetId, setUserPasswordResetId] = useState<number | undefined>(undefined);
  const [expandedMobileUserId, setExpandedMobileUserId] = useState<number | null>(null);

  useEffect(() => {
    const crumbs: BreadcrumbItem[] = [
      { label: "Users", href: "/admin/users" },
    ];
    setBreadcrumbs(crumbs);
  }, [setBreadcrumbs]);

  const rawUsers = data?.items ?? [];

  const paginationInfo = {
    page,
    limit,
    totalItems: data?.pagination?.totalItems ?? rawUsers.length,
    totalPages: data?.pagination?.totalPages ?? 1,
  };

  // Quick stats calculations
  const activeCount = useMemo(
    () => rawUsers.filter((u) => u.status === "ACTIVE").length,
    [rawUsers],
  );
  const inactiveCount = useMemo(
    () => rawUsers.filter((u) => u.status === "INACTIVE").length,
    [rawUsers],
  );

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
        <section className="relative overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-4 sm:p-6">
          <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -left-20 -bottom-24 h-56 w-56 rounded-full bg-indigo-600/20 blur-3xl" />

          <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-purple-500/30 bg-purple-500/15 px-3 py-1 text-xs font-medium text-purple-300">
                <Users className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                <span>Administration</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                User{" "}
                <span className="bg-linear-to-r from-purple-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                  Management
                </span>
              </h1>

              <p className="text-sm text-purple-200/70">
                Manage team members, permissions, password credentials, and user-assigned QR code folders.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditingUser(null);
                  setOpen(true);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-5 text-xs font-bold text-white shadow-lg shadow-purple-950/50 transition-all hover:opacity-95 hover:-translate-y-0.5 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Add New User
              </button>
            </div>
          </div>

          {/* Quick Stats Strip */}
          <div className="relative mt-5 pt-5 border-t border-purple-900/35 grid grid-cols-1 sm:grid-cols-3 gap-3">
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
              <p className="text-[11px] uppercase tracking-wider text-purple-200/60 font-semibold">
                Total Users
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-white">
                {paginationInfo.totalItems.toLocaleString()}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("active")}
              className={clsx(
                "rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer",
                statusFilter === "active"
                  ? "border-emerald-500/50 bg-emerald-500/20"
                  : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3a]",
              )}
            >
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-emerald-400" />
                <p className="text-[11px] uppercase tracking-wider text-emerald-300 font-semibold">
                  Active Accounts
                </p>
              </div>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-emerald-300">
                {activeCount.toLocaleString()}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setStatusFilter("inactive")}
              className={clsx(
                "rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer",
                statusFilter === "inactive"
                  ? "border-rose-500/50 bg-rose-500/20"
                  : "border-purple-900/40 bg-[#130b2c]/80 hover:border-purple-500/40 hover:bg-[#1a0f3a]",
              )}
            >
              <div className="flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-rose-400" />
                <p className="text-[11px] uppercase tracking-wider text-rose-300 font-semibold">
                  Inactive Accounts
                </p>
              </div>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-rose-300">
                {inactiveCount.toLocaleString()}
              </p>
            </button>
          </div>
        </section>

        {/* ================= CONTROLS & SEARCH BAR ================= */}
        <section className="flex flex-col gap-3 rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-md">
            <Search className={clsx("absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4", isLight ? "text-black" : "text-white")} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search users by name or email..."
              className={clsx(
                "h-10 w-full rounded-xl border pl-10 pr-9 text-xs transition focus:outline-none focus:ring-1 focus:ring-purple-400",
                isLight
                  ? "border-slate-200 bg-white text-slate-900 placeholder:text-slate-400 focus:border-purple-400"
                  : "border-purple-500/25 bg-[#120a2a] text-white placeholder:text-purple-300/40 focus:border-purple-400",
              )}
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                className={clsx(
                  "absolute right-3 top-1/2 -translate-y-1/2 transition cursor-pointer",
                  isLight ? "text-slate-400 hover:text-black" : "text-purple-300/60 hover:text-purple-200",
                )}
              >
                <X className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1 rounded-xl border border-purple-500/25 bg-[#120a2a] p-1">
            {[
              { id: "all", label: "All Users" },
              { id: "active", label: "Active" },
              { id: "inactive", label: "Inactive" },
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setStatusFilter(tab.id)}
                className={clsx(
                  "rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                  statusFilter === tab.id
                    ? "bg-purple-600 text-white shadow"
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
          <div className="text-xs font-bold uppercase tracking-wider text-purple-300/80">
            All Users · {paginationInfo.totalItems}
          </div>
        </div>

        {/* ================= USERS TABLE ================= */}
        {isLoading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-purple-500/20 bg-[#17103a]/50 p-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
            <p className="text-sm font-medium text-purple-200/70">Loading users...</p>
          </div>
        ) : rawUsers.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-2xl border border-purple-500/20 bg-[#17103a]/50 p-12 text-center">
            <div className={clsx("flex h-14 w-14 items-center justify-center rounded-2xl border shadow-lg", isLight ? "border-slate-200 bg-slate-100 text-black" : "border-purple-500/30 bg-purple-500/15 text-white shadow-purple-950/40")}>
              <User className={clsx("h-7 w-7", isLight ? "text-black" : "text-white")} />
            </div>
            <div className="max-w-md space-y-1">
              <h3 className="text-base font-bold text-white">
                {search ? "No matching users found" : "No users created yet"}
              </h3>
              <p className="text-xs text-purple-200/60">
                {search
                  ? `No user accounts matched "${search}". Try another query.`
                  : "Create your first user account to start collaborating."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingUser(null);
                setOpen(true);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-4 text-xs font-bold text-white shadow-lg shadow-purple-950/50 hover:opacity-95 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Add User
            </button>
          </div>
        ) : (
          <div className="space-y-3 md:space-y-0 md:overflow-hidden md:rounded-2xl md:border md:border-purple-500/20 md:bg-[#17103a]/75 md:backdrop-blur-md md:shadow-xl md:shadow-black/40">
            {/* Mobile Tap-to-Expand User Cards (< md) */}
            <div className="space-y-3 md:hidden">
              {rawUsers.map((user) => {
                const isActive = user.status === "ACTIVE";
                const isExpanded = expandedMobileUserId === user.id;

                return (
                  <MobileExpandableCard
                    key={user.id}
                    expanded={isExpanded}
                    onToggle={() =>
                      setExpandedMobileUserId((prev) =>
                        prev === user.id ? null : user.id,
                      )
                    }
                    isLight={isLight}
                    header={
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/20 text-xs font-bold text-purple-200">
                          {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={clsx(
                                "text-sm font-bold truncate",
                                isLight ? "text-slate-900" : "text-white",
                              )}
                            >
                              {user.name}
                            </span>
                            <span
                              className={clsx(
                                "h-2 w-2 rounded-full shrink-0",
                                isActive ? "bg-emerald-400" : "bg-rose-400",
                              )}
                            />
                          </div>
                          <div
                            className={clsx(
                              "text-[11px] truncate",
                              isLight ? "text-slate-500" : "text-purple-300/60",
                            )}
                          >
                            ID #{user.id} • {user.email}
                          </div>
                        </div>
                      </div>
                    }
                    rows={[
                      {
                        label: "Email",
                        value: (
                          <div className="inline-flex items-center gap-1.5 break-all">
                            <Mail
                              className={clsx(
                                "h-3.5 w-3.5 shrink-0",
                                isLight ? "text-black" : "text-white",
                              )}
                            />
                            <span>{user.email}</span>
                          </div>
                        ),
                      },
                      {
                        label: "Status",
                        value: (
                          <span
                            className={clsx(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold",
                              isActive
                                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                                : "border-rose-500/30 bg-rose-500/15 text-rose-300",
                            )}
                          >
                            <span
                              className={clsx(
                                "h-1.5 w-1.5 rounded-full",
                                isActive ? "bg-emerald-400" : "bg-rose-400",
                              )}
                            />
                            {user.status}
                          </span>
                        ),
                      },
                      {
                        label: "Joined",
                        value: (
                          <div className="inline-flex items-center gap-1.5">
                            <Calendar
                              className={clsx(
                                "h-3 w-3",
                                isLight ? "text-black" : "text-white",
                              )}
                            />
                            <span>
                              {new Date(user.createdAt).toLocaleDateString(
                                undefined,
                                {
                                  year: "numeric",
                                  month: "short",
                                  day: "numeric",
                                },
                              )}
                            </span>
                          </div>
                        ),
                      },
                      {
                        label: "Actions",
                        value: (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                router.push(`/admin/users/${user.id}/folders`)
                              }
                              className={clsx(
                                "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-purple-300"
                                  : "border-purple-500/25 bg-[#120a2a] text-purple-300 hover:text-white",
                              )}
                            >
                              <FolderOpen size={13} />
                              Folders
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setUserPasswordResetId(user.id);
                                setPasswordChangeModalOpen(true);
                              }}
                              title="Reset Password"
                              className={clsx(
                                "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-amber-400"
                                  : "border-amber-500/25 bg-[#120a2a] text-amber-300",
                              )}
                            >
                              <KeyRound size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUser(user);
                                setOpen(true);
                              }}
                              title="Edit User"
                              className={clsx(
                                "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-purple-300"
                                  : "border-purple-500/25 bg-[#120a2a] text-purple-300",
                              )}
                            >
                              <Pencil size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setUserToDelete(user)}
                              title="Delete User"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-[#120a2a] text-rose-400 transition hover:bg-rose-500/20 cursor-pointer"
                            >
                              <Trash2 size={13} />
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
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full min-w-[680px] text-left text-xs">
                <thead>
                  <tr className="border-b border-purple-500/15 bg-purple-950/40 text-[11px] font-semibold uppercase tracking-wider text-purple-200/70">
                    <th className="px-5 py-3.5">User</th>
                    <th className="px-4 py-3.5">Email</th>
                    <th className="px-4 py-3.5">Status</th>
                    <th className="px-4 py-3.5">Joined</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-900/30">
                  {rawUsers.map((user) => {
                    const isActive = user.status === "ACTIVE";
                    return (
                      <tr
                        key={user.id}
                        className="group transition-colors hover:bg-purple-500/10"
                      >
                        <td className="px-5 py-3.5">
                          <div className="flex items-center gap-3">
                            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/20 text-xs font-bold text-purple-200 shadow-sm">
                              {user.name ? user.name.charAt(0).toUpperCase() : "U"}
                            </div>
                            <div>
                              <span className="font-bold text-white transition-colors group-hover:text-purple-300">
                                {user.name}
                              </span>
                              <div className="text-[11px] text-purple-300/50">
                                User ID: #{user.id}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3.5 text-purple-200/80">
                          <div className="inline-flex items-center gap-1.5">
                            <Mail className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                            <span>{user.email}</span>
                          </div>
                        </td>

                        <td className="px-4 py-3.5">
                          <span
                            className={clsx(
                              "inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold",
                              isActive
                                ? "border-emerald-500/30 bg-emerald-500/15 text-emerald-300"
                                : "border-rose-500/30 bg-rose-500/15 text-rose-300",
                            )}
                          >
                            <span
                              className={clsx(
                                "h-1.5 w-1.5 rounded-full",
                                isActive ? "bg-emerald-400" : "bg-rose-400",
                              )}
                            />
                            {user.status}
                          </span>
                        </td>

                        <td className="px-4 py-3.5 text-purple-200/70">
                          <div className="inline-flex items-center gap-1.5">
                            <Calendar className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                            <span>
                              {new Date(user.createdAt).toLocaleDateString(undefined, {
                                year: "numeric",
                                month: "short",
                                day: "numeric",
                              })}
                            </span>
                          </div>
                        </td>

                        <td className="px-5 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            {/* View Folders button */}
                            <button
                              type="button"
                              onClick={() => router.push(`/admin/users/${user.id}/folders`)}
                              title="View User's Folders"
                              className={clsx(
                                "flex h-8 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-semibold transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100 shadow-xs"
                                  : "border-purple-500/25 bg-[#120a2a] text-purple-300 hover:border-purple-400/40 hover:bg-purple-600/30 hover:text-white",
                              )}
                            >
                              <FolderOpen size={13} className={clsx(isLight ? "text-black" : "text-white")} />
                              <span className="hidden sm:inline">Folders</span>
                            </button>

                            {/* Reset Password */}
                            <button
                              type="button"
                              onClick={() => {
                                setUserPasswordResetId(user.id);
                                setPasswordChangeModalOpen(true);
                              }}
                              title="Reset Password"
                              className={clsx(
                                "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-amber-400 hover:bg-amber-50 shadow-xs"
                                  : "border-amber-500/25 bg-[#120a2a] text-amber-300 hover:border-amber-400/50 hover:bg-amber-500/20 hover:text-amber-200",
                              )}
                            >
                              <KeyRound size={13} className={clsx(isLight ? "text-black" : "text-white")} />
                            </button>

                            {/* Edit User */}
                            <button
                              type="button"
                              onClick={() => {
                                setEditingUser(user);
                                setOpen(true);
                              }}
                              title="Edit User"
                              className={clsx(
                                "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100 shadow-xs"
                                  : "border-purple-500/25 bg-[#120a2a] text-purple-300 hover:border-purple-400/50 hover:bg-purple-600/20 hover:text-white",
                              )}
                            >
                              <Pencil size={13} className={clsx(isLight ? "text-black" : "text-white")} />
                            </button>

                            {/* Delete User */}
                            <button
                              type="button"
                              onClick={() => setUserToDelete(user)}
                              title="Delete User"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-[#120a2a] text-rose-400 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination footer */}
            {paginationInfo.totalPages > 1 && (
              <div className="flex items-center justify-between border-t border-purple-900/40 bg-purple-950/20 px-5 py-3 text-xs">
                <span className="text-purple-300/70">
                  Page <strong className="text-white">{page}</strong> of{" "}
                  <strong className="text-white">{paginationInfo.totalPages}</strong>
                </span>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    className={clsx(
                      "flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer",
                      isLight
                        ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100"
                        : "border-purple-500/20 bg-[#120a2a] text-purple-200 hover:border-purple-400/40 hover:bg-purple-900/40",
                    )}
                  >
                    <ChevronLeft size={13} className={clsx(isLight ? "text-black" : "text-white")} /> Prev
                  </button>
                  <button
                    type="button"
                    disabled={page >= paginationInfo.totalPages}
                    onClick={() => setPage((p) => p + 1)}
                    className={clsx(
                      "flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs transition disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer",
                      isLight
                        ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100"
                        : "border-purple-500/20 bg-[#120a2a] text-purple-200 hover:border-purple-400/40 hover:bg-purple-900/40",
                    )}
                  >
                    Next <ChevronRight size={13} className={clsx(isLight ? "text-black" : "text-white")} />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ================= USER CREATE / EDIT DIALOG ================= */}
        <UserDialog
          open={open}
          onOpenChange={(isOpen) => {
            setOpen(isOpen);
            if (!isOpen) setEditingUser(null);
          }}
          mode={editingUser ? "edit" : "create"}
          initialValues={
            editingUser
              ? {
                  email: editingUser.email,
                  name: editingUser.name,
                  status: editingUser.status,
                }
              : undefined
          }
          loading={creatingUser || updatingUser}
          onSubmit={async (values) => {
            if (editingUser) {
              updateUser(
                {
                  id: editingUser.id,
                  data: {
                    name: values.name,
                    email: values.email,
                    status: values.status,
                  },
                },
                {
                  onSuccess: () => {
                    toast.success("User updated successfully");
                    setOpen(false);
                    setEditingUser(null);
                  },
                  onError: (err: Error) => {
                    toast.error(`Update failed: ${err.message}`);
                  },
                },
              );
            } else {
              createUser(
                {
                  name: values.name,
                  email: values.email,
                  password: values.password as string,
                  status: values.status,
                },
                {
                  onSuccess: () => {
                    toast.success("User created successfully");
                    setOpen(false);
                  },
                  onError: (err: Error) => {
                    toast.error(`Creation failed: ${err.message}`);
                  },
                },
              );
            }
          }}
        />

        {/* ================= CHANGE PASSWORD DIALOG ================= */}
        <ChangePasswordDialog
          open={passwordChangeModalOpen}
          onOpenChange={(isOpen) => {
            setPasswordChangeModalOpen(isOpen);
            if (!isOpen) setUserPasswordResetId(undefined);
          }}
          loading={resettingPassword}
          onSubmit={async (values) => {
            if (userPasswordResetId) {
              resetPassword(
                { id: userPasswordResetId, password: values.password },
                {
                  onSuccess: () => {
                    toast.success("Password changed successfully");
                    setPasswordChangeModalOpen(false);
                    setUserPasswordResetId(undefined);
                  },
                  onError: (err: Error) => {
                    toast.error(`Failed to change password: ${err.message}`);
                  },
                },
              );
            }
          }}
        />

        {/* ================= DELETE USER CONFIRMATION ================= */}
        <Dialog
          open={Boolean(userToDelete)}
          onOpenChange={(v) => !v && setUserToDelete(null)}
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
                    Delete User Account
                  </DialogTitle>
                </div>
                <DialogDescription className="text-xs text-purple-200/70 pt-2">
                  Are you sure you want to delete user{" "}
                  <span className="font-bold text-white">
                    &quot;{userToDelete?.name}&quot;
                  </span>{" "}
                  ({userToDelete?.email})? All associated access will be revoked.
                </DialogDescription>
              </DialogHeader>

              <DialogFooter className="mt-6 flex items-center justify-end gap-2 border-t border-purple-900/40 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-xl border-purple-500/25 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50 hover:text-white"
                  onClick={() => setUserToDelete(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={deletingUser}
                  onClick={() => {
                    if (userToDelete) {
                      deleteUser(userToDelete.id, {
                        onSuccess: () => {
                          toast.success("User deleted successfully");
                          setUserToDelete(null);
                        },
                        onError: (err: Error) => {
                          toast.error(`Delete failed: ${err.message}`);
                        },
                      });
                    }
                  }}
                  className="h-9 rounded-xl bg-linear-to-r from-rose-600 to-pink-600 font-bold text-white shadow-lg shadow-rose-950/50 transition-all hover:opacity-95"
                >
                  {deletingUser && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Delete User
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
