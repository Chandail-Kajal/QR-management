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
          className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-900/40 bg-[#18103c] text-purple-300 transition-all hover:border-purple-500/40 hover:bg-purple-600/20 hover:text-white cursor-pointer"
        >
          <MoreHorizontal className="h-4 w-4" />
        </button>
      </DropdownMenuTrigger>

      <DropdownMenuContent
        align="end"
        sideOffset={6}
        className="w-48 p-1.5 rounded-xl border border-purple-900/40 bg-[#120a2a] text-purple-200 shadow-2xl shadow-purple-950/50"
      >
        {onPreview && (
          <DropdownMenuItem
            onClick={() => onPreview(qr)}
            className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-purple-200 cursor-pointer focus:bg-purple-600/20 focus:text-white"
          >
            <QrIcon className="h-3.5 w-3.5 text-purple-400" />
            <span>Preview QR</span>
          </DropdownMenuItem>
        )}

        <DropdownMenuItem
          onClick={() => onEdit(qr)}
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-purple-200 cursor-pointer focus:bg-purple-600/20 focus:text-white"
        >
          <Pencil className="h-3.5 w-3.5 text-purple-300/70" />
          <span>Edit Details</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={copyLink}
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-purple-200 cursor-pointer focus:bg-purple-600/20 focus:text-white"
        >
          <Copy className="h-3.5 w-3.5 text-purple-300/70" />
          <span>Copy Redirect Link</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={() => onAnalytics(qr.id)}
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-purple-200 cursor-pointer focus:bg-purple-600/20 focus:text-white"
        >
          <BarChart className="h-3.5 w-3.5 text-indigo-400" />
          <span>View Analytics</span>
        </DropdownMenuItem>

        <DropdownMenuItem
          onClick={handleDownload}
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-purple-200 cursor-pointer focus:bg-purple-600/20 focus:text-white"
        >
          <Download className="h-3.5 w-3.5 text-purple-300/70" />
          <span>Download PNG</span>
        </DropdownMenuItem>

        <DropdownMenuSeparator className="my-1 h-px bg-purple-900/35" />

        <DropdownMenuItem
          onClick={() => onDelete(qr.id)}
          className="flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-rose-400 cursor-pointer focus:bg-rose-500/15 focus:text-rose-300"
        >
          <Trash2 className="h-3.5 w-3.5 text-rose-400" />
          <span>Delete QR Code</span>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
