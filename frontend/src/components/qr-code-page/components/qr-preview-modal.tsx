"use client";

import { createElement, useEffect, useState } from "react";
import QRCode from "qrcode";
import { toast } from "sonner";
import {
  BarChart2,
  Check,
  Copy,
  Download,
  ExternalLink,
  QrCode as QrCodeIcon,
  X,
} from "lucide-react";
import clsx from "clsx";
import { TQRDTO } from "@/types";
import { getQRTypeIcon } from "@/lib/preview-type-icon";

interface QRPreviewModalProps {
  qr: TQRDTO | null;
  onClose: () => void;
  onAnalytics?: (qr: TQRDTO) => void;
}

export function QRPreviewModal({
  qr,
  onClose,
  onAnalytics,
}: QRPreviewModalProps) {
  const [generated, setGenerated] = useState<{ token: string; url: string }>({
    token: "",
    url: "",
  });
  const [copied, setCopied] = useState(false);

  const redirectUrl =
    qr && typeof window !== "undefined"
      ? `${window.location.origin}/r/${qr.token}`
      : "";

  const dataUrl =
    qr && generated.token === qr.token ? generated.url : "";

  useEffect(() => {
    if (!qr || !redirectUrl) return;

    let cancelled = false;
    QRCode.toDataURL(redirectUrl, {
      width: 520,
      margin: 2,
      errorCorrectionLevel: "H",
      color: {
        dark: "#0f172a",
        light: "#ffffff",
      },
    })
      .then((url) => {
        if (!cancelled) setGenerated({ token: qr.token, url });
      })
      .catch(() => {
        if (!cancelled) setGenerated({ token: qr.token, url: "" });
      });

    return () => {
      cancelled = true;
    };
  }, [qr, redirectUrl]);

  useEffect(() => {
    if (!qr) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [qr, onClose]);

  if (!qr) return null;

  const handleCopy = async () => {
    if (!redirectUrl) return;
    await navigator.clipboard.writeText(redirectUrl);
    setCopied(true);
    toast.success("QR link copied to clipboard");
    setTimeout(() => setCopied(false), 1800);
  };

  const handleDownloadPng = async () => {
    if (!dataUrl) return;
    const link = document.createElement("a");
    link.href = dataUrl;
    link.download = `${qr.name.replace(/\s+/g, "-").toLowerCase()}-${qr.token}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success("Downloaded PNG image");
  };

  const handleDownloadSvg = async () => {
    if (!redirectUrl) return;
    try {
      const svg = await QRCode.toString(redirectUrl, {
        type: "svg",
        margin: 2,
        errorCorrectionLevel: "H",
      });
      const blob = new Blob([svg], { type: "image/svg+xml;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${qr.name.replace(/\s+/g, "-").toLowerCase()}-${qr.token}.svg`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      toast.success("Downloaded SVG vector");
    } catch {
      toast.error("Could not generate SVG");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0a0518]/80 backdrop-blur-md p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border border-purple-500/30 bg-[#120a2a] text-slate-100 shadow-2xl shadow-purple-950/50"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Gradient Line */}
        <div className="h-1 w-full bg-linear-to-r from-purple-600 via-fuchsia-500 to-indigo-500" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-purple-900/40 px-4 sm:px-6 py-3.5 sm:py-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-linear-to-br from-purple-600 to-indigo-600 text-white shrink-0">
              {createElement(getQRTypeIcon(qr.type), { className: "h-5 w-5" })}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold text-white truncate">
                {qr.name}
              </h3>
              <div className="mt-0.5 flex items-center gap-2 text-xs text-purple-200/60">
                <span className="uppercase tracking-wider">
                  {qr.type.replaceAll("_", " ")}
                </span>
                <span>•</span>
                <span
                  className={clsx(
                    "font-semibold",
                    qr.isActive ? "text-emerald-400" : "text-rose-400",
                  )}
                >
                  {qr.isActive ? "Active" : "Inactive"}
                </span>
                <span>•</span>
                <span className="tabular-nums text-purple-300 font-medium">
                  {Number(qr.scanCount).toLocaleString()} scans
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close preview"
            className="flex h-8 w-8 items-center justify-center rounded-lg border border-purple-900/40 bg-[#18103c] text-purple-300 transition hover:border-purple-500/40 hover:text-white cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 sm:p-6 flex flex-col items-center gap-4 sm:gap-5">
          {/* Scannable QR Frame */}
          <div className="relative rounded-2xl bg-white p-3.5 sm:p-4 shadow-xl shadow-purple-950/30 ring-4 ring-purple-500/20">
            {dataUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={dataUrl}
                alt={`QR Code for ${qr.name}`}
                className="h-44 w-44 sm:h-52 sm:w-52 object-contain"
              />
            ) : (
              <div className="flex h-44 w-44 sm:h-52 sm:w-52 items-center justify-center text-slate-400">
                <QrCodeIcon className="h-12 w-12 animate-pulse" />
              </div>
            )}
          </div>

          {/* Short Link Copy Bar */}
          <div className="w-full flex items-center gap-2 rounded-xl border border-purple-900/40 bg-[#18103c]/70 px-3 py-2">
            <span className="flex-1 truncate font-mono text-xs text-purple-200">
              {redirectUrl}
            </span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 rounded-lg bg-[#241752] px-2.5 py-1.5 text-xs font-semibold text-purple-300 transition hover:bg-purple-600 hover:text-white cursor-pointer shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </>
              )}
            </button>
            <a
              href={redirectUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open link"
              className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#241752] text-purple-300 transition hover:bg-[#311f6e] hover:text-white shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </div>

          {/* Actions */}
          <div className="grid w-full grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleDownloadPng}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 px-4 text-xs font-semibold text-white shadow-lg shadow-purple-950/40 transition hover:opacity-95 cursor-pointer"
            >
              <Download className="h-4 w-4" />
              Download PNG
            </button>
            <button
              type="button"
              onClick={handleDownloadSvg}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-purple-900/40 bg-[#18103c] px-4 text-xs font-semibold text-purple-200 transition hover:border-purple-500/40 hover:text-white cursor-pointer"
            >
              <Download className="h-4 w-4 text-purple-400" />
              Download SVG
            </button>
          </div>

          {onAnalytics && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onAnalytics(qr);
              }}
              className="w-full inline-flex h-9 items-center justify-center gap-2 rounded-xl border border-purple-500/30 bg-purple-500/15 text-xs font-semibold text-purple-300 transition hover:bg-purple-500/25 hover:text-white cursor-pointer"
            >
              <BarChart2 className="h-4 w-4" />
              Open Full Analytics
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
