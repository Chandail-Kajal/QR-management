"use client";

import React, { Suspense, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel } from "@/components/ui/field";
import { useUIStore } from "@/stores/ui.store";
import { useMounted } from "@/hooks/use-mounted";
import { ArrowLeft, CheckCircle, Eye, EyeOff, Lock, Moon, Sun } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import { toast } from "sonner";
import { api } from "@/lib/axios";

function ResetPasswordContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const email = searchParams.get("email") || "";

  const { theme, toggleTheme } = useUIStore();
  const mounted = useMounted();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  const isLight = mounted && theme === "light";

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!token) {
      setError("Reset token is missing. Please request a new password reset link.");
      return;
    }

    if (newPassword.length < 6) {
      setError("Password must be at least 6 characters long.");
      return;
    }

    if (newPassword !== confirmPassword) {
      setError("Passwords do not match. Please ensure both passwords are identical.");
      return;
    }

    try {
      setLoading(true);
      await api.post("/auth/reset-password", {
        token: token.trim(),
        password: newPassword.trim(),
      });
      setSuccess(true);
      toast.success("Password reset successfully!");
      setTimeout(() => {
        router.push("/login");
      }, 2000);
    } catch (err: any) {
      console.error("Reset password failed:", err);
      setError(
        err?.response?.data?.message ||
          "Failed to reset password. The link may have expired or already been used.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-theme={isLight ? "light" : "dark"}
      className={clsx(
        "relative flex min-h-dvh items-center justify-center p-4 pt-16 sm:pt-4 transition-colors duration-200",
        isLight
          ? "bg-[#f5f6fc] text-slate-900 [color-scheme:light]"
          : "bg-linear-to-b from-[#110a28] via-[#0d0822] to-[#090518] text-slate-100 [color-scheme:dark]",
      )}
    >
      {/* Theme toggle in top corner */}
      <div className="absolute top-4 right-4 sm:top-5 sm:right-5">
        <button
          type="button"
          onClick={toggleTheme}
          aria-label={isLight ? "Switch to Dark Mode" : "Switch to Light Mode"}
          className={clsx(
            "relative flex h-9 w-9 items-center justify-center rounded-xl border transition-all cursor-pointer shadow-xs",
            isLight
              ? "border-slate-200 bg-white text-amber-500 hover:bg-slate-100"
              : "border-purple-500/25 bg-[#17103a]/80 text-purple-300 hover:border-purple-500/50 hover:bg-[#1e1346]",
          )}
        >
          {isLight ? (
            <Moon className="h-4 w-4 transition-transform duration-200" />
          ) : (
            <Sun className="h-4 w-4 transition-transform duration-200" />
          )}
        </button>
      </div>

      <Card
        className={clsx(
          "w-full max-w-md transition-all duration-200",
          isLight
            ? "border border-slate-200 bg-white text-slate-900 shadow-xl shadow-slate-200/50"
            : "border border-purple-500/20 bg-[#17103a]/80 text-slate-100 shadow-2xl shadow-purple-950/50 backdrop-blur-md",
        )}
      >
        <CardHeader className="text-center pb-2">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-linear-to-br from-purple-600 to-indigo-600 text-white font-bold text-xl shadow-lg shadow-purple-600/30">
            {success ? <CheckCircle className="h-6 w-6" /> : <Lock className="h-6 w-6" />}
          </div>
          <CardTitle
            className={clsx(
              "text-2xl font-bold tracking-tight",
              isLight ? "text-slate-900" : "text-white",
            )}
          >
            {success ? "Password Updated!" : "Create New Password"}
          </CardTitle>
          <p
            className={clsx(
              "text-xs",
              isLight ? "text-slate-500" : "text-purple-200/60",
            )}
          >
            {success
              ? "Your password has been changed. You can now log in only with your new password."
              : email
                ? `Enter your new secure password for ${email}`
                : "Create and confirm your new secure account password"}
          </p>
        </CardHeader>

        <CardContent className="pt-4">
          {!token && !success ? (
            <div className="space-y-4 text-center">
              <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs font-medium text-red-500">
                Invalid or missing reset token. Please request a new password reset link.
              </div>
              <Link
                href="/forgot-password"
                className="inline-flex w-full h-11 items-center justify-center rounded-md bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all cursor-pointer text-sm"
              >
                Request New Reset Link
              </Link>
            </div>
          ) : !success ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs font-medium text-red-500">
                  {error}
                </div>
              )}

              <Field>
                <FieldLabel
                  className={clsx(
                    "text-xs font-semibold",
                    isLight ? "text-slate-700" : "text-purple-200",
                  )}
                >
                  New Password (min 6 characters)
                </FieldLabel>
                <div className="relative">
                  <Input
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoFocus
                    placeholder="Enter new password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    disabled={loading}
                    className={clsx(
                      "h-10 pr-10",
                      isLight
                        ? "border-slate-300 bg-white text-slate-900 focus:border-purple-600"
                        : "border-purple-500/30 bg-[#120a2a] text-slate-100 focus:border-purple-400 placeholder:text-purple-300/40",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className={clsx(
                      "absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer transition-colors",
                      isLight ? "text-black hover:text-black/70" : "text-white hover:text-white/80",
                    )}
                  >
                    {showPassword ? (
                      <EyeOff className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                    ) : (
                      <Eye className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                    )}
                  </button>
                </div>
              </Field>

              <Field>
                <FieldLabel
                  className={clsx(
                    "text-xs font-semibold",
                    isLight ? "text-slate-700" : "text-purple-200",
                  )}
                >
                  Confirm New Password
                </FieldLabel>
                <div className="relative">
                  <Input
                    type={showConfirmPassword ? "text" : "password"}
                    required
                    minLength={6}
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={loading}
                    className={clsx(
                      "h-10 pr-10",
                      isLight
                        ? "border-slate-300 bg-white text-slate-900 focus:border-purple-600"
                        : "border-purple-500/30 bg-[#120a2a] text-slate-100 focus:border-purple-400 placeholder:text-purple-300/40",
                    )}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className={clsx(
                      "absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer transition-colors",
                      isLight ? "text-black hover:text-black/70" : "text-white hover:text-white/80",
                    )}
                  >
                    {showConfirmPassword ? (
                      <EyeOff className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                    ) : (
                      <Eye className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")} />
                    )}
                  </button>
                </div>
                {confirmPassword && (
                  <p
                    className={clsx(
                      "text-[11px] mt-1 font-medium",
                      newPassword === confirmPassword ? "text-green-500" : "text-red-400",
                    )}
                  >
                    {newPassword === confirmPassword ? "✓ Passwords match" : "✗ Passwords do not match"}
                  </p>
                )}
              </Field>

              <Button
                type="submit"
                className="w-full h-11 bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all cursor-pointer"
                size="lg"
                disabled={loading || newPassword.length < 6 || newPassword !== confirmPassword}
              >
                {loading ? "Updating password..." : "Save New Password"}
              </Button>

              <div className="pt-2 text-center text-xs">
                <Link
                  href="/login"
                  className={clsx(
                    "inline-flex items-center gap-1 font-medium transition hover:underline",
                    isLight ? "text-purple-600" : "text-purple-300",
                  )}
                >
                  <ArrowLeft className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                  Cancel & Back to Login
                </Link>
              </div>
            </form>
          ) : (
            <div className="space-y-4 text-center">
              <div
                className={clsx(
                  "rounded-lg p-3 text-xs leading-relaxed",
                  isLight
                    ? "bg-green-50 text-green-900 border border-green-200"
                    : "bg-green-950/40 text-green-200 border border-green-800/40",
                )}
              >
                ✓ Your password has been successfully reset! You can now log in only with your new password.
              </div>

              <Link
                href="/login"
                className="inline-flex w-full h-11 items-center justify-center rounded-md bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all cursor-pointer text-sm font-semibold"
              >
                Sign In With New Password &rarr;
              </Link>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="flex min-h-screen items-center justify-center text-sm">Loading...</div>}>
      <ResetPasswordContent />
    </Suspense>
  );
}
