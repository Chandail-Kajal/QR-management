"use client";

import { useEffect } from "react";
import { useUIStore } from "@/stores/ui.store";

export function ThemeSyncProvider({ children }: { children: React.ReactNode }) {
  const theme = useUIStore((s) => s.theme);

  useEffect(() => {
    const root = document.documentElement;
    const activeTheme = theme === "light" ? "light" : "dark";

    root.setAttribute("data-theme", activeTheme);
    if (activeTheme === "dark") {
      root.classList.add("dark");
      root.classList.remove("light");
      root.style.colorScheme = "dark";
    } else {
      root.classList.add("light");
      root.classList.remove("dark");
      root.style.colorScheme = "light";
    }
  }, [theme]);

  return <>{children}</>;
}
