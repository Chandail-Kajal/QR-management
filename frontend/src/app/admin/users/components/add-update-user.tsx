"use client";

import { useEffect } from "react";
import { Loader2, Pencil, UserPlus } from "lucide-react";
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
    .min(2, "Name must be at least 2 characters.")
    .max(100, "Name cannot exceed 100 characters."),

  email: z
    .string()
    .trim()
    .email("Please enter a valid email address."),

  password: z
    .string()
    .optional()
    .or(z.literal("")),

  status: z.string(),
});

export type UserFormValues = z.infer<typeof schema>;

interface UserDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialValues?: {
    name: string;
    email: string;
    status: string;
  };
  loading?: boolean;
  onSubmit: (values: UserFormValues) => Promise<void> | void;
}

export function UserDialog({
  open,
  onOpenChange,
  mode,
  initialValues,
  loading = false,
  onSubmit,
}: UserDialogProps) {
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm<UserFormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      status: "ACTIVE",
    },
  });

  useEffect(() => {
    if (open) {
      reset({
        name: initialValues?.name ?? "",
        email: initialValues?.email ?? "",
        password: "",
        status: initialValues?.status ?? "ACTIVE",
      });
    }
  }, [initialValues, open, reset]);

  const onFormSubmit = (values: UserFormValues) => {
    if (mode === "create" && (!values.password || values.password.length < 6)) {
      setError("password", {
        type: "manual",
        message: "Password must be at least 6 characters.",
      });
      return;
    }
    onSubmit(values);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border border-purple-500/30 bg-[#130b2e] p-0 text-slate-100 shadow-2xl shadow-purple-950/60 sm:max-w-md">
        <div className="h-1 w-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500" />

        <div className="p-6">
          <DialogHeader className="space-y-1.5 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/15 text-purple-300">
                {mode === "create" ? (
                  <UserPlus className="h-5 w-5 text-fuchsia-400" />
                ) : (
                  <Pencil className="h-5 w-5 text-purple-300" />
                )}
              </div>
              <DialogTitle className="text-lg font-bold text-white">
                {mode === "create" ? "Create New User" : "Edit User Account"}
              </DialogTitle>
            </div>

            <DialogDescription className="text-xs text-purple-200/60">
              {mode === "create"
                ? "Add a new team member with managed workspace access."
                : "Update profile information and account status."}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4 pt-2">
            {/* Name */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                Full Name
              </label>
              <Input
                placeholder="Jane Doe"
                className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                {...register("name")}
              />
              {errors.name && (
                <p className="text-xs font-medium text-rose-400">{errors.name.message}</p>
              )}
            </div>

            {/* Email */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                Email Address
              </label>
              <Input
                type="email"
                placeholder="jane@example.com"
                className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                {...register("email")}
              />
              {errors.email && (
                <p className="text-xs font-medium text-rose-400">{errors.email.message}</p>
              )}
            </div>

            {/* Password */}
            {mode === "create" && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                  Password
                </label>
                <Input
                  type="password"
                  placeholder="••••••••"
                  className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                  {...register("password")}
                />
                {errors.password && (
                  <p className="text-xs font-medium text-rose-400">{errors.password.message}</p>
                )}
              </div>
            )}

            {/* Status */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                Account Status
              </label>
              <select
                {...register("status")}
                className="h-10 w-full rounded-xl border border-purple-500/30 bg-[#0e0724] px-3 text-sm text-white focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400"
              >
                <option value="ACTIVE" className="bg-[#130b2e] text-white">
                  ACTIVE
                </option>
                <option value="INACTIVE" className="bg-[#130b2e] text-white">
                  INACTIVE
                </option>
              </select>
              {errors.status && (
                <p className="text-xs font-medium text-rose-400">{errors.status.message}</p>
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
                {mode === "create" ? "Create User" : "Save Changes"}
              </Button>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
