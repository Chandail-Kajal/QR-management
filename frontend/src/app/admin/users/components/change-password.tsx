"use client";

import { useEffect, useState } from "react";
import { Eye, EyeOff, KeyRound, Loader2 } from "lucide-react";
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

const changePasswordSchema = z
  .object({
    password: z
      .string()
      .min(6, "Password must be at least 6 characters."),
    confirmPassword: z
      .string()
      .min(1, "Please confirm your password."),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match.",
    path: ["confirmPassword"],
  });

type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading?: boolean;
  onSubmit: (values: ChangePasswordFormValues) => Promise<void> | void;
}

export function ChangePasswordDialog({
  open,
  onOpenChange,
  loading = false,
  onSubmit,
}: ChangePasswordDialogProps) {
  const [showPassword, setShowPassword] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordFormValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      password: "",
      confirmPassword: "",
    },
  });

  useEffect(() => {
    if (!open) {
      reset({
        password: "",
        confirmPassword: "",
      });
    }
  }, [open, reset]);

  const handleClose = () => {
    setShowPassword(false);
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="overflow-hidden border border-purple-500/30 bg-[#130b2e] p-0 text-slate-100 shadow-2xl shadow-purple-950/60 sm:max-w-md">
        <div className="h-1 w-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500" />

        <div className="p-6">
          <DialogHeader className="space-y-1.5 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/15 text-purple-300">
                <KeyRound className="h-5 w-5 text-fuchsia-400" />
              </div>
              <DialogTitle className="text-lg font-bold text-white">
                Change User Password
              </DialogTitle>
            </div>

            <DialogDescription className="text-xs text-purple-200/60">
              Set a new secure password for this user account.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={handleSubmit((values) => onSubmit(values))}
            className="space-y-4 pt-2"
          >
            {/* New Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                New Password
              </label>
              <div className="relative">
                <Input
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] pl-3.5 pr-10 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                  {...register("password")}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-purple-400/60 hover:text-purple-200 cursor-pointer"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs font-medium text-rose-400">{errors.password.message}</p>
              )}
            </div>

            {/* Confirm Password */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                Confirm New Password
              </label>
              <Input
                type={showPassword ? "text" : "password"}
                placeholder="••••••••"
                className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                {...register("confirmPassword")}
              />
              {errors.confirmPassword && (
                <p className="text-xs font-medium text-rose-400">
                  {errors.confirmPassword.message}
                </p>
              )}
            </div>

            <DialogFooter className="mt-6 flex items-center justify-end gap-2 border-t border-purple-900/40 pt-4">
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-xl border-purple-500/25 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50 hover:text-white"
                onClick={handleClose}
              >
                Cancel
              </Button>

              <Button
                type="submit"
                className="h-9 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-950/50 transition-all hover:opacity-95"
                disabled={loading}
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Save Password
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
