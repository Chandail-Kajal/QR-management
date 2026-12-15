"use client";

import { useRouter } from "next/navigation";
import { useAuthStore } from "@/stores/auth.store";
import { useUIStore } from "@/stores/ui.store";
import { useMounted } from "@/hooks/use-mounted";
import { LogOut, Menu, Moon, Shield, Sparkles, Sun } from "lucide-react";
import clsx from "clsx";

export function Topbar() {
  const router = useRouter();
  const { user, subscription, logout } = useAuthStore();
  const { breadcrumbs, sidebar, setSidebar, toggleMobileSidebar, theme, toggleTheme } = useUIStore();
  const mounted = useMounted();

  async function handleLogout() {
    logout();
    router.push("/login");
  }

  function toggleSidebar() {
    setSidebar(sidebar === "open" ? "compact" : "open");
  }

  const isLight = mounted && theme === "light";

  const initials = (user?.name ?? "U")
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  const isAdmin = user?.role === "ADMIN";

  return (
    <header
      className={clsx(
        "flex h-16 w-full items-center justify-between gap-2 px-3 sm:px-5 backdrop-blur-md transition-colors duration-200",
        isLight
          ? "border-b border-slate-200 bg-white/95 text-slate-800 shadow-xs"
          : "border-b border-purple-900/35 bg-[#0f0825]/90 text-slate-100",
      )}
    >
      <div className="flex items-center gap-2.5 sm:gap-3.5 min-w-0">
        {/* Mobile Drawer Toggle */}
        <button
          type="button"
          onClick={toggleMobileSidebar}
          aria-label="Open navigation menu"
          className={clsx(
            "flex md:hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer",
            isLight
              ? "border-slate-200 bg-slate-100 text-slate-700 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700"
              : "border-purple-900/40 bg-[#160d36]/70 text-purple-200 hover:border-purple-500/40 hover:bg-[#20134d] hover:text-white",
          )}
        >
          <Menu className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
        </button>

        {/* Desktop Sidebar Collapse Toggle */}
        <button
          type="button"
          onClick={toggleSidebar}
          aria-label="Toggle sidebar"
          className={clsx(
            "hidden md:flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition cursor-pointer",
            isLight
              ? "border-slate-200 bg-slate-100 text-slate-700 hover:border-purple-300 hover:bg-purple-50 hover:text-purple-700"
              : "border-purple-900/40 bg-[#160d36]/70 text-purple-200 hover:border-purple-500/40 hover:bg-[#20134d] hover:text-white",
          )}
        >
          <Menu className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
          <span className="h-2 w-2 rounded-full bg-linear-to-r from-purple-400 via-fuchsia-400 to-indigo-400 shrink-0" />
          <span
            className={clsx(
              "text-sm sm:text-base font-bold tracking-tight truncate",
              isLight ? "text-slate-900" : "text-white",
            )}
          >
            {breadcrumbs?.[0]?.label ?? "Dashboard"}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
        {/* Theme Toggle Button (Dark / Light) */}
        <button
          type="button"
          onClick={toggleTheme}
          title={isLight ? "Switch to Midnight Purple (Dark Mode)" : "Switch to Crisp Light Mode"}
          aria-label="Toggle color theme"
          className={clsx(
            "relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer group",
            isLight
              ? "border-slate-200 bg-slate-100 text-black hover:border-purple-300 hover:bg-purple-50"
              : "border-purple-900/40 bg-[#160d36]/70 text-white hover:border-purple-500/40 hover:bg-[#20134d]",
          )}
        >
          {isLight ? (
            <Moon className="h-4 w-4 text-black transition-transform duration-300 group-hover:-rotate-12" />
          ) : (
            <Sun className="h-4 w-4 text-white transition-transform duration-300 group-hover:rotate-45" />
          )}
        </button>

        {/* Role / Plan Badge */}
        <div
          className={clsx(
            "hidden sm:flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold",
            isLight
              ? "border-purple-200 bg-purple-50 text-slate-800"
              : "border-purple-500/30 bg-purple-500/15 text-purple-300",
          )}
        >
          {isAdmin ? (
            <>
              <Shield className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
              <span>Admin</span>
            </>
          ) : (
            <>
              <Sparkles className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
              <span>{subscription?.name ?? "Standard"}</span>
            </>
          )}
        </div>

        {/* User Profile */}
        <div
          className={clsx(
            "flex items-center gap-2.5 rounded-xl border p-1 md:pl-1.5 md:pr-3.5 md:py-1",
            isLight
              ? "border-slate-200 bg-slate-50"
              : "border-purple-900/40 bg-[#160d36]/70",
          )}
        >
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-linear-to-br from-purple-600 via-fuchsia-500 to-indigo-500 text-xs font-bold text-white shadow-sm">
            {initials}
          </div>

          <div className="hidden md:block leading-tight">
            <div
              className={clsx(
                "max-w-36 truncate text-xs font-semibold",
                isLight ? "text-slate-900" : "text-white",
              )}
            >
              {user?.name ?? "User"}
            </div>
            <div
              className={clsx(
                "text-[11px] truncate max-w-36",
                isLight ? "text-slate-500" : "text-purple-200/60",
              )}
            >
              {user?.email ?? user?.role}
            </div>
          </div>
        </div>

        {/* Sign Out */}
        <button
          type="button"
          onClick={handleLogout}
          aria-label="Sign Out"
          className={clsx(
            "flex h-9 items-center gap-2 rounded-xl border px-2.5 sm:px-3.5 text-xs font-semibold transition cursor-pointer",
            isLight
              ? "border-slate-200 bg-slate-100 text-slate-700 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
              : "border-purple-900/40 bg-[#160d36]/70 text-purple-200 hover:border-purple-500/40 hover:bg-[#20134d] hover:text-white",
          )}
        >
          <LogOut className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}
