"use client";

import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MoreHorizontal,
  Copy,
  Pencil,
  Trash2,
  Download,
  BarChart,
  QrCode as QrIcon,
} from "lucide-react";
import QRCode from "qrcode";
import { toast } from "sonner";
import { TQRDTO } from "@/types";
import { useUIStore } from "@/stores/ui.store";
import { useMounted } from "@/hooks/use-mounted";
import clsx from "clsx";

export function QRActionsDropdown({
  qr,
  onEdit,
  onDelete,
  onAnalytics,
  onPreview,
}: {
  qr: TQRDTO;
  onEdit: (qr: TQRDTO) => void;
  onDelete: (id: number | string) => void;
  onAnalytics: (id: number | string) => void;
  onPreview?: (qr: TQRDTO) => void;
}) {
  const theme = useUIStore((s) => s.theme);
  const mounted = useMounted();
  const isLight = mounted && theme === "light";

  const copyLink = async () => {
    await navigator.clipboard.writeText(`${window.location.origin}/r/${qr.token}`);
    toast.success("QR redirect link copied");
  };

  const handleDownload = async () => {
    if (!qr.token) return;
    try {
      const qrUrl = await QRCode.toDataURL(
        `${window.location.origin}/r/${qr.token}`,
        {
          width: 500,
          margin: 2,
          errorCorrectionLevel: "H",
        },
      );

      const link = document.createElement("a");
      link.href = qrUrl;
      link.download = `${qr.name}-${qr.token}.png`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      toast.success("QR PNG downloaded");
    } catch {
      toast.error("Failed to download QR image");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger>
        <button
          type="button"
          aria-label="More actions"
          className={clsx(
            "flex h-8 w-8 items-center justify-center rounded-lg border transition-all cursor-pointer",
            isLight
              ? "border-slate-200 bg-white text-black hover:border-purple-300 hover:bg-slate-100 shadow-xs"
              : "border-purple-900/40 bg-[#18103c] text-white hover:border-purple-500/40 hover:bg-purple-600/20",
          )}
        >
          <MoreHorizontal className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className={clsx(
          "w-48 p-1.5 rounded-xl border shadow-2xl",
          isLight
            ? "border-slate-200 bg-white text-slate-800 shadow-slate-200/50"
            : "border-purple-900/40 bg-[#120a2a] text-purple-200 shadow-purple-950/50",
        )}
      >
        {onPreview && (
          <DropdownMenuItem
            onClick={() => onPreview(qr)}
            className={clsx(
              "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer",
              isLight
                ? "text-slate-800 focus:bg-slate-100 focus:text-slate-900"
                : "text-purple-200 focus:bg-purple-600/20 focus:text-white",
            )}
          >
            <QrIcon className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
            <span>Preview QR</span>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          onClick={() => onEdit(qr)}
          className={clsx(
            "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer",
            isLight
              ? "text-slate-800 focus:bg-slate-100 focus:text-slate-900"
              : "text-purple-200 focus:bg-purple-600/20 focus:text-white",
          )}
        >
          <Pencil className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
          <span>Edit Details</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={copyLink}
          className={clsx(
            "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer",
            isLight
              ? "text-slate-800 focus:bg-slate-100 focus:text-slate-900"
              : "text-purple-200 focus:bg-purple-600/20 focus:text-white",
          )}
        >
          <Copy className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
          <span>Copy Redirect Link</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => onAnalytics(qr.id)}
          className={clsx(
            "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer",
            isLight
              ? "text-slate-800 focus:bg-slate-100 focus:text-slate-900"
              : "text-purple-200 focus:bg-purple-600/20 focus:text-white",
          )}
        >
          <BarChart className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
          <span>View Analytics</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={handleDownload}
          className={clsx(
            "flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium cursor-pointer",
            isLight
              ? "text-slate-800 focus:bg-slate-100 focus:text-slate-900"
              : "text-purple-200 focus:bg-purple-600/20 focus:text-white",
          )}
        >
          <Download className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
          <span>Download PNG</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator className={clsx("my-1 h-px", isLight ? "bg-slate-200" : "bg-purple-900/35")} />

        <DropdownMenuItem
          onClick={() => onDelete(qr.id)}
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-500 cursor-pointer focus:bg-rose-500/15 focus:text-rose-600"
        >
          <Trash2 className="h-3.5 w-3.5 text-rose-500" />
          <span>Delete QR Code</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
