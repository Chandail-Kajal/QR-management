"use client";

import { DashboardView } from "@/components/dashboard/dashboard-view";

export default function DashboardPage() {
  return (
    <div className="-m-6 min-h-[calc(100%+3rem)] bg-linear-to-b from-[#110a28] via-[#0d0822] to-[#090518] p-6 text-slate-100">
      <div className="w-full">
        <DashboardView />
      </div>
    </div>
  );
}
