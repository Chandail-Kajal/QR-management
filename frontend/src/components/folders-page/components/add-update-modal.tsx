"use client";

import { useEffect } from "react";
import { FolderPlus, Loader2, Pencil } from "lucide-react";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

const schema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Folder name is required.")
    .max(100, "Folder name cannot exceed 100 characters."),
});

type FormValues = z.infer<typeof schema>;

interface FolderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialName?: string;
  loading?: boolean;
  onSubmit: (values: FormValues) => Promise<void> | void;
}

export function FolderDialog({
  open,
  onOpenChange,
  mode,
  initialName,
  loading = false,
  onSubmit,
}: FolderDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
    },
  });

  useEffect(() => {
    reset({
      name: initialName ?? "",
    });
  }, [initialName, open, reset]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border border-purple-500/30 bg-[#130b2e] p-0 text-slate-100 shadow-2xl shadow-purple-950/60 sm:max-w-md">
        {/* Top accent gradient bar */}
        <div className="h-1 w-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500" />

        <div className="p-6">
          <DialogHeader className="space-y-1.5 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/15 text-purple-300">
                {mode === "create" ? (
                  <FolderPlus className="h-5 w-5 text-fuchsia-400" />
                ) : (
                  <Pencil className="h-5 w-5 text-purple-300" />
                )}
              </div>
              <DialogTitle className="text-lg font-bold text-white">
                {mode === "create" ? "Create New Folder" : "Rename Folder"}
              </DialogTitle>
            </div>

            <DialogDescription className="text-xs text-purple-200/60">
              {mode === "create"
                ? "Organize your dynamic QR codes inside dedicated collections."
                : "Update the name of this folder collection."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5 pt-2">
            <div className="flex flex-col gap-1.5">
              <label
                htmlFor="folder-name"
                className="text-xs font-semibold uppercase tracking-wider text-purple-200/80"
              >
                Folder Name
              </label>

              <Input
                id="folder-name"
                autoFocus
                placeholder="e.g. Marketing Campaigns, Summer 2026..."
                className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                {...register("name")}
              />

              {errors.name && (
                <p className="text-xs font-medium text-rose-400">{errors.name.message}</p>
              )}
            </div>

            <DialogFooter className="mt-6 flex items-center justify-end gap-2 border-t border-purple-900/40 pt-4">
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-xl border-purple-500/25 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50 hover:text-white"
                onClick={() => onOpenChange(false)}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                className="h-9 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-950/50 transition-all hover:opacity-95"
                disabled={loading}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {mode === "create" ? "Create Folder" : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
