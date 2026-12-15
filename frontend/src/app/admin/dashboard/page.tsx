"use client";

import { DashboardView } from "@/components/dashboard/dashboard-view";
import { useUIStore } from "@/stores/ui.store";
import { useMounted } from "@/hooks/use-mounted";
import clsx from "clsx";

export default function DashboardPage() {
  const theme = useUIStore((s) => s.theme);
  const mounted = useMounted();
  const isLight = mounted && theme === "light";

  return (
    <div
      className={clsx(
        "-m-3.5 sm:-m-5 lg:-m-6 min-h-[calc(100%+1.75rem)] sm:min-h-[calc(100%+2.5rem)] lg:min-h-[calc(100%+3rem)] p-3.5 sm:p-5 lg:p-6 transition-colors duration-200",
        isLight
          ? "bg-[#f5f6fc] text-slate-900 [color-scheme:light]"
          : "bg-linear-to-b from-[#110a28] via-[#0d0822] to-[#090518] text-slate-100 [color-scheme:dark]",
      )}
    >
      <div className="w-full">
        <DashboardView />
      </div>
    </div>
  );
}
