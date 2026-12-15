"use client";

import { ChevronDown, ChevronRight, Sparkles, ShieldCheck, Moon, Sun, X } from "lucide-react";
import { usePathname, useRouter } from "next/navigation";
import clsx from "clsx";
import { Role } from "@/lib/roles";
import { useState } from "react";
import { useUIStore } from "@/stores/ui.store";
import { useAuthStore } from "@/stores/auth.store";
import { navigations, NavItem } from "@/lib/navigations";
import { useMounted } from "@/hooks/use-mounted";

function isItemActive(item: NavItem, pathname: string): boolean {
  if (item.href) {
    if (pathname === item.href || pathname.startsWith(item.href + "/")) {
      return true;
    }
  }
  return item.children?.some((child) => isItemActive(child, pathname)) ?? false;
}

function hasAccess(item: NavItem, role: Role) {
  return item.access.includes(role);
}

interface SidebarItemProps {
  item: NavItem;
  collapsed: boolean;
  pathname: string;
  role: Role;
  level?: number;
  isLight?: boolean;
  onNavigate?: () => void;
}

function SidebarItem({
  item,
  collapsed,
  pathname,
  role,
  level = 0,
  isLight = false,
  onNavigate,
}: SidebarItemProps) {
  const router = useRouter();
  const active = isItemActive(item, pathname);
  const [open, setOpen] = useState(active);

  if (!hasAccess(item, role)) return null;

  const hasChildren = !!item.children?.length;
  const Icon = item.icon;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          if (hasChildren) {
            setOpen((o) => !o);
          } else if (item.href) {
            router.push(item.href);
            onNavigate?.();
          }
        }}
        title={collapsed ? item.label : undefined}
        className={clsx(
          "group relative flex w-full items-center rounded-xl py-2.5 text-sm transition-all duration-200 cursor-pointer",
          active
            ? "bg-linear-to-r from-purple-600 to-indigo-600 text-white font-semibold shadow-lg shadow-purple-950/40"
            : isLight
              ? "text-slate-600 hover:text-purple-700 hover:bg-purple-50/80 border border-transparent hover:border-purple-200"
              : "text-purple-200/75 hover:text-white hover:bg-[#1a113a]/70 border border-transparent hover:border-purple-500/30",
          collapsed ? "justify-center px-2" : "gap-3 px-3.5",
        )}
        style={{
          paddingLeft: collapsed ? undefined : 14 + level * 16,
        }}
      >
        {Icon ? (
          <Icon
            size={18}
            className={clsx(
              "shrink-0 transition-colors duration-200",
              active
                ? "text-white"
                : isLight
                  ? "text-black"
                  : "text-white",
            )}
          />
        ) : level > 0 ? (
          <span
            className={clsx(
              "h-1.5 w-1.5 rounded-full shrink-0",
              active ? "bg-white" : isLight ? "bg-black" : "bg-white",
            )}
          />
        ) : null}

        {!collapsed && (
          <>
            <span className="flex-1 text-left truncate">{item.label}</span>
            {hasChildren &&
              (open ? (
                <ChevronDown
                  size={15}
                  className={active ? "text-white" : isLight ? "text-black" : "text-white"}
                />
              ) : (
                <ChevronRight
                  size={15}
                  className={active ? "text-white" : isLight ? "text-black" : "text-white"}
                />
              ))}
          </>
        )}
      </button>

      {!collapsed &&
        hasChildren &&
        open &&
        item.children!.map((child) => (
          <SidebarItem
            key={child.id}
            item={child}
            pathname={pathname}
            collapsed={collapsed}
            role={role}
            level={level + 1}
            isLight={isLight}
            onNavigate={onNavigate}
          />
        ))}
    </>
  );
}

export function Sidebar({ isMobileDrawer = false }: { isMobileDrawer?: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const sidebar = useUIStore((s) => s.sidebar);
  const closeMobileSidebar = useUIStore((s) => s.closeMobileSidebar);
  const theme = useUIStore((s) => s.theme);
  const toggleTheme = useUIStore((s) => s.toggleTheme);
  const { user, subscription } = useAuthStore();
  const role = user?.role;

  const mounted = useMounted();

  if (!isMobileDrawer && sidebar === "closed") {
    return null;
  }

  const isLight = mounted && theme === "light";
  const collapsed = isMobileDrawer ? false : sidebar === "compact";
  const isAdmin = role === "ADMIN";
  const handleCloseMobile = isMobileDrawer ? closeMobileSidebar : undefined;

  return (
    <aside
      className={clsx(
        "relative flex h-full flex-col overflow-hidden transition-all duration-300 select-none",
        isLight
          ? "bg-white border-r border-slate-200 text-slate-800 shadow-xs [color-scheme:light]"
          : "bg-linear-to-b from-[#130b2e] via-[#0e0824] to-[#080416] border-r border-purple-900/35 text-slate-100 [color-scheme:dark]",
        isMobileDrawer ? "w-full shadow-2xl" : collapsed ? "w-20" : "w-64",
      )}
    >
      {/* Subtle Ambient Glow (Dark Mode only) */}
      {!isLight && (
        <>
          <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-purple-600/20 blur-3xl" />
          <div className="pointer-events-none absolute -right-16 bottom-12 h-48 w-48 rounded-full bg-indigo-600/15 blur-3xl" />
        </>
      )}

      {/* Brand Header */}
      <div
        className={clsx(
          "relative flex h-16 shrink-0 items-center justify-between px-4 transition-colors",
          isLight
            ? "border-b border-slate-200 bg-white"
            : "border-b border-purple-900/35 bg-[#12092b]/60",
        )}
      >
        <button
          type="button"
          onClick={() => {
            router.push("/admin/dashboard");
            handleCloseMobile?.();
          }}
          className={clsx(
            "flex flex-1 min-w-0 items-center text-left cursor-pointer",
            collapsed ? "justify-center" : "gap-3",
          )}
        >
          <div className="h-9 w-9 bg-linear-to-br from-purple-600 via-fuchsia-500 to-indigo-500 rounded-lg flex items-center justify-center font-bold text-base text-white shadow-lg shadow-purple-950/40 shrink-0">
            QR
          </div>

          {!collapsed && (
            <div className="flex flex-col text-left min-w-0">
              <span
                className={clsx(
                  "font-bold text-base tracking-tight leading-tight",
                  isLight ? "text-slate-900" : "text-white",
                )}
              >
                Smart{" "}
                <span className="bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500 bg-clip-text text-transparent">
                  QR
                </span>
              </span>
              <span
                className={clsx(
                  "text-[10px] font-semibold uppercase tracking-widest",
                  isLight ? "text-purple-600" : "text-purple-300/60",
                )}
              >
                {isAdmin ? "Admin Portal" : "Workspace"}
              </span>
            </div>
          )}
        </button>

        {isMobileDrawer && (
          <button
            type="button"
            onClick={closeMobileSidebar}
            aria-label="Close navigation menu"
            className={clsx(
              "flex h-8 w-8 items-center justify-center rounded-lg border transition cursor-pointer shrink-0",
              isLight
                ? "border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200"
                : "border-purple-900/50 bg-[#1a113a] text-purple-200 hover:text-white",
            )}
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Navigation */}
      <nav className="relative flex-1 min-h-0 overflow-y-auto px-3 py-4 space-y-1.5">
        {!collapsed && (
          <p
            className={clsx(
              "px-3 pb-1.5 text-[10px] font-semibold uppercase tracking-widest",
              isLight ? "text-slate-400" : "text-purple-300/40",
            )}
          >
            Navigation
          </p>
        )}
        {navigations.map((item) => (
          <SidebarItem
            key={item.id}
            item={item}
            collapsed={collapsed}
            pathname={pathname}
            role={role as Role}
            isLight={isLight}
            onNavigate={handleCloseMobile}
          />
        ))}
      </nav>

      {/* Bottom Account & Quick Theme Switcher Card */}
      {!collapsed && (
        <div
          className={clsx(
            "relative shrink-0 p-3 border-t",
            isLight
              ? "bg-slate-50/80 border-slate-200"
              : "bg-[#0c071d] border-purple-900/35",
          )}
        >
          {/* Quick Theme Switcher Bar */}
          <div className="flex items-center justify-between mb-2.5 px-1 text-xs">
            <span
              className={clsx(
                "font-bold text-[11px] uppercase tracking-wider",
                isLight ? "text-slate-500" : "text-purple-300/60",
              )}
            >
              Theme
            </span>
            <div
              className={clsx(
                "inline-flex items-center rounded-lg p-0.5 border",
                isLight
                  ? "bg-white border-slate-200"
                  : "bg-[#140b30] border-purple-900/40",
              )}
            >
              <button
                type="button"
                onClick={() => theme !== "light" && toggleTheme()}
                className={clsx(
                  "flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold transition-all cursor-pointer",
                  isLight
                    ? "bg-purple-600 text-white shadow-xs"
                    : "text-purple-300/60 hover:text-purple-200",
                )}
              >
                <Sun size={11} /> Light
              </button>
              <button
                type="button"
                onClick={() => theme !== "dark" && toggleTheme()}
                className={clsx(
                  "flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-bold transition-all cursor-pointer",
                  !isLight
                    ? "bg-purple-600 text-white shadow-xs"
                    : "text-slate-500 hover:text-slate-800",
                )}
              >
                <Moon size={11} /> Dark
              </button>
            </div>
          </div>

          <div
            className={clsx(
              "relative overflow-hidden rounded-2xl p-3.5 shadow-sm transition-all",
              isLight
                ? "border border-purple-200 bg-white"
                : "border border-purple-500/30 bg-linear-to-br from-[#1a103c] via-[#140b32] to-[#0f0826] shadow-black/40",
            )}
          >
            <div className="absolute inset-x-0 top-0 h-0.5 bg-linear-to-r from-purple-600 via-fuchsia-500 to-indigo-500" />
            <div className="flex items-center gap-2.5 mb-3">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-purple-600 to-indigo-600 text-white shadow-md shadow-purple-950/50 shrink-0">
                {isAdmin ? <ShieldCheck size={15} /> : <Sparkles size={15} />}
              </div>
              <div className="min-w-0">
                <p
                  className={clsx(
                    "text-xs font-semibold truncate",
                    isLight ? "text-slate-900" : "text-white",
                  )}
                >
                  {isAdmin
                    ? "Administrator"
                    : subscription?.name ?? "Standard Plan"}
                </p>
                <p
                  className={clsx(
                    "text-[11px] truncate",
                    isLight ? "text-slate-500" : "text-purple-200/60",
                  )}
                >
                  {isAdmin
                    ? "Full workspace access"
                    : subscription?.subscriptionStatus ?? "Active"}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                router.push(isAdmin ? "/admin/sub-plans" : "/admin/folders");
                handleCloseMobile?.();
              }}
              className="w-full rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-3 py-2 text-xs font-semibold text-white shadow-md shadow-purple-950/40 transition hover:opacity-95 cursor-pointer"
            >
              {isAdmin ? "Manage Plans" : "View Folders"}
            </button>
          </div>
        </div>
      )}
    </aside>
  );
}
