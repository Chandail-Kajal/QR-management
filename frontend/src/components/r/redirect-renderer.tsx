"use client";

import { useEffect } from "react";

export function RedirectRenderer({
  destinationUrl,
}: {
  destinationUrl: string;
}) {
  const isFileStream = destinationUrl?.includes("/api/v1/public/files/");

  useEffect(() => {
    if (!destinationUrl) {
      return;
    }

    window.location.replace(destinationUrl);
  }, [destinationUrl]);

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-4 text-center">
      <p className="text-sm font-medium text-slate-500">
        {isFileStream ? "Streaming file..." : "Redirecting..."}
      </p>
      {isFileStream && destinationUrl && (
        <a
          href={destinationUrl}
          className="inline-flex items-center rounded-lg bg-purple-600 px-4 py-2 text-xs font-semibold text-white hover:bg-purple-700 transition"
        >
          Open / Download File
        </a>
      )}
    </div>
  );
}
