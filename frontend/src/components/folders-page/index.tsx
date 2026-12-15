/* eslint-disable react-hooks/exhaustive-deps */
"use client";

import { useEffect, useMemo, useState } from "react";
import { FolderCard, NewFolderCard } from "./components/folder-card";
import {
  ArrowRight,
  ArrowUpDown,
  BarChart2,
  Calendar,
  Edit2,
  Folder,
  FolderOpen,
  LayoutGrid,
  List as ListIcon,
  Loader2,
  Plus,
  QrCode,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useFolders } from "@/hooks/use-folders";
import { FolderDialog } from "./components/add-update-modal";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  createFolder,
  deleteFolder,
  updateFolder,
} from "@/services/folder.service";
import { useDebounce } from "use-debounce";
import { useRouter } from "next/navigation";
import { BreadcrumbItem, useUIStore } from "@/stores/ui.store";
import { useUserById } from "@/hooks/use-users";
import { Breadcrumbs } from "../bread-crumbs";
import { MobileExpandableCard } from "../mobile-expandable-card";
import { useMounted } from "@/hooks/use-mounted";
import { TFolderDTO } from "@/types/folder";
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

export function FoldersPage({ userId }: { userId?: string }) {
  const { setBreadcrumbs, theme } = useUIStore();
  const mounted = useMounted();
  const isLight = mounted && theme === "light";
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch] = useDebounce(searchQuery, 400);
  const [sortBy, setSortBy] = useState<"newest" | "qrs" | "scans" | "name">("newest");
  const [open, setOpen] = useState(false);
  const [editValues, setEditValues] = useState<{
    name: string;
    id?: string | number;
  } | null>(null);

  const [folderToDelete, setFolderToDelete] = useState<TFolderDTO | null>(null);
  const [expandedMobileFolderId, setExpandedMobileFolderId] = useState<number | null>(null);

  const { data: userDetails } = useUserById(userId, !!userId);
  const { data, isLoading } = useFolders(1, debouncedSearch, userId);
  const queryClient = useQueryClient();
  const router = useRouter();

  const rawFolders = data?.items ?? [];

  // Mutations
  const mutation = useMutation({
    mutationFn: async (payload: { name: string; id?: string | number }) => {
      if (editValues?.id) {
        await updateFolder(editValues.id as number, {
          name: payload.name,
          userId,
        });
      } else {
        await createFolder({ name: payload.name, userId });
      }
    },
    onError: (err: Error) => {
      toast.error(`Error: ${err.message}`);
    },
    onSuccess: () => {
      toast.success(
        editValues ? "Folder updated successfully" : "Folder created successfully",
      );
      setOpen(false);
      setEditValues(null);
      queryClient.invalidateQueries({ queryKey: ["folders"] });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: number) => await deleteFolder(id),
    onSuccess: () => {
      toast.success("Folder deleted successfully");
      setFolderToDelete(null);
      queryClient.invalidateQueries({ queryKey: ["folders"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  useEffect(() => {
    const crumbs: BreadcrumbItem[] = [];
    if (!userId) {
      crumbs.push({ label: "Folders", href: `/admin/folders` });
    } else {
      crumbs.push({ label: "Users", href: `/admin/users` });
      crumbs.push({
        label: userDetails?.name ? `${userDetails.name}'s Folders` : "User Folders",
        href: `/admin/users/${userId}/folders`,
      });
    }
    setBreadcrumbs(crumbs);
  }, [setBreadcrumbs, userId, userDetails]);

  // Aggregate stats
  const totalQRs = useMemo(
    () => rawFolders.reduce((sum, f) => sum + (Number(f.qrCount) || 0), 0),
    [rawFolders],
  );

  const totalScans = useMemo(
    () => rawFolders.reduce((sum, f) => sum + (Number(f.totalScans) || 0), 0),
    [rawFolders],
  );

  // Sorting
  const sortedFolders = useMemo(() => {
    return [...rawFolders].sort((a, b) => {
      if (sortBy === "qrs") return Number(b.qrCount || 0) - Number(a.qrCount || 0);
      if (sortBy === "scans") return Number(b.totalScans || 0) - Number(a.totalScans || 0);
      if (sortBy === "name") return a.name.localeCompare(b.name);
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [rawFolders, sortBy]);

  const handleOpenFolder = (folderName: string) => {
    if (userId) {
      router.push(`/admin/users/${userId}/folders/${folderName}`);
    } else {
      router.push(`/admin/folders/${folderName}`);
    }
  };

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
                <FolderOpen className="h-3.5 w-3.5 text-fuchsia-400" />
                <span>{userId ? "User Workspace" : "Workspace Collections"}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white">
                {userId && userDetails?.name ? (
                  <>
                    Folders for{" "}
                    <span className="bg-linear-to-r from-purple-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                      {userDetails.name}
                    </span>
                  </>
                ) : (
                  <>
                    All{" "}
                    <span className="bg-linear-to-r from-purple-400 via-fuchsia-400 to-indigo-400 bg-clip-text text-transparent">
                      Folders
                    </span>
                  </>
                )}
              </h1>

              <p className="text-sm text-purple-200/70">
                Organize, categorize, and group your dynamic QR codes for easier analytics and campaign management.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setEditValues(null);
                  setOpen(true);
                }}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-5 text-xs font-bold text-white shadow-lg shadow-purple-950/50 transition-all hover:opacity-95 hover:-translate-y-0.5 cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                Create New Folder
              </button>
            </div>
          </div>

          {/* Quick Stats Strip */}
          <div className="relative mt-5 pt-5 border-t border-purple-900/35 grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-xl border border-purple-900/40 bg-[#130b2c]/80 px-3.5 py-2.5">
              <p className="text-[11px] uppercase tracking-wider text-purple-200/60 font-semibold">
                Total Folders
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-white">
                {rawFolders.length.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-purple-900/40 bg-[#130b2c]/80 px-3.5 py-2.5">
              <p className="text-[11px] uppercase tracking-wider text-purple-200/60 font-semibold">
                Contained QR Codes
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-purple-300">
                {totalQRs.toLocaleString()}
              </p>
            </div>

            <div className="rounded-xl border border-purple-900/40 bg-[#130b2c]/80 px-3.5 py-2.5">
              <p className="text-[11px] uppercase tracking-wider text-purple-200/60 font-semibold">
                Total Scans Across Folders
              </p>
              <p className="mt-0.5 text-lg font-bold tabular-nums text-fuchsia-300">
                {totalScans.toLocaleString()}
              </p>
            </div>
          </div>
        </section>

        {/* ================= CONTROLS & FILTER BAR ================= */}
        <section className="flex flex-col gap-3 rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md p-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Search Input */}
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-purple-400/60" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search folders by name..."
              className="h-10 w-full rounded-xl border border-purple-500/25 bg-[#120a2a] pl-10 pr-9 text-xs text-white placeholder:text-purple-300/40 transition focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-300/60 hover:text-purple-200"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Right controls: Sort + View Switcher */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Sort Switcher */}
            <div className="flex items-center gap-1 text-xs text-purple-300/70">
              <span className="hidden sm:inline-flex items-center gap-1 font-medium text-purple-300/60">
                <ArrowUpDown className="h-3 w-3" /> Sort:
              </span>
              <div className="flex items-center gap-1 rounded-xl border border-purple-500/25 bg-[#120a2a] p-1">
                {(
                  [
                    { id: "newest", label: "Newest" },
                    { id: "qrs", label: "QRs" },
                    { id: "scans", label: "Scans" },
                    { id: "name", label: "Name" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setSortBy(opt.id)}
                    className={clsx(
                      "rounded-lg px-2.5 py-1 text-xs font-semibold transition cursor-pointer",
                      sortBy === opt.id
                        ? "bg-purple-600 text-white shadow"
                        : "text-purple-300/70 hover:text-purple-200",
                    )}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* View Switcher: Grid vs List */}
            <div className="flex items-center gap-1 rounded-xl border border-purple-500/25 bg-[#120a2a] p-1">
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                  viewMode === "grid"
                    ? "bg-purple-600 text-white shadow"
                    : "text-purple-300/70 hover:text-purple-200",
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>Grid</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className={clsx(
                  "inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer",
                  viewMode === "list"
                    ? "bg-purple-600 text-white shadow"
                    : "text-purple-300/70 hover:text-purple-200",
                )}
              >
                <ListIcon className="h-3.5 w-3.5" />
                <span>List</span>
              </button>
            </div>
          </div>
        </section>

        {/* Section title count */}
        <div className="flex items-center justify-between px-1">
          <div className="text-xs font-bold uppercase tracking-wider text-purple-300/80">
            All Folders · {sortedFolders.length}
          </div>
        </div>

        {/* ================= CONTENT: GRID / LIST / EMPTY ================= */}
        {isLoading ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center gap-3 rounded-2xl border border-purple-500/20 bg-[#17103a]/50 p-12 text-center">
            <Loader2 className="h-8 w-8 animate-spin text-purple-400" />
            <p className="text-sm font-medium text-purple-200/70">Loading folders...</p>
          </div>
        ) : sortedFolders.length === 0 ? (
          <div className="flex min-h-[320px] flex-col items-center justify-center gap-4 rounded-2xl border border-purple-500/20 bg-[#17103a]/50 p-12 text-center">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-purple-500/30 bg-purple-500/15 text-purple-300 shadow-lg shadow-purple-950/40">
              <FolderOpen className="h-7 w-7 text-fuchsia-400" />
            </div>
            <div className="max-w-md space-y-1">
              <h3 className="text-base font-bold text-white">
                {searchQuery ? "No matching folders found" : "No folders yet"}
              </h3>
              <p className="text-xs text-purple-200/60">
                {searchQuery
                  ? `No folders match "${searchQuery}". Try a different keyword.`
                  : "Create your first folder collection to organize and categorize dynamic QR codes."}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditValues(null);
                setOpen(true);
              }}
              className="inline-flex h-9 items-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-4 text-xs font-bold text-white shadow-lg shadow-purple-950/50 hover:opacity-95 cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create New Folder
            </button>
          </div>
        ) : viewMode === "grid" ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {sortedFolders.map((folder) => (
              <FolderCard
                key={folder.id}
                folder={folder}
                onEdit={(f) => {
                  setEditValues({ name: f.name, id: f.id });
                  setOpen(true);
                }}
                onForward={(f) => handleOpenFolder(f.name)}
                onDelete={(f) => setFolderToDelete(f)}
              />
            ))}
            <NewFolderCard
              onClick={() => {
                setEditValues(null);
                setOpen(true);
              }}
            />
          </div>
        ) : (
          /* ================= RESPONSIVE MOBILE CARDS + DESKTOP LIST / TABLE VIEW ================= */
          <>
            <div className="space-y-3 md:hidden">
              {sortedFolders.map((folder) => {
                const isExpanded = expandedMobileFolderId === folder.id;

                return (
                  <MobileExpandableCard
                    key={folder.id}
                    expanded={isExpanded}
                    onToggle={() =>
                      setExpandedMobileFolderId((prev) =>
                        prev === folder.id ? null : folder.id,
                      )
                    }
                    isLight={isLight}
                    header={
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/15 text-purple-300">
                          <Folder className="h-4 w-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className={clsx("font-bold text-sm truncate", isLight ? "text-slate-900" : "text-white")}>
                            {folder.name}
                          </div>
                          <div className={clsx("text-[11px]", isLight ? "text-slate-500" : "text-purple-300/60")}>
                            {folder.qrCount} QRs • {folder.totalScans} scans
                          </div>
                        </div>
                      </div>
                    }
                    rows={[
                      {
                        label: "QR Codes",
                        value: <span className="font-semibold">{folder.qrCount}</span>,
                      },
                      {
                        label: "Total Scans",
                        value: <span className="font-semibold">{folder.totalScans}</span>,
                      },
                      {
                        label: "Created Date",
                        value: (
                          <span>
                            {new Date(folder.createdAt).toLocaleDateString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        ),
                      },
                      {
                        label: "Actions",
                        value: (
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleOpenFolder(folder.name)}
                              className="inline-flex h-8 items-center gap-1 rounded-lg bg-purple-600 px-3 text-xs font-semibold text-white cursor-pointer"
                            >
                              Open <ArrowRight size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditValues({ name: folder.name, id: folder.id });
                                setOpen(true);
                              }}
                              title="Rename folder"
                              className={clsx(
                                "flex h-8 w-8 items-center justify-center rounded-lg border cursor-pointer",
                                isLight
                                  ? "border-slate-200 bg-white text-slate-700"
                                  : "border-purple-500/20 bg-[#120a2a] text-purple-300",
                              )}
                            >
                              <Edit2 size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setFolderToDelete(folder)}
                              title="Delete folder"
                              className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-[#120a2a] text-rose-400 cursor-pointer"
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

            <div className="hidden md:block overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md shadow-xl shadow-black/40">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[600px] text-left text-xs">
                <thead>
                  <tr className="border-b border-purple-500/15 bg-purple-950/40 text-[11px] font-semibold uppercase tracking-wider text-purple-200/70">
                    <th className="px-5 py-3.5">Folder Name</th>
                    <th className="px-4 py-3.5">QR Codes</th>
                    <th className="px-4 py-3.5">Total Scans</th>
                    <th className="px-4 py-3.5">Created Date</th>
                    <th className="px-5 py-3.5 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-purple-900/30">
                  {sortedFolders.map((folder) => (
                    <tr
                      key={folder.id}
                      onClick={() => handleOpenFolder(folder.name)}
                      className="group transition-colors hover:bg-purple-500/10 cursor-pointer"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3">
                          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/15 text-purple-300">
                            <Folder className="h-4 w-4" />
                          </div>
                          <div>
                            <span className="font-bold text-white transition-colors group-hover:text-purple-300">
                              {folder.name}
                            </span>
                            <div className="text-[11px] text-purple-300/50">
                              ID: #{folder.id}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/20 bg-purple-500/10 px-2.5 py-1 font-semibold text-purple-300">
                          <QrCode className="h-3 w-3 text-purple-400" />
                          {folder.qrCount}
                        </span>
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-500/20 bg-fuchsia-500/10 px-2.5 py-1 font-semibold text-fuchsia-300">
                          <BarChart2 className="h-3 w-3 text-fuchsia-400" />
                          {folder.totalScans}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-purple-200/70">
                        <div className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3 w-3 text-purple-400/60" />
                          <span>
                            {new Date(folder.createdAt).toLocaleDateString(undefined, {
                              year: "numeric",
                              month: "short",
                              day: "numeric",
                            })}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <div
                          className="flex items-center justify-end gap-1.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              setEditValues({ name: folder.name, id: folder.id });
                              setOpen(true);
                            }}
                            title="Rename folder"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-500/20 bg-[#120a2a] text-purple-300/80 transition hover:border-purple-400/40 hover:bg-purple-600/20 hover:text-white cursor-pointer"
                          >
                            <Edit2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => setFolderToDelete(folder)}
                            title="Delete folder"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-[#120a2a] text-rose-400/80 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenFolder(folder.name)}
                            title="Open folder"
                            className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-500/20 bg-[#120a2a] text-purple-300/80 transition hover:border-purple-400/40 hover:bg-purple-600/30 hover:text-white cursor-pointer"
                          >
                            <ArrowRight size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          </>
        )}

        {/* ================= CREATE / EDIT DIALOG ================= */}
        <FolderDialog
          mode={editValues ? "edit" : "create"}
          open={open}
          onOpenChange={setOpen}
          initialName={editValues ? editValues.name : ""}
          loading={mutation.isPending}
          onSubmit={async ({ name }) => {
            mutation.mutate({ name });
          }}
        />

        {/* ================= DELETE CONFIRMATION DIALOG ================= */}
        <Dialog
          open={Boolean(folderToDelete)}
          onOpenChange={(v) => !v && setFolderToDelete(null)}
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
                    Delete Folder
                  </DialogTitle>
                </div>
                <DialogDescription className="text-xs text-purple-200/70 pt-2">
                  Are you sure you want to delete folder{" "}
                  <span className="font-bold text-white">
                    &quot;{folderToDelete?.name}&quot;
                  </span>
                  ? This action cannot be undone.
                </DialogDescription>
              </DialogHeader>

              <DialogFooter className="mt-6 flex items-center justify-end gap-2 border-t border-purple-900/40 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  className="h-9 rounded-xl border-purple-500/25 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50 hover:text-white"
                  onClick={() => setFolderToDelete(null)}
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  disabled={deleteMutation.isPending}
                  onClick={() => {
                    if (folderToDelete) {
                      deleteMutation.mutate(folderToDelete.id);
                    }
                  }}
                  className="h-9 rounded-xl bg-linear-to-r from-rose-600 to-pink-600 font-bold text-white shadow-lg shadow-rose-950/50 transition-all hover:opacity-95"
                >
                  {deleteMutation.isPending && (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  )}
                  Delete
                </Button>
              </DialogFooter>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    </div>
  );
}
