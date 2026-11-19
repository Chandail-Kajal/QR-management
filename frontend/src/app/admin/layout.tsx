"use client";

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
  const theme = useUIStore((s) => s.theme);
  const mounted = useMounted();

  const isLight = mounted && theme === "light";

  return (
    <ProtectedRoute>
      <div
        data-theme={isLight ? "light" : "dark"}
        className={clsx(
          "flex w-full h-screen flex-row overflow-hidden transition-colors duration-200",
          isLight
            ? "bg-[#f5f6fc] text-slate-900 [color-scheme:light]"
            : "bg-[#0c081e] text-slate-100 [color-scheme:dark]",
        )}
      >
        <div
          className={clsx(
            "h-full shrink-0 transition-colors duration-200",
            isLight ? "bg-white border-r border-slate-200" : "bg-[#0c081e]",
          )}
        >
          <Sidebar />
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
            <main className="h-full overflow-y-auto p-6">{children}</main>
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
