"use client";

import { FormProvider, useForm } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";

import { Field, FieldLabel, FieldError } from "@/components/ui/field";

import { LoginFormValues, loginSchema } from "@/lib/validators/auth.validator";
import { useAuthStore } from "@/stores/auth.store";
import { useUIStore } from "@/stores/ui.store";
import { useMounted } from "@/hooks/use-mounted";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { KeyRound, LogIn, Moon, Sun } from "lucide-react";
import Link from "next/link";
import { login } from "@/services/auth.service";
import clsx from "clsx";

export default function LoginPage() {
  const router = useRouter();
  const setAuth = useAuthStore((state) => state.setAuth);
  const { theme, toggleTheme } = useUIStore();
  const mounted = useMounted();
  const [loading, setLoading] = useState(false);

  const isLight = mounted && theme === "light";

  const methods = useForm<LoginFormValues>({
    resolver: yupResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = methods;

  const onSubmit = async (values: LoginFormValues) => {
    try {
      setLoading(true);
      const data = await login(values);
      setAuth(data);
      router.push("/admin/dashboard");
    } catch (error) {
      console.error("Login failed:", error);
      setError("root", {
        message: "Invalid email or password. Please try again.",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-theme={isLight ? "light" : "dark"}
      className={clsx(
        "relative flex min-h-screen items-center justify-center p-4 transition-colors duration-200",
        isLight
          ? "bg-[#f5f6fc] text-slate-900 [color-scheme:light]"
          : "bg-linear-to-b from-[#110a28] via-[#0d0822] to-[#090518] text-slate-100 [color-scheme:dark]",
      )}
    >
      {/* Theme toggle in top corner */}
      <div className="absolute top-5 right-5">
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
            QR
          </div>
          <CardTitle
            className={clsx(
              "text-2xl font-bold tracking-tight",
              isLight ? "text-slate-900" : "text-white",
            )}
          >
            Welcome Back
          </CardTitle>
          <p
            className={clsx(
              "text-xs",
              isLight ? "text-slate-500" : "text-purple-200/60",
            )}
          >
            Log in to manage your dynamic QR codes and analytics
          </p>
        </CardHeader>

        <FormProvider {...methods}>
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Global Error */}
              {errors.root && (
                <div className="rounded-lg border border-red-500/20 bg-red-500/10 p-3 text-xs font-medium text-red-500">
                  {errors.root.message}
                </div>
              )}

              <Field>
                <FieldLabel
                  className={clsx(
                    "text-xs font-semibold",
                    isLight ? "text-slate-700" : "text-purple-200",
                  )}
                >
                  Email
                </FieldLabel>
                <Input
                  {...register("email")}
                  placeholder="admin@example.com"
                  disabled={loading}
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

              <Field>
                <div className="flex items-center justify-between">
                  <FieldLabel
                    className={clsx(
                      "text-xs font-semibold",
                      isLight ? "text-slate-700" : "text-purple-200",
                    )}
                  >
                    Password
                  </FieldLabel>
                  <Link
                    href="/forgot-password"
                    className={clsx(
                      "inline-flex items-center gap-1 text-xs font-semibold transition hover:underline cursor-pointer",
                      isLight ? "text-purple-600 hover:text-purple-800" : "text-purple-300 hover:text-white",
                    )}
                  >
                    <KeyRound className={clsx("h-3 w-3", isLight ? "text-black" : "text-white")} />
                    Forgot password?
                  </Link>
                </div>
                <Input
                  type="password"
                  {...register("password")}
                  disabled={loading}
                  placeholder="••••••••"
                  className={clsx(
                    "h-10",
                    isLight
                      ? "border-slate-300 bg-white text-slate-900 focus:border-purple-600"
                      : "border-purple-500/30 bg-[#120a2a] text-slate-100 focus:border-purple-400 placeholder:text-purple-300/40",
                  )}
                />
                {errors.password && (
                  <FieldError className="text-xs text-rose-400">
                    {errors.password.message}
                  </FieldError>
                )}
              </Field>

              <Button
                type="submit"
                className="w-full h-11 bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all cursor-pointer"
                size="lg"
                disabled={loading}
              >
                <LogIn className="mr-2 h-4 w-4" />
                {loading ? "Signing in..." : "Login"}
              </Button>

              <div className="flex flex-col items-center gap-2.5 pt-3 text-center text-xs">
                <Link
                  href="/forgot-password"
                  className={clsx(
                    "inline-flex items-center justify-center gap-1.5 w-full py-2 px-3 rounded-lg border font-semibold text-xs transition cursor-pointer shadow-2xs",
                    isLight
                      ? "border-purple-200 bg-purple-50/70 text-purple-700 hover:bg-purple-100 hover:text-purple-900"
                      : "border-purple-500/20 bg-purple-950/30 text-purple-200 hover:bg-purple-900/40 hover:text-white",
                  )}
                >
                  <KeyRound className={clsx("h-3.5 w-3.5", isLight ? "text-black" : "text-white")} />
                  Forgot password?
                </Link>

                <Link
                  href="/signup"
                  className={clsx(
                    "font-medium transition hover:underline pt-0.5",
                    isLight ? "text-slate-500 hover:text-slate-800" : "text-purple-200/60 hover:text-purple-200",
                  )}
                >
                  Don&apos;t have an account? Sign up now
                </Link>
              </div>
            </form>
          </CardContent>
        </FormProvider>
      </Card>
    </div>
  );
}
