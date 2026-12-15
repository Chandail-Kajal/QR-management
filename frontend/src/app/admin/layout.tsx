"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { ProtectedRoute } from "@/components/admin/protected-route";
import { Sidebar } from "@/components/admin/sidebar";
import { Topbar } from "@/components/admin/topbar";
import { useUIStore } from "@/stores/ui.store";
import { useMounted } from "@/hooks/use-mounted";
import clsx from "clsx";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const theme = useUIStore((s) => s.theme);
  const mobileSidebarOpen = useUIStore((s) => s.mobileSidebarOpen);
  const closeMobileSidebar = useUIStore((s) => s.closeMobileSidebar);
  const mounted = useMounted();

  useEffect(() => {
    closeMobileSidebar();
  }, [pathname, closeMobileSidebar]);

  const isLight = mounted && theme === "light";

  return (
    <ProtectedRoute>
      <div
        data-theme={isLight ? "light" : "dark"}
        className={clsx(
          "relative flex w-full h-dvh flex-row overflow-hidden transition-colors duration-200",
          isLight
            ? "bg-[#f5f6fc] text-slate-900 [color-scheme:light]"
            : "bg-[#0c081e] text-slate-100 [color-scheme:dark]",
        )}
      >
        {/* Desktop Sidebar */}
        <div
          className={clsx(
            "hidden md:block h-full shrink-0 transition-colors duration-200",
            isLight ? "bg-white border-r border-slate-200" : "bg-[#0c081e]",
          )}
        >
          <Sidebar />
        </div>

        {/* Mobile Drawer Overlay */}
        {mobileSidebarOpen && (
          <div
            onClick={closeMobileSidebar}
            aria-hidden="true"
            className="fixed inset-0 z-40 bg-black/50 backdrop-blur-xs md:hidden"
          />
        )}

        {/* Mobile Slide-Over Sidebar */}
        <div
          className={clsx(
            "fixed inset-y-0 left-0 z-50 h-full w-72 max-w-[85vw] transition-transform duration-300 ease-out md:hidden",
            mobileSidebarOpen ? "translate-x-0" : "-translate-x-full pointer-events-none",
          )}
        >
          <Sidebar isMobileDrawer />
        </div>

        <div
          className={clsx(
            "flex flex-1 min-w-0 h-full flex-col transition-colors duration-200",
            isLight ? "bg-[#f5f6fc]" : "bg-[#0c081e]",
          )}
        >
          <div className="flex flex-row w-full h-16 shrink-0">
            <Topbar />
          </div>
          <div
            className={clsx(
              "flex-1 min-h-0 overflow-hidden transition-colors duration-200",
              isLight ? "bg-[#f5f6fc]" : "bg-[#0c081e]",
            )}
          >
            <main className="h-full overflow-y-auto overflow-x-hidden p-3.5 sm:p-5 lg:p-6">
              {children}
            </main>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
