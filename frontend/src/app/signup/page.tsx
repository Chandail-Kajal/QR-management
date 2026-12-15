"use client";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Field, FieldError, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { api } from "@/lib/axios";
import {
  SignUpFormValues,
  signUpSchema,
} from "@/lib/validators/auth.validator";
import { IApiResponse } from "@/types";
import { yupResolver } from "@hookform/resolvers/yup";
import { AxiosError } from "axios";
import { Moon, Sun, UserPlus } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { FormProvider, useForm } from "react-hook-form";
import { toast } from "sonner";
import { useUIStore } from "@/stores/ui.store";
import { useMounted } from "@/hooks/use-mounted";
import clsx from "clsx";

export default function SignupPage() {
  const router = useRouter();
  const { theme, toggleTheme } = useUIStore();
  const mounted = useMounted();
  const [loading, setLoading] = useState(false);

  const isLight = mounted && theme === "light";

  const methods = useForm<SignUpFormValues>({
    resolver: yupResolver(signUpSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
    },
  });

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = methods;

  const onSubmit = async (values: SignUpFormValues) => {
    try {
      setLoading(true);

      await api.post("/auth/signup", {
        name: values.name,
        email: values.email,
        password: values.password,
      });

      toast.success("Account created successfully!");

      router.push("/login");
    } catch (error: unknown) {
      console.error(error);

      toast.error(
        (error as AxiosError<IApiResponse<{ data: unknown }>>)?.response?.data
          ?.message ?? "Unable to create account. Please try again.",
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
            QR
          </div>
          <CardTitle
            className={clsx(
              "text-2xl font-bold tracking-tight",
              isLight ? "text-slate-900" : "text-white",
            )}
          >
            Create Your Account
          </CardTitle>
          <p
            className={clsx(
              "text-xs",
              isLight ? "text-slate-500" : "text-purple-200/60",
            )}
          >
            Get started with dynamic QR codes and analytics
          </p>
        </CardHeader>

        <FormProvider {...methods}>
          <CardContent className="pt-4">
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              <Field>
                <FieldLabel
                  className={clsx(
                    "text-xs font-semibold",
                    isLight ? "text-slate-700" : "text-purple-200",
                  )}
                >
                  Name
                </FieldLabel>
                <Input
                  {...register("name")}
                  placeholder="Enter your name"
                  disabled={loading}
                  className={clsx(
                    "h-10",
                    isLight
                      ? "border-slate-300 bg-white text-slate-900 focus:border-purple-600"
                      : "border-purple-500/30 bg-[#120a2a] text-slate-100 focus:border-purple-400 placeholder:text-purple-300/40",
                  )}
                />
                <FieldError className="text-xs text-rose-400">
                  {errors.name?.message}
                </FieldError>
              </Field>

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
                  placeholder="Enter your email"
                  disabled={loading}
                  className={clsx(
                    "h-10",
                    isLight
                      ? "border-slate-300 bg-white text-slate-900 focus:border-purple-600"
                      : "border-purple-500/30 bg-[#120a2a] text-slate-100 focus:border-purple-400 placeholder:text-purple-300/40",
                  )}
                />
                <FieldError className="text-xs text-rose-400">
                  {errors.email?.message}
                </FieldError>
              </Field>

              <Field>
                <FieldLabel
                  className={clsx(
                    "text-xs font-semibold",
                    isLight ? "text-slate-700" : "text-purple-200",
                  )}
                >
                  Password
                </FieldLabel>
                <Input
                  type="password"
                  {...register("password")}
                  placeholder="Create a password"
                  disabled={loading}
                  className={clsx(
                    "h-10",
                    isLight
                      ? "border-slate-300 bg-white text-slate-900 focus:border-purple-600"
                      : "border-purple-500/30 bg-[#120a2a] text-slate-100 focus:border-purple-400 placeholder:text-purple-300/40",
                  )}
                />
                <FieldError className="text-xs text-rose-400">
                  {errors.password?.message}
                </FieldError>
              </Field>

              <Field>
                <FieldLabel
                  className={clsx(
                    "text-xs font-semibold",
                    isLight ? "text-slate-700" : "text-purple-200",
                  )}
                >
                  Confirm Password
                </FieldLabel>
                <Input
                  type="password"
                  {...register("confirmPassword")}
                  placeholder="Confirm your password"
                  disabled={loading}
                  className={clsx(
                    "h-10",
                    isLight
                      ? "border-slate-300 bg-white text-slate-900 focus:border-purple-600"
                      : "border-purple-500/30 bg-[#120a2a] text-slate-100 focus:border-purple-400 placeholder:text-purple-300/40",
                  )}
                />
                <FieldError className="text-xs text-rose-400">
                  {errors.confirmPassword?.message}
                </FieldError>
              </Field>

              <Button
                type="submit"
                className="h-11 w-full bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-600/25 hover:opacity-95 transition-all cursor-pointer"
                size="lg"
                disabled={loading}
              >
                <UserPlus className="mr-2 h-4 w-4" />
                {loading ? "Creating Account..." : "Sign Up"}
              </Button>

              <div className="pt-2 text-center text-xs">
                <Link
                  href="/login"
                  className={clsx(
                    "font-medium transition hover:underline",
                    isLight ? "text-purple-600" : "text-purple-300",
                  )}
                >
                  Already have an account? Login now
                </Link>
              </div>
            </form>
          </CardContent>
        </FormProvider>
      </Card>
    </div>
  );
}
