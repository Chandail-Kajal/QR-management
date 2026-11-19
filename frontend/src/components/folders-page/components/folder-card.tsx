"use client";

import { ArrowRight, Edit2, Folder, FolderPlus, QrCode, Scan, Trash2 } from "lucide-react";
import { TFolderDTO } from "@/types/folder";
import { getQRTypeIcon } from "@/lib/preview-type-icon";

interface FolderCardProps {
  folder: TFolderDTO;
  onEdit?: (folder: TFolderDTO) => void;
  onForward?: (folder: TFolderDTO) => void;
  onDelete?: (folder: TFolderDTO) => void;
}

export function FolderCard({
  folder,
  onEdit,
  onForward,
  onDelete,
}: FolderCardProps) {
  return (
    <div
      onClick={() => onForward?.(folder)}
      className="group relative flex flex-col justify-between overflow-hidden rounded-2xl border border-purple-500/20 bg-[#17103a]/75 backdrop-blur-md shadow-lg shadow-black/40 transition-all duration-200 hover:-translate-y-1 hover:border-purple-500/50 hover:bg-[#1c1346]/85 hover:shadow-2xl hover:shadow-purple-950/50 cursor-pointer"
    >
      {/* Top accent bar */}
      <div className="h-1 w-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500 opacity-60 transition-opacity group-hover:opacity-100" />

      {/* Visual Preview Header */}
      <div className="relative flex h-24 items-center justify-center border-b border-purple-500/15 bg-linear-to-b from-purple-950/40 via-[#190f38]/50 to-[#140c30]/60 overflow-hidden">
        <div className="pointer-events-none absolute -right-6 -top-6 h-20 w-20 rounded-full bg-purple-500/15 blur-xl" />
        <div className="pointer-events-none absolute -left-6 -bottom-6 h-20 w-20 rounded-full bg-indigo-500/15 blur-xl" />

        <div className="relative flex items-center gap-2">
          {folder.previewTypes && folder.previewTypes.length > 0 ? (
            folder.previewTypes.slice(0, 4).map((type, idx) => {
              const Icon = getQRTypeIcon(type);
              return (
                <div
                  key={`${type}-${idx}`}
                  className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/25 bg-[#0e0724]/90 text-purple-300 shadow-md shadow-purple-950/40 transition-transform duration-200 group-hover:scale-105"
                  title={type}
                >
                  <Icon size={18} className="text-purple-300 transition-colors group-hover:text-fuchsia-300" />
                </div>
              );
            })
          ) : (
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-purple-400/25 bg-[#0e0724]/90 text-purple-300 shadow-md shadow-purple-950/40">
              <QrCode size={18} className="text-purple-300" />
            </div>
          )}
        </div>
      </div>

      {/* Body */}
      <div className="p-4 space-y-3">
        <div className="flex items-center gap-2 min-w-0">
          <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-purple-500/30 bg-purple-500/15 text-purple-300">
            <Folder className="h-4 w-4" />
          </div>
          <h3 className="truncate text-base font-bold text-white transition-colors group-hover:text-purple-200">
            {folder.name}
          </h3>
        </div>

        <div className="flex items-center justify-between pt-1 border-t border-purple-900/30">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-purple-500/20 bg-purple-500/10 px-2 py-0.5 font-semibold text-purple-300">
              <QrCode size={12} className="text-purple-400" />
              {folder.qrCount} {folder.qrCount === 1 ? "QR" : "QRs"}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-lg border border-fuchsia-500/20 bg-fuchsia-500/10 px-2 py-0.5 font-semibold text-fuchsia-300">
              <Scan size={12} className="text-fuchsia-400" />
              {folder.totalScans} scans
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onEdit?.(folder);
              }}
              title="Rename folder"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-purple-500/20 bg-[#120a2a] text-purple-300/80 transition hover:border-purple-400/40 hover:bg-purple-600/20 hover:text-white cursor-pointer"
            >
              <Edit2 size={13} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDelete?.(folder);
              }}
              title="Delete folder"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-rose-500/25 bg-[#120a2a] text-rose-400/80 transition hover:border-rose-400/50 hover:bg-rose-500/20 hover:text-rose-200 cursor-pointer"
            >
              <Trash2 size={13} />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onForward?.(folder);
              }}
              title="Open folder"
              className="flex h-7 w-7 items-center justify-center rounded-lg border border-purple-500/20 bg-[#120a2a] text-purple-300/80 transition hover:border-purple-400/40 hover:bg-purple-600/30 hover:text-white cursor-pointer"
            >
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NewFolderCard({ onClick }: { onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="group relative flex min-h-47 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-purple-500/30 bg-[#17103a]/40 backdrop-blur-md p-6 text-center transition-all duration-200 hover:border-purple-400/60 hover:bg-[#1d1348]/60 hover:shadow-xl hover:shadow-purple-950/40 cursor-pointer"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-purple-500/40 bg-purple-500/15 text-purple-300 shadow-md shadow-purple-950/40 transition-transform duration-200 group-hover:scale-110 group-hover:bg-purple-500/25 group-hover:text-purple-200">
        <FolderPlus size={22} />
      </div>

      <div className="space-y-0.5">
        <span className="block text-sm font-bold text-white transition-colors group-hover:text-purple-300">
          Create New Folder
        </span>
        <span className="block text-xs text-purple-200/60">
          Organize new QR codes into collections
        </span>
      </div>
    </button>
  );
}
