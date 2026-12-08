"use client";

import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import clsx from "clsx";
import { ArrowLeft, Eye, EyeOff, KeyRound, Lock, Mail } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import {
  ForgotPasswordFormValues,
  forgotPasswordSchema,
  ResetPasswordFormValues,
  resetPasswordSchema,
} from "@/lib/validators/auth.validator";
import { forgotPassword, resetPassword } from "@/services/auth.service";

interface InlinePasswordResetProps {
  initialEmail?: string;
  isLight: boolean;
  onBackToLogin: () => void;
  onResetSuccess: (email: string) => void;
}

/**
 * Multi-step forgot & reset password flow rendered directly inside the login card
 * so users can reset their password without leaving the login page.
 */
export function InlinePasswordReset({
  initialEmail = "",
  isLight,
  onBackToLogin,
  onResetSuccess,
}: InlinePasswordResetProps) {
  const [step, setStep] = useState<"email" | "password">("email");
  const [loading, setLoading] = useState(false);
  const [resetToken, setResetToken] = useState("");
  const [targetEmail, setTargetEmail] = useState(initialEmail);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const emailForm = useForm<ForgotPasswordFormValues>({
    resolver: yupResolver(forgotPasswordSchema),
    defaultValues: { email: initialEmail },
  });

  const passwordForm = useForm<ResetPasswordFormValues>({
    resolver: yupResolver(resetPasswordSchema),
    defaultValues: { newPassword: "", confirmPassword: "" },
  });

  const watchedNewPassword = passwordForm.watch("newPassword");
  const watchedConfirmPassword = passwordForm.watch("confirmPassword");

  const inputClassName = clsx(
    "h-10",
    isLight
      ? "border-slate-300 bg-white text-slate-900 focus:border-purple-600"
      : "border-purple-500/30 bg-[#120a2a] text-slate-100 focus:border-purple-400 placeholder:text-purple-300/40",
  );

  const labelClassName = clsx(
    "text-xs font-semibold",
    isLight ? "text-slate-700" : "text-purple-200",
  );

  const handleRequestReset = async (values: ForgotPasswordFormValues) => {
    setServerError(null);
    const cleanedEmail = values.email.trim();
    try {
      setLoading(true);
      const res = await forgotPassword(cleanedEmail);
      if (res?.token) {
        setResetToken(res.token);
        setTargetEmail(cleanedEmail);
        setStep("password");
        toast.success("Account verified! Enter your new password below.");
      } else {
        setServerError(
          "No active account found with this email address. Please verify and try again.",
        );
      }
    } catch (err: any) {
      console.error("Forgot password failed:", err);
      setServerError(
        err?.response?.data?.message ||
          "Failed to verify email. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSaveNewPassword = async (values: ResetPasswordFormValues) => {
    setServerError(null);
    if (!resetToken) {
      setServerError("Reset session expired. Please verify your email again.");
      setStep("email");
      return;
    }

    try {
      setLoading(true);
      await resetPassword({
        token: resetToken,
        password: values.newPassword.trim(),
      });
      toast.success("Password reset successfully! Please log in.");
      onResetSuccess(targetEmail);
    } catch (err: any) {
      console.error("Reset password failed:", err);
      setServerError(
        err?.response?.data?.message ||
          "Failed to reset password. Please request a new reset session.",
      );
    } finally {
      setLoading(false);
    }
  };

  if (step === "email") {
    return (
      <FormProvider {...emailForm}>
        <form
          onSubmit={emailForm.handleSubmit(handleRequestReset)}
          className="space-y-4"
        >
          {serverError && (
            <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs font-medium text-red-500">
              {serverError}
            </div>
          )}

          <Field>
            <FieldLabel className={labelClassName}>
              Registered Email Address
            </FieldLabel>
            <Input
              {...emailForm.register("email")}
              type="email"
              placeholder="admin@example.com"
              disabled={loading}
              autoFocus
              className={inputClassName}
            />
            {emailForm.formState.errors.email && (
              <FieldError className="text-xs text-rose-400">
                {emailForm.formState.errors.email.message}
              </FieldError>
            )}
          </Field>

          <Button
            type="submit"
            className="w-full h-11 bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all cursor-pointer"
            size="lg"
            disabled={loading}
          >
            <Mail className="mr-2 h-4 w-4" />
            {loading ? "Verifying email..." : "Continue to Reset Password"}
          </Button>

          <div className="pt-2 text-center text-xs">
            <button
              type="button"
              onClick={onBackToLogin}
              className={clsx(
                "inline-flex items-center gap-1.5 font-semibold transition hover:underline cursor-pointer",
                isLight ? "text-purple-600 hover:text-purple-800" : "text-purple-300 hover:text-white",
              )}
            >
              <ArrowLeft
                className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")}
              />
              Back to Login
            </button>
          </div>
        </form>
      </FormProvider>
    );
  }

  return (
    <FormProvider {...passwordForm}>
      <form
        onSubmit={passwordForm.handleSubmit(handleSaveNewPassword)}
        className="space-y-4"
      >
        <div
          className={clsx(
            "flex items-center gap-2 rounded-lg p-2.5 text-xs",
            isLight
              ? "bg-purple-50 text-purple-900 border border-purple-200"
              : "bg-purple-950/40 text-purple-200 border border-purple-800/40",
          )}
        >
          <KeyRound
            className={clsx("h-4 w-4 shrink-0", isLight ? "text-black" : "text-white")}
          />
          <span className="truncate">
            Resetting password for <strong>{targetEmail}</strong>
          </span>
        </div>

        {serverError && (
          <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs font-medium text-red-500">
            {serverError}
          </div>
        )}

        <Field>
          <FieldLabel className={labelClassName}>
            New Password (min 6 characters)
          </FieldLabel>
          <div className="relative">
            <Input
              {...passwordForm.register("newPassword")}
              type={showNewPassword ? "text" : "password"}
              placeholder="Enter new password"
              disabled={loading}
              autoFocus
              className={clsx(inputClassName, "pr-10")}
            />
            <button
              type="button"
              aria-label={showNewPassword ? "Hide password" : "Show password"}
              onClick={() => setShowNewPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer transition-opacity hover:opacity-80"
            >
              {showNewPassword ? (
                <EyeOff
                  className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")}
                />
              ) : (
                <Eye
                  className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")}
                />
              )}
            </button>
          </div>
          {passwordForm.formState.errors.newPassword && (
            <FieldError className="text-xs text-rose-400">
              {passwordForm.formState.errors.newPassword.message}
            </FieldError>
          )}
        </Field>

        <Field>
          <FieldLabel className={labelClassName}>Confirm New Password</FieldLabel>
          <div className="relative">
            <Input
              {...passwordForm.register("confirmPassword")}
              type={showConfirmPassword ? "text" : "password"}
              placeholder="Re-enter new password"
              disabled={loading}
              className={clsx(inputClassName, "pr-10")}
            />
            <button
              type="button"
              aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
              onClick={() => setShowConfirmPassword((prev) => !prev)}
              className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer transition-opacity hover:opacity-80"
            >
              {showConfirmPassword ? (
                <EyeOff
                  className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")}
                />
              ) : (
                <Eye
                  className={clsx("h-4 w-4", isLight ? "text-black" : "text-white")}
                />
              )}
            </button>
          </div>
          {passwordForm.formState.errors.confirmPassword ? (
            <FieldError className="text-xs text-rose-400">
              {passwordForm.formState.errors.confirmPassword.message}
            </FieldError>
          ) : (
            watchedConfirmPassword && (
              <p
                className={clsx(
                  "text-[11px] mt-1 font-medium",
                  watchedNewPassword === watchedConfirmPassword
                    ? "text-emerald-500"
                    : "text-rose-400",
                )}
              >
                {watchedNewPassword === watchedConfirmPassword
                  ? "Passwords match"
                  : "Passwords do not match"}
              </p>
            )
          )}
        </Field>

        <Button
          type="submit"
          className="w-full h-11 bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all cursor-pointer"
          size="lg"
          disabled={loading}
        >
          <Lock className="mr-2 h-4 w-4" />
          {loading ? "Updating password..." : "Save New Password"}
        </Button>

        <div className="flex items-center justify-between pt-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setServerError(null);
              setStep("email");
            }}
            className={clsx(
              "font-medium transition hover:underline cursor-pointer",
              isLight ? "text-slate-500 hover:text-slate-800" : "text-purple-200/70 hover:text-white",
            )}
          >
            Change email
          </button>
          <button
            type="button"
            onClick={onBackToLogin}
            className={clsx(
              "inline-flex items-center gap-1 font-semibold transition hover:underline cursor-pointer",
              isLight ? "text-purple-600 hover:text-purple-800" : "text-purple-300 hover:text-white",
            )}
          >
            <ArrowLeft
              className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")}
            />
            Back to Login
          </button>
        </div>
      </form>
    </FormProvider>
  );
}
