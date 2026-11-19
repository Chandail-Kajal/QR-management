"use client";

import { useUIStore } from "@/stores/ui.store";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";

export const Breadcrumbs = ({
  variant = "light",
}: {
  variant?: "light" | "dark";
}) => {
  const { breadcrumbs } = useUIStore();

  if (breadcrumbs.length < 2) return null;

  const isDark = variant === "dark";

  return (
    <nav className="flex items-center gap-2 text-xs w-full">
      {breadcrumbs.map((item, index) => (
        <div key={`${item.label}-${index}`} className="flex items-center gap-2">
          {index !== 0 && (
            <ChevronRight
              className={clsx(
                "h-3.5 w-3.5",
                isDark ? "text-purple-400/40" : "text-text-muted",
              )}
            />
          )}
          {item.href ? (
            <Link
              href={item.href}
              className={clsx(
                "transition-colors",
                isDark
                  ? "text-purple-200/70 hover:text-purple-300"
                  : "text-text-secondary hover:text-text",
              )}
            >
              {item.label}
            </Link>
          ) : (
            <span
              className={clsx(
                "font-semibold",
                isDark ? "text-white" : "text-text",
              )}
            >
              {item.label}
            </span>
          )}
        </div>
      ))}
    </nav>
  );
};
