/* eslint-disable @typescript-eslint/no-unused-vars */
"use client";

import { useEffect, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Pencil,
  PlusCircle,
  AlertCircle,
  Zap,
} from "lucide-react";
import { useForm, Controller } from "react-hook-form";
import { yupResolver } from "@hookform/resolvers/yup";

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
import { Checkbox } from "@/components/ui/checkbox";
import {
  CreateSubPlanValues,
  createSubPlanYupSchema,
  UpdateSubPlanValues,
  updateSubPlanYupSchema,
} from "./validations";
import { ALL_QR_TYPES } from "@/lib/all-qr-types";
import clsx from "clsx";

interface SubPlanDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialValues?: Partial<CreateSubPlanValues>;
  loading?: boolean;
  onSubmit: (
    values: CreateSubPlanValues | UpdateSubPlanValues,
  ) => Promise<void> | void;
}

const STEPS = [
  {
    id: 1,
    title: "Basic Info",
    fields: [
      "name",
      "description",
      "price",
      "currency",
      "intervalValue",
      "intervalType",
    ],
  },
  {
    id: 2,
    title: "Usage Limits",
    fields: [
      "maxQRCodes",
      "maxTotalScans",
      "maxScansPerQR",
      "maxFolders",
      "maxQRsPerFolder",
      "maxFileUploads",
      "maxFileSizeMb",
      "maxCampaigns",
    ],
  },
  {
    id: 3,
    title: "Features & Types",
    fields: [
      "analyticsHistoryDays",
      "allowPasswordProtection",
      "allowedQRTypes",
    ],
  },
] as const;

export function SubPlanDialog({
  open,
  onOpenChange,
  mode,
  initialValues,
  loading = false,
  onSubmit,
}: SubPlanDialogProps) {
  const [currentStep, setCurrentStep] = useState<number>(1);
  const schema =
    mode === "create" ? createSubPlanYupSchema : updateSubPlanYupSchema;

  const {
    register,
    handleSubmit,
    reset,
    control,
    watch,
    setValue,
    trigger,
    formState: { errors },
  } = useForm<CreateSubPlanValues>({
    // @ts-expect-error schema type variance handled at runtime
    resolver: yupResolver(schema),
    defaultValues: {
      name: "",
      description: "",
      isFree: false,
      isActive: true,
      price: 0,
      currency: "USD",
      intervalType: "MONTHS",
      intervalValue: 1,
      maxQRCodes: null,
      maxTotalScans: null,
      maxScansPerQR: null,
      maxFolders: null,
      maxQRsPerFolder: null,
      maxFileUploads: null,
      maxFileSizeMb: null,
      maxCampaigns: null,
      allowedQRTypes: [],
      analyticsHistoryDays: null,
      allowPasswordProtection: false,
    },
  });

  const isFree = watch("isFree");
  const selectedQRTypes = watch("allowedQRTypes") || [];

  // Reset step & form state when dialog opens/closes
  useEffect(() => {
    if (open) {
      setCurrentStep(1);
      reset({
        name: initialValues?.name ?? "",
        description: initialValues?.description ?? "",
        isFree: initialValues?.isFree ?? false,
        isActive: initialValues?.isActive ?? true,
        price: initialValues?.price ?? 0,
        currency: initialValues?.currency ?? "USD",
        intervalType: initialValues?.intervalType ?? "MONTHS",
        intervalValue: initialValues?.intervalValue ?? 1,
        maxQRCodes: initialValues?.maxQRCodes ?? null,
        maxTotalScans: initialValues?.maxTotalScans ?? null,
        maxScansPerQR: initialValues?.maxScansPerQR ?? null,
        maxFolders: initialValues?.maxFolders ?? null,
        maxQRsPerFolder: initialValues?.maxQRsPerFolder ?? null,
        maxFileUploads: initialValues?.maxFileUploads ?? null,
        maxFileSizeMb: initialValues?.maxFileSizeMb ?? null,
        maxCampaigns: initialValues?.maxCampaigns ?? null,
        allowedQRTypes: initialValues?.allowedQRTypes ?? [],
        analyticsHistoryDays: initialValues?.analyticsHistoryDays ?? null,
        allowPasswordProtection:
          initialValues?.allowPasswordProtection ?? false,
      });
    }
  }, [initialValues, open, reset]);

  // Sync price to zero if plan is free
  useEffect(() => {
    if (isFree) {
      setValue("price", 0);
    }
  }, [isFree, setValue]);

  const handleNext = async () => {
    const fieldsToValidate = STEPS[currentStep - 1]
      .fields as unknown as (keyof CreateSubPlanValues)[];
    const isStepValid = await trigger(fieldsToValidate);

    if (isStepValid) {
      setCurrentStep((prev) => Math.min(prev + 1, STEPS.length));
    }
  };

  const handleBack = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const isValid = await trigger();
    if (isValid) {
      handleSubmit((values) => onSubmit(values))();
    } else {
      for (let i = 0; i < STEPS.length; i++) {
        const stepFields = STEPS[i]
          .fields as unknown as (keyof CreateSubPlanValues)[];
        const hasError = stepFields.some((field) => errors[field]);
        if (hasError) {
          setCurrentStep(i + 1);
          break;
        }
      }
    }
  };

  const handleQRTypeToggle = (type: string, checked: boolean) => {
    if (checked) {
      setValue("allowedQRTypes", [...selectedQRTypes, type]);
    } else {
      setValue(
        "allowedQRTypes",
        selectedQRTypes.filter((item) => item !== type),
      );
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="overflow-hidden border border-purple-500/30 bg-[#130b2e] p-0 text-slate-100 shadow-2xl shadow-purple-950/60 sm:max-w-2xl max-h-[90vh] overflow-y-auto">
        {/* Top accent gradient bar */}
        <div className="h-1 w-full bg-linear-to-r from-purple-500 via-fuchsia-500 to-indigo-500" />

        <div className="p-4 sm:p-6">
          <DialogHeader className="space-y-1.5 pb-2">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-purple-500/30 bg-purple-500/15 text-purple-300">
                {mode === "create" ? (
                  <PlusCircle className="h-5 w-5 text-fuchsia-400" />
                ) : (
                  <Pencil className="h-5 w-5 text-purple-300" />
                )}
              </div>
              <DialogTitle className="text-lg font-bold text-white">
                {mode === "create"
                  ? "Create Subscription Plan"
                  : "Edit Subscription Plan"}
              </DialogTitle>
            </div>

            <DialogDescription className="text-xs text-purple-200/60">
              {mode === "create"
                ? "Set up pricing, features, and quotas for a new plan tier."
                : "Modify the configuration and resource limits for this plan."}
            </DialogDescription>

            {/* Stepper Header Progress */}
            <div className="pt-4 pb-2">
              <div className="flex items-center justify-between">
                {STEPS.map((step, idx) => {
                  const isCompleted = currentStep > step.id;
                  const isCurrent = currentStep === step.id;

                  return (
                    <div key={step.id} className="flex-1 flex items-center">
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={async () => {
                            if (step.id < currentStep) {
                              setCurrentStep(step.id);
                            } else {
                              const isStepValid = await trigger(
                                STEPS[currentStep - 1]
                                  .fields as unknown as (keyof CreateSubPlanValues)[],
                              );
                              if (isStepValid) setCurrentStep(step.id);
                            }
                          }}
                          className={clsx(
                            "flex h-8 w-8 items-center justify-center rounded-xl text-xs font-bold transition-all cursor-pointer",
                            isCompleted
                              ? "bg-purple-600 text-white shadow-md shadow-purple-950/50"
                              : isCurrent
                                ? "bg-purple-500/20 text-white border-2 border-purple-400 shadow-md shadow-purple-950/40"
                                : "bg-[#0e0724] border border-purple-900/40 text-purple-300/40",
                          )}
                        >
                          {isCompleted ? <Check className="h-4 w-4" /> : step.id}
                        </button>
                        <span
                          className={clsx(
                            "text-xs font-semibold hidden sm:inline",
                            isCurrent
                              ? "text-white"
                              : isCompleted
                                ? "text-purple-300"
                                : "text-purple-300/40",
                          )}
                        >
                          {step.title}
                        </span>
                      </div>

                      {idx < STEPS.length - 1 && (
                        <div
                          className={clsx(
                            "h-[2px] flex-1 mx-3 transition-colors",
                            currentStep > step.id
                              ? "bg-purple-500"
                              : "bg-purple-900/30",
                          )}
                        />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </DialogHeader>

          <form onSubmit={handleFormSubmit} className="space-y-4 pt-2">
            {/* Error Banner if form has hidden errors in other steps */}
            {Object.keys(errors).length > 0 && (
              <div className="p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl flex items-center gap-2 text-rose-300 text-xs">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                <span>Some fields have errors. Please check previous steps.</span>
              </div>
            )}

            {/* STEP 1: Basic & Pricing */}
            {currentStep === 1 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Plan Name</label>
                  <Input
                    placeholder="e.g. Pro Monthly, Enterprise"
                    className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                    {...register("name")}
                  />
                  {errors.name && (
                    <p className="text-xs font-medium text-rose-400">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Description</label>
                  <Input
                    placeholder="Best for growing marketing teams and creators"
                    className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                    {...register("description")}
                  />
                  {errors.description && (
                    <p className="text-xs font-medium text-rose-400">
                      {errors.description.message}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-6 py-2">
                  <Controller
                    name="isFree"
                    control={control}
                    render={({ field }) => (
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="isFree"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                        <label
                          htmlFor="isFree"
                          className="text-xs font-semibold text-purple-200 cursor-pointer"
                        >
                          Free Plan Tier
                        </label>
                      </div>
                    )}
                  />

                  <Controller
                    name="isActive"
                    control={control}
                    render={({ field }) => (
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="isActive"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                        <label
                          htmlFor="isActive"
                          className="text-xs font-semibold text-purple-200 cursor-pointer"
                        >
                          Active for Registration
                        </label>
                      </div>
                    )}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Price</label>
                    <Input
                      type="number"
                      disabled={isFree}
                      placeholder="29"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400 disabled:opacity-50"
                      {...register("price")}
                    />
                    {errors.price && (
                      <p className="text-xs font-medium text-rose-400">
                        {errors.price.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Currency</label>
                    <select
                      {...register("currency")}
                      className="h-10 w-full rounded-xl border border-purple-500/30 bg-[#0e0724] px-3 text-sm text-white focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400"
                    >
                      <option value="USD" className="bg-[#130b2e] text-white">USD ($)</option>
                      <option value="INR" className="bg-[#130b2e] text-white">INR (₹)</option>
                      <option value="EUR" className="bg-[#130b2e] text-white">EUR (€)</option>
                      <option value="JPY" className="bg-[#130b2e] text-white">JPY (¥)</option>
                    </select>
                    {errors.currency && (
                      <p className="text-xs font-medium text-rose-400">
                        {errors.currency.message}
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Interval Value</label>
                    <Input
                      type="number"
                      placeholder="1"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...register("intervalValue")}
                    />
                    {errors.intervalValue && (
                      <p className="text-xs font-medium text-rose-400">
                        {errors.intervalValue.message}
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Interval Type</label>
                    <select
                      {...register("intervalType")}
                      className="h-10 w-full rounded-xl border border-purple-500/30 bg-[#0e0724] px-3 text-sm text-white focus:border-purple-400 focus:outline-none focus:ring-1 focus:ring-purple-400"
                    >
                      <option value="MONTHS" className="bg-[#130b2e] text-white">MONTHS</option>
                      <option value="DAYS" className="bg-[#130b2e] text-white">DAYS</option>
                    </select>
                    {errors.intervalType && (
                      <p className="text-xs font-medium text-rose-400">
                        {errors.intervalType.message}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* STEP 2: Usage Limits */}
            {currentStep === 2 && (
              <div className="space-y-4">
                <p className="text-xs text-purple-200/60">
                  Leave inputs blank or set to empty for unlimited quota access.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Max QR Codes</label>
                    <Input
                      type="number"
                      placeholder="Unlimited"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...register("maxQRCodes")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Max Total Scans</label>
                    <Input
                      type="number"
                      placeholder="Unlimited"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...register("maxTotalScans")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Max Scans / QR</label>
                    <Input
                      type="number"
                      placeholder="Unlimited"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...register("maxScansPerQR")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Max Folders</label>
                    <Input
                      type="number"
                      placeholder="Unlimited"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...register("maxFolders")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                      Max QRs / Folder
                    </label>
                    <Input
                      type="number"
                      placeholder="Unlimited"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...register("maxQRsPerFolder")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                      Max File Uploads
                    </label>
                    <Input
                      type="number"
                      placeholder="Unlimited"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...register("maxFileUploads")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                      Max File Size (MB)
                    </label>
                    <Input
                      type="number"
                      placeholder="Unlimited"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...register("maxFileSizeMb")}
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">Max Campaigns</label>
                    <Input
                      type="number"
                      placeholder="Unlimited"
                      className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                      {...register("maxCampaigns")}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: Features & Types */}
            {currentStep === 3 && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                    Analytics Retention (Days)
                  </label>
                  <Input
                    type="number"
                    placeholder="Unlimited"
                    className="h-10 rounded-xl border border-purple-500/30 bg-[#0e0724] px-3.5 text-sm text-white placeholder:text-purple-300/40 focus:border-purple-400 focus:ring-1 focus:ring-purple-400"
                    {...register("analyticsHistoryDays")}
                  />
                </div>

                <div className="pt-2">
                  <Controller
                    name="allowPasswordProtection"
                    control={control}
                    render={({ field }) => (
                      <div className="flex items-center space-x-2">
                        <Checkbox
                          id="allowPasswordProtection"
                          checked={field.value}
                          onCheckedChange={field.onChange}
                        />
                        <label
                          htmlFor="allowPasswordProtection"
                          className="text-xs font-semibold text-purple-200 cursor-pointer"
                        >
                          Allow Password Protection on QR Codes
                        </label>
                      </div>
                    )}
                  />
                </div>

                <div className="space-y-2 pt-2">
                  <label className="text-xs font-semibold uppercase tracking-wider text-purple-200/80">
                    Allowed QR Code Types
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 rounded-xl border border-purple-500/25 bg-[#0e0724] p-3.5">
                    {ALL_QR_TYPES.map((type) => {
                      const isChecked = selectedQRTypes.includes(type);

                      return (
                        <div key={type} className="flex items-center space-x-2">
                          <Checkbox
                            id={`type-${type}`}
                            checked={isChecked}
                            onCheckedChange={(checked) =>
                              handleQRTypeToggle(type, Boolean(checked))
                            }
                          />
                          <label
                            htmlFor={`type-${type}`}
                            className="text-xs font-medium text-purple-200/90 cursor-pointer"
                          >
                            {type}
                          </label>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            <DialogFooter className="mt-6 flex items-center justify-between border-t border-purple-900/40 pt-4">
              <Button
                type="button"
                variant="outline"
                className="h-9 rounded-xl border-purple-500/25 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50 hover:text-white"
                onClick={
                  currentStep === 1 ? () => onOpenChange(false) : handleBack
                }
              >
                {currentStep === 1 ? (
                  "Cancel"
                ) : (
                  <>
                    <ChevronLeft className="mr-1 h-4 w-4" /> Back
                  </>
                )}
              </Button>
              <div className="flex flex-row items-center justify-end gap-2">
                <Button
                  type="button"
                  onClick={handleNext}
                  variant="outline"
                  className="h-9 rounded-xl border-purple-500/25 bg-purple-950/40 text-purple-200 hover:bg-purple-900/50 hover:text-white"
                >
                  Next <ChevronRight className="ml-1 h-4 w-4" />
                </Button>
                <Button
                  type="submit"
                  disabled={loading || currentStep < STEPS.length}
                  className="h-9 rounded-xl bg-linear-to-r from-purple-600 to-indigo-600 font-bold text-white shadow-lg shadow-purple-950/50 transition-all hover:opacity-95 disabled:opacity-40"
                >
                  {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  {mode === "create" ? "Create Plan" : "Save Changes"}
                </Button>
              </div>
            </DialogFooter>
          </form>
        </div>
      </DialogContent>
    </Dialog>
  );
}
