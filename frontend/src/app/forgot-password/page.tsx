"use client";

import React, { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import * as yup from "yup";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Field, FieldLabel, FieldError } from "@/components/ui/field";
import { useUIStore } from "@/stores/ui.store";
import { useMounted } from "@/hooks/use-mounted";
import { ArrowLeft, KeyRound, Mail, Moon, Sun } from "lucide-react";
import Link from "next/link";
import clsx from "clsx";
import { toast } from "sonner";
import { api } from "@/lib/axios";

const forgotPasswordSchema = yup.object({
  email: yup.string().email("Enter valid email").required("Email is required"),
});

type ForgotPasswordFormValues = yup.InferType<typeof forgotPasswordSchema>;

export default function ForgotPasswordPage() {
  const { theme, toggleTheme } = useUIStore();
  const mounted = useMounted();
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [resetToken, setResetToken] = useState("");

  const isLight = mounted && theme === "light";

  const methods = useForm<ForgotPasswordFormValues>({
    resolver: yupResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = methods;

  const onSubmit = async (values: ForgotPasswordFormValues) => {
    try {
      setLoading(true);
      const res = await api.post("/auth/forgot-password", { email: values.email.trim() });
      const tok = res?.data?.data?.token || "";
      if (tok) {
        setResetToken(tok);
      }
      setSubmittedEmail(values.email.trim());
      setSubmitted(true);
      toast.success("Password reset instructions dispatched!");
    } catch (err: any) {
      console.error("Forgot password failed:", err);
      setError("email", {
        message: err?.response?.data?.message || "Failed to process request. Please try again.",
      });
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
            <KeyRound className="h-6 w-6" />
          </div>
          <CardTitle
            className={clsx(
              "text-2xl font-bold tracking-tight",
              isLight ? "text-slate-900" : "text-white",
            )}
          >
            {submitted ? "Check Your Email" : "Forgot Password?"}
          </CardTitle>
          <p
            className={clsx(
              "text-xs",
              isLight ? "text-slate-500" : "text-purple-200/60",
            )}
          >
            {submitted
              ? `We've sent password reset instructions to ${submittedEmail}`
              : "Enter your registered email address to receive reset instructions"}
          </p>
        </CardHeader>

        <CardContent className="pt-4">
          {!submitted ? (
            <FormProvider {...methods}>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Field>
                  <FieldLabel
                    className={clsx(
                      "text-xs font-semibold",
                      isLight ? "text-slate-700" : "text-purple-200",
                    )}
                  >
                    Email Address
                  </FieldLabel>
                  <Input
                    {...register("email")}
                    type="email"
                    placeholder="kajalekarigar@gmail.com"
                    disabled={loading}
                    autoFocus
                    className={clsx(
                      "h-10",
                      isLight
                        ? "border-slate-300 bg-white text-slate-900 focus:border-purple-600"
                        : "border-purple-500/30 bg-[#120a2a] text-slate-100 focus:border-purple-400 placeholder:text-purple-300/40",
                    )}
                  />
                  {errors.email && (
                    <FieldError className="text-xs text-rose-400">
                      {errors.email.message}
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
                  {loading ? "Sending link..." : "Send Reset Link"}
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
                    Back to Login
                  </Link>
                </div>
              </form>
            </FormProvider>
          ) : (
            <div className="space-y-4 text-center">
              <div
                className={clsx(
                  "rounded-lg p-3 text-xs leading-relaxed",
                  isLight
                    ? "bg-purple-50 text-purple-900 border border-purple-200"
                    : "bg-purple-950/40 text-purple-200 border border-purple-800/40",
                )}
              >
                Password reset request sent for <strong>{submittedEmail}</strong> via <strong>kajalekarigar@gmail.com</strong>.
              </div>

              {resetToken ? (
                <div className="space-y-2">
                  <Link
                    href={`/reset-password?token=${resetToken}&email=${encodeURIComponent(submittedEmail)}`}
                    className="inline-flex w-full h-11 items-center justify-center rounded-md bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all cursor-pointer text-sm"
                  >
                    Click Here to Reset Password Now &rarr;
                  </Link>
                  <p className={clsx("text-[11px]", isLight ? "text-slate-500" : "text-purple-300/70")}>
                    Direct reset link generated for instant access.
                  </p>
                </div>
              ) : null}

              <div>
                <Link
                  href="/login"
                  className={clsx(
                    "inline-flex items-center justify-center text-xs font-semibold hover:underline",
                    isLight ? "text-slate-600" : "text-purple-300"
                  )}
                >
                  <ArrowLeft className={clsx("mr-1 h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                  Return to Login
                </Link>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
