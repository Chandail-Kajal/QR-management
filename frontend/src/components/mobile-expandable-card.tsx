"use client";

import * as React from "react";
import clsx from "clsx";
import { ChevronDown } from "lucide-react";

export interface MobileCardDetailRow {
  label: string;
  value: React.ReactNode;
}

interface MobileExpandableCardProps {
  expanded: boolean;
  onToggle: () => void;
  isLight?: boolean;
  header: React.ReactNode;
  rows: MobileCardDetailRow[];
  footer?: React.ReactNode;
}

/**
 * Collapsible mobile card that shows a compact summary row by default and expands
 * into a 2-column detail table showing all table columns when clicked on small screens.
 */
export function MobileExpandableCard({
  expanded,
  onToggle,
  isLight = false,
  header,
  rows,
  footer,
}: MobileExpandableCardProps) {
  return (
    <div
      className={clsx(
        "overflow-hidden rounded-2xl border transition-all duration-200",
        expanded
          ? isLight
            ? "border-purple-300 bg-white shadow-md shadow-purple-500/10"
            : "border-purple-500/45 bg-[#19103f] shadow-lg shadow-purple-950/40"
          : isLight
            ? "border-slate-200 bg-white shadow-xs"
            : "border-purple-500/20 bg-[#17103a]/75",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        className={clsx(
          "flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors cursor-pointer",
          isLight
            ? "hover:bg-purple-50/50"
            : "hover:bg-purple-500/10",
        )}
      >
        <div className="min-w-0 flex-1">{header}</div>
        <span
          className={clsx(
            "flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border transition-transform duration-200",
            expanded && "rotate-180",
            isLight
              ? "border-slate-200 bg-slate-50 text-slate-700"
              : "border-purple-500/30 bg-[#120a2a] text-purple-300",
          )}
        >
          <ChevronDown className="h-4 w-4" />
        </span>
      </button>

      {expanded && (
        <div
          className={clsx(
            "border-t animate-in fade-in-50 duration-150",
            isLight
              ? "border-slate-200 bg-slate-50/40"
              : "border-purple-900/40 bg-[#120a2a]/85",
          )}
        >
          <table className="w-full border-collapse text-left text-xs">
            <tbody
              className={clsx(
                "divide-y",
                isLight ? "divide-slate-200/80" : "divide-purple-900/30",
              )}
            >
              {rows.map((row) => (
                <tr key={row.label}>
                  <th
                    scope="row"
                    className={clsx(
                      "w-[36%] px-4 py-2.5 align-middle text-[11px] font-semibold uppercase tracking-wider",
                      isLight ? "text-slate-500 bg-slate-50/70" : "text-purple-300/65 bg-[#150c34]/60",
                    )}
                  >
                    {row.label}
                  </th>
                  <td
                    className={clsx(
                      "px-4 py-2.5 align-middle break-words",
                      isLight ? "text-slate-800" : "text-slate-100",
                    )}
                  >
                    {row.value}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {footer && (
            <div
              className={clsx(
                "border-t px-4 py-3",
                isLight ? "border-slate-200" : "border-purple-900/40",
              )}
            >
              {footer}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
