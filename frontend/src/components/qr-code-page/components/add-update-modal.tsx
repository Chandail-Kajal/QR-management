/* eslint-disable @typescript-eslint/no-explicit-any */
"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  QrCode,
  Loader2,
  ArrowLeft,
  ArrowRight,
  Check,
  // UploadIcon as UploadCircle,
  LinkIcon,
  Contact,
  Mail,
  Wifi,
  MessageCircle,
  PhoneCall,
  StarIcon,
  HeartIcon,
  Folder,
  FileText,
  FileIcon,
  Camera,
  Globe,
  Briefcase,
  AtSign,
  Play,
  Music2,
  Share2,
} from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { createQRSchema } from "./validations";
import { QRType, TCreateQRDTO } from "@/types";
import { StepperHeader } from "./stepper";
import { usePlanQrTypes } from "@/hooks/use-plan-limits";
// import { useAuthStore } from "@/stores/auth.store";
import { toast } from "sonner";

interface QRDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: "create" | "edit";
  initialData?: TCreateQRDTO | null;
  loading?: boolean;
  onSubmit: (values: TCreateQRDTO) => Promise<void> | void;
  folderOptions: { label: string; value: number }[];
  onFolderSearch: (search: string) => void;
  showFolderOptions: boolean;
  folderSearchQuery: string;
  folderSearchLoading: boolean;
}

// Full premium configurations mapping visual aesthetics
export const QR_TYPE_CONFIGS = [
  {
    id: "URL",
    name: "URL",
    icon: <LinkIcon />,
    desc: "Link to any website",
    bg: "bg-blue-50 text-blue-600",
  },
  {
    id: "TEXT",
    name: "Text",
    icon: <FileText />,
    desc: "Plain text message",
    bg: "bg-slate-50 text-slate-700",
  },
  {
    id: "VCARD",
    name: "vCard",
    icon: <Contact />,
    desc: "Digital contact card",
    bg: "bg-amber-50 text-amber-700",
  },
  {
    id: "EMAIL",
    name: "Email",
    icon: <Mail />,
    desc: "Pre-filled email dispatcher",
    bg: "bg-emerald-50 text-emerald-700",
  },
  {
    id: "WIFI",
    name: "WiFi",
    icon: <Wifi />,
    desc: "Auto-connect network",
    bg: "bg-orange-50 text-orange-700",
  },
  {
    id: "SMS",
    name: "SMS",
    icon: <MessageCircle />,
    desc: "Pre-filled text message",
    bg: "bg-rose-50 text-rose-700",
  },
  {
    id: "PHONE",
    name: "Phone",
    icon: <PhoneCall />,
    desc: "Direct call action",
    bg: "bg-lime-50 text-lime-700",
  },
  {
    id: "FILE",
    name: "File",
    icon: <FileIcon />,
    desc: "Downloadable file link",
    bg: "bg-violet-50 text-violet-700",
  },
  {
    id: "GOOGLE_REVIEW",
    name: "G. Review",
    icon: <StarIcon />,
    desc: "Google review optimization",
    bg: "bg-teal-50 text-teal-700",
  },
  {
    id: "WHATSAPP",
    name: "WhatsApp",
    icon: <HeartIcon />,
    desc: "Instant text conversation",
    bg: "bg-green-50 text-green-700",
  },
  {
    id: "INSTAGRAM",
    name: "Instagram",
    icon: <Camera />,
    desc: "Instagram profile link",
    bg: "bg-pink-50 text-pink-700",
  },
  {
    id: "FACEBOOK",
    name: "Facebook",
    icon: <Globe />,
    desc: "Facebook page link",
    bg: "bg-blue-50 text-blue-700",
  },
  {
    id: "LINKEDIN",
    name: "LinkedIn",
    icon: <Briefcase />,
    desc: "Professional profile link",
    bg: "bg-sky-50 text-sky-700",
  },
  {
    id: "X",
    name: "X (Twitter)",
    icon: <AtSign />,
    desc: "X / Twitter profile link",
    bg: "bg-gray-50 text-gray-700",
  },
  {
    id: "YOUTUBE",
    name: "YouTube",
    icon: <Play />,
    desc: "YouTube channel link",
    bg: "bg-red-50 text-red-700",
  },
  {
    id: "TIKTOK",
    name: "TikTok",
    icon: <Music2 />,
    desc: "TikTok profile link",
    bg: "bg-fuchsia-50 text-fuchsia-700",
  },
  {
    id: "SOCIAL",
    name: "Social Media",
    icon: <Share2 />,
    desc: "Other platforms (Pinterest, Snapchat, Reddit...)",
    bg: "bg-indigo-50 text-indigo-700",
  },
] as const;

export function QrModalForm({
  open,
  onOpenChange,
  mode,
  initialData,
  loading = false,
  onSubmit,
  onFolderSearch,
  folderOptions,
  showFolderOptions,
  folderSearchQuery,
  folderSearchLoading,
}: QRDialogProps) {
  const ALLOWED_QR_TYPES = usePlanQrTypes();
  // QR Customization stage commented out to enforce 2-stage QR creation (Choose Type -> Configure Content)
  // const sub = useAuthStore((s) => s.subscription);
  // const isDesignAllowed = sub?.allowCustomDesign;
  // const lastStep = isDesignAllowed ? 2 : 1;
  const lastStep = 1;

  const [step, setStep] = useState<number>(0);

  const [selectedFolder, setSelectedFolder] = useState<string>("Demo");
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const AUTO_COMPRESS_THRESHOLD_BYTES = 10 * 1024 * 1024;
  const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024;
  // const [qrColor, setQrColor] = useState<string>("#1E1756");
  // const [bgColor, setBgColor] = useState<string>("#FFFFFF");
  // const [dotStyle, setDotStyle] = useState<string>("Square");
  // const [exportSize, setExportSize] = useState<string>("600px");

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    // trigger,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(createQRSchema),
    defaultValues: {
      name: "",
      type: "URL" as QRType,
      status: "ACTIVE",
      scanLimit: null,
      content: {
        url: "",
      },
    },
  });

  const type = watch("type");
  const contentErrors = (errors.content ?? {}) as Record<string, { message?: string }>;

  useEffect(() => {
    setSelectedFile(null);
    if (initialData) {
      reset({
        ...initialData,
        status: initialData.isActive === false ? "PAUSED" : "ACTIVE",
      });
    } else {
      reset({
        name: "",
        type: "URL",
        status: "ACTIVE",
        scanLimit: null,
        content: { url: "" },
      });
    }
    setStep(0);
  }, [initialData, open, reset]);

  const onTypeChange = (value: QRType) => {
    setSelectedFile(null);
    setValue("type", value);
    switch (value) {
      case "URL":
        setValue("content", { url: "" });
        break;
      case "TEXT":
        setValue("content", { text: "" });
        break;
      case "EMAIL":
        setValue("content", { email: "", subject: "", body: "" });
        break;
      case "PHONE":
        setValue("content", { phone: "" });
        break;
      case "SMS":
        setValue("content", { phone: "", message: "" });
        break;
      case "WIFI":
        setValue("content", { ssid: "", password: "", encryption: "WPA2" });
        break;
      case "VCARD":
        setValue("content", {
          firstName: "",
          lastName: "",
          phone: "",
          email: "",
        });
        break;
      case "WHATSAPP":
        setValue("content", { phone: "", message: "" });
        break;
      case "FILE":
        setValue("content", { url: "", fileName: "", fileId: null });
        break;
      case "GOOGLE_REVIEW":
        setValue("content", { placeId: "", reviewUrl: "" });
        break;
      case "INSTAGRAM":
        setValue("content", { username: "", url: "" });
        break;
      case "FACEBOOK":
        setValue("content", { pageName: "", url: "" });
        break;
      case "LINKEDIN":
        setValue("content", { profileName: "", url: "" });
        break;
      case "X":
        setValue("content", { username: "", url: "" });
        break;
      case "YOUTUBE":
        setValue("content", { channelName: "", url: "" });
        break;
      case "TIKTOK":
        setValue("content", { username: "", url: "" });
        break;
      case "SOCIAL":
        setValue("content", {
          platform: "Pinterest",
          username: "",
          url: "",
        });
        break;
    }
  };

  const handleValidSubmit = (formValues: any) => {
    const content = { ...(formValues.content || {}) };
    delete content.hasPendingUpload;

    // Auto-build Google Review URL from Place ID if user only supplied Place ID
    if (formValues.type === "GOOGLE_REVIEW" && !content.reviewUrl && content.placeId) {
      content.reviewUrl = `https://search.google.com/local/writereview?placeid=${encodeURIComponent(
        String(content.placeId).trim(),
      )}`;
    }

    const folderId =
      initialData?.folderId ??
      (showFolderOptions && selectedFolder && !isNaN(Number(selectedFolder))
        ? Number(selectedFolder)
        : undefined);

    const payload: TCreateQRDTO = {
      name: formValues.name,
      type: formValues.type,
      content,
      scanLimit: formValues.scanLimit ?? null,
      isActive: formValues.status !== "PAUSED",
      ...(folderId ? { folderId } : {}),
      ...(formValues.type === "FILE" && selectedFile ? { file: selectedFile } : {}),
    };

    onSubmit(payload);
  };

  const handleInvalidSubmit = (formErrors: any) => {
    const firstContentErr =
      formErrors?.content &&
      Object.values(formErrors.content).find((e: any) => e?.message);
    const msg =
      formErrors?.name?.message ||
      (firstContentErr as any)?.message ||
      "Please fill in all required fields correctly.";
    toast.error(msg);
  };

  const handleNextStep = async () => {
    if (step === 0) {
      setStep(1);
      return;
    }

    /* Customization step commented out for 2-stage creation flow
    if (step === 1) {
      const isValid = await trigger(["name", "content"]);

      if (!isValid) return;

      if (isDesignAllowed) {
        setStep(2);
      } else {
        handleSubmit(handleValidSubmit, handleInvalidSubmit)();
      }
    }
    */
  };

  const handlePrevStep = () => {
    if (step > 0) setStep((prev) => prev - 1);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="border border-black/10 bg-white p-0 shadow-2xl md:max-w-3xl max-h-[92dvh] sm:min-h-[70vh] overflow-hidden rounded-xl flex flex-col gap-0">
        <DialogHeader className="space-y-1 px-4 sm:px-6 py-3.5 sm:py-4 border-b border-gray-100 bg-white shrink-0">
          <DialogTitle className="text-gray-900 flex items-center gap-2 text-lg font-semibold">
            <QrCode className="text-indigo-600 h-5 w-5" />
            {mode === "create"
              ? "Create Premium QR Code"
              : "Update Dynamic Workspace QR"}
          </DialogTitle>
          <DialogDescription className="text-gray-500 text-xs">
            {mode === "create"
              ? "Generate a customizable, actionable dynamic workflow asset."
              : "Modify active routing structural target pathways rules."}
          </DialogDescription>
        </DialogHeader>

        <div className="w-full bg-accent/10 flex items-center justify-center px-3 sm:px-6 py-3 sm:py-4 overflow-x-auto shrink-0">
          <StepperHeader
            currentStep={step}
            onStepChange={(targetStep) => setStep(targetStep)}
            steps={[
              { title: "Choose Type" },
              { title: "Configure Content" },
              // ...(isDesignAllowed ? [{ title: "Customize Design" }] : []),
            ]}
          />
        </div>

        <div className="w-full px-4 sm:px-6 py-4 sm:py-5 flex-1 min-h-0 overflow-y-auto bg-white">
          {step === 0 && (
            <div className="space-y-5 animate-in fade-in-50 duration-150">
              <div>
                <h4 className="text-2xs font-bold tracking-wider text-gray-400 uppercase mb-3">
                  Select QR Code Objective
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {QR_TYPE_CONFIGS.filter((q) =>
                    ALLOWED_QR_TYPES.includes(q.id),
                  ).map((cfg) => (
                    <div
                      key={cfg.id}
                      onClick={() => onTypeChange(cfg.id as QRType)}
                      className={`border p-3 rounded-xl flex flex-col items-center gap-2 cursor-pointer transition-all duration-200 bg-white group hover:-translate-y-0.5 hover:shadow-sm ${
                        type === cfg.id
                          ? "border-indigo-600 ring-2 ring-indigo-600/10 bg-indigo-50/20"
                          : "border-gray-200/80 hover:border-indigo-400"
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-lg flex items-center justify-center text-xl shadow-inner ${cfg.bg}`}
                      >
                        {cfg.icon}
                      </div>
                      <span className="text-xs font-semibold text-gray-900">
                        {cfg.name}
                      </span>
                      <p className="text-3xs text-gray-400 text-center leading-tight tracking-tight px-1">
                        {cfg.desc}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              {showFolderOptions && (
                <div className="pt-2 border-t border-gray-100">
                  <h4 className="text-2xs font-bold tracking-wider text-gray-400 uppercase mb-3">
                    Search Folder
                    <Input
                      placeholder="Search folder minimum 3 characters..."
                      className="h-10 border-gray-200 rounded-lg focus-visible:ring-indigo-500 focus-visible:border-indigo-500"
                      value={folderSearchQuery}
                      onChange={(e) => {
                        onFolderSearch(e.target.value);
                      }}
                    />
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {folderSearchLoading && <div>Loading...</div>}
                    {!folderOptions?.length && !folderSearchLoading ? (
                      <div className="border border-border rounded-md p-2 w-full">
                        No folders present
                      </div>
                    ) : (
                      folderOptions?.map((folder) => (
                        <button
                          key={folder.value}
                          type="button"
                          onClick={() =>
                            setSelectedFolder(String(folder.value))
                          }
                          className={`text-xs px-3 py-1.5 rounded-full border transition-all duration-150 flex items-center gap-1.5 ${
                            selectedFolder === String(folder.value)
                              ? "bg-linear-to-r from-indigo-600 to-indigo-500 text-white border-transparent shadow-sm shadow-indigo-600/20"
                              : "bg-white border-gray-200 text-gray-600 hover:border-indigo-400 hover:text-indigo-600"
                          }`}
                        >
                          <span>
                            <Folder />
                          </span>{" "}
                          {folder.label}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {step === 1 && (
            <div className="space-y-4 animate-in fade-in-50 duration-150">
              <h4 className="text-2xs font-bold tracking-wider text-gray-400 uppercase mb-1">
                Target Structural Configuration
              </h4>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5 md:col-span-2">
                  <label className="text-xs font-semibold text-gray-700 tracking-wide">
                    QR Profile Display Name *
                  </label>
                  <Input
                    placeholder="e.g. Q3 Strategic Asset Link"
                    className="h-10 border-gray-200 rounded-lg focus-visible:ring-indigo-500 focus-visible:border-indigo-500"
                    {...register("name")}
                  />
                  {errors.name && (
                    <p className="text-rose-600 text-xs mt-0.5">
                      {errors.name.message}
                    </p>
                  )}
                </div>

                {type === "URL" && (
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-gray-700 tracking-wide">
                      Routing Destination URL *
                    </label>
                    <Input
                      placeholder="https://yourbrand.com/target-path"
                      className="h-10 border-gray-200 rounded-lg"
                      {...register("content.url")}
                    />
                    {contentErrors?.url?.message && (
                      <p className="text-rose-600 text-xs mt-0.5">
                        {contentErrors.url.message}
                      </p>
                    )}
                    <span className="text-3xs text-gray-400 mt-0.5">
                      Destination target pathway metadata must validate using
                      standard security protocols TLS/HTTPS patterns.
                    </span>
                  </div>
                )}

                {type === "EMAIL" && (
                  <div className="flex flex-col gap-3 md:col-span-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700 tracking-wide">
                        Recipient Email Address *
                      </label>
                      <Input
                        placeholder="corporate@workspace.io"
                        className="h-10 border-gray-200 rounded-lg"
                        {...register("content.email")}
                      />
                      {contentErrors?.email?.message && (
                        <p className="text-rose-600 text-xs mt-0.5">
                          {contentErrors.email.message}
                        </p>
                      )}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700 tracking-wide">
                          Default Action Subject Line
                        </label>
                        <Input
                          placeholder="Inquiry from QR Vector"
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.subject")}
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700 tracking-wide">
                          Pre-populated Body Context
                        </label>
                        <Input
                          placeholder="Type message frame..."
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.body")}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {type === "WIFI" && (
                  <div className="flex flex-col gap-3 md:col-span-2">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="flex flex-col gap-1.5 md:col-span-1">
                        <label className="text-xs font-semibold text-gray-700 tracking-wide">
                          Network SSID *
                        </label>
                        <Input
                          placeholder="Office_5G_Secure"
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.ssid")}
                        />
                        {contentErrors?.ssid?.message && (
                          <p className="text-rose-600 text-xs mt-0.5">
                            {contentErrors.ssid.message}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5 md:col-span-1">
                        <label className="text-xs font-semibold text-gray-700 tracking-wide">
                          Passphrase Secret
                        </label>
                        <Input
                          type="password"
                          placeholder="••••••••"
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.password")}
                        />
                      </div>
                      <div className="flex flex-col gap-1.5 md:col-span-1">
                        <label className="text-xs font-semibold text-gray-700 tracking-wide">
                          Cipher Protection
                        </label>
                        <Select
                          value={watch("content.encryption") || "WPA2"}
                          onValueChange={(v) =>
                            setValue("content.encryption", v)
                          }
                        >
                          <SelectTrigger className="h-10 border-gray-200 rounded-lg">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="WPA">WPA</SelectItem>
                            <SelectItem value="WPA2">WPA2</SelectItem>
                            <SelectItem value="WEP">WEP</SelectItem>
                            <SelectItem value="NONE">
                              Unsecured (None)
                            </SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                )}

                {type === "VCARD" && (
                  <div className="flex flex-col gap-3 md:col-span-2">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700">
                          Given Name *
                        </label>
                        <Input
                          placeholder="Kajal"
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.firstName")}
                        />
                        {contentErrors?.firstName?.message && (
                          <p className="text-rose-600 text-xs mt-0.5">
                            {contentErrors.firstName.message}
                          </p>
                        )}
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700">
                          Family Name
                        </label>
                        <Input
                          placeholder="Chandel"
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.lastName")}
                        />
                      </div>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700">
                          Mobile Contact Vector
                        </label>
                        <Input
                          placeholder="+91 99999 00000"
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.phone")}
                        />
                      </div>
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700">
                          Digital Mailbox
                        </label>
                        <Input
                          placeholder="kajal@brand.in"
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.email")}
                        />
                      </div>
                    </div>
                  </div>
                )}

                {(type === "PHONE" ||
                  type === "SMS" ||
                  type === "WHATSAPP") && (
                  <div className="flex flex-col gap-3 md:col-span-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700">
                        Destination Phone Number Vector *
                      </label>
                      <Input
                        placeholder="+1 (555) 019-2834"
                        className="h-10 border-gray-200 rounded-lg"
                        {...register("content.phone")}
                      />
                      {contentErrors?.phone?.message && (
                        <p className="text-rose-600 text-xs mt-0.5">
                          {contentErrors.phone.message}
                        </p>
                      )}
                    </div>
                    {type !== "PHONE" && (
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700">
                          Predefined Payload Message Text
                        </label>
                        <Input
                          placeholder="Hello, I want to request access permissions..."
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.message")}
                        />
                      </div>
                    )}
                  </div>
                )}

                {type === "TEXT" && (
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-xs font-semibold text-gray-700 tracking-wide">
                      Text Content *
                    </label>
                    <Input
                      placeholder="Enter your text message..."
                      className="h-10 border-gray-200 rounded-lg"
                      {...register("content.text")}
                    />
                    {contentErrors?.text?.message && (
                      <p className="text-rose-600 text-xs mt-0.5">
                        {contentErrors.text.message}
                      </p>
                    )}
                  </div>
                )}

                {type === "FILE" && (
                  <div className="flex flex-col gap-3 md:col-span-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700 tracking-wide">
                        Upload File (Max 15MB) *
                      </label>
                      <label className="flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-indigo-200 bg-indigo-50/25 px-4 py-5 text-center transition hover:border-indigo-400 hover:bg-indigo-50/45 cursor-pointer">
                        <FileIcon className="h-6 w-6 text-indigo-600" />
                        <span className="text-xs font-semibold text-gray-800">
                          {selectedFile
                            ? selectedFile.name
                            : watch("content.originalName") || watch("content.fileName")
                              ? `Current file: ${watch("content.originalName") || watch("content.fileName")}`
                              : "Click to choose a file from your device"}
                        </span>
                        <span className="text-3xs text-gray-500">
                          {selectedFile
                            ? selectedFile.size > AUTO_COMPRESS_THRESHOLD_BYTES
                              ? `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB selected (will be automatically compressed)`
                              : `${(selectedFile.size / (1024 * 1024)).toFixed(2)} MB selected`
                            : "PDF, images, docs, audio, video, or archives up to 15 MB (10–15 MB auto-compressed)"}
                        </span>
                        <input
                          type="file"
                          className="sr-only"
                          onChange={(e) => {
                            const file = e.target.files?.[0] ?? null;
                            if (!file) return;
                            if (file.size > MAX_FILE_SIZE_BYTES) {
                              toast.error("File size exceeds the 15MB upload limit.");
                              e.target.value = "";
                              return;
                            }
                            setSelectedFile(file);
                            setValue("content.hasPendingUpload", true, {
                              shouldValidate: true,
                            });
                            if (!watch("content.fileName")) {
                              setValue("content.fileName", file.name);
                            }
                          }}
                        />
                      </label>
                      {selectedFile && (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedFile(null);
                            setValue("content.hasPendingUpload", false, {
                              shouldValidate: true,
                            });
                          }}
                          className="self-start text-xs font-medium text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove selected file
                        </button>
                      )}
                      {contentErrors?.url?.message && (
                        <p className="text-rose-600 text-xs mt-0.5">
                          {contentErrors.url.message}
                        </p>
                      )}
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700 tracking-wide">
                        File Display Label (Optional)
                      </label>
                      <Input
                        placeholder="Product Brochure PDF"
                        className="h-10 border-gray-200 rounded-lg"
                        {...register("content.fileName")}
                      />
                    </div>
                  </div>
                )}

                {type === "GOOGLE_REVIEW" && (
                  <div className="flex flex-col gap-3 md:col-span-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700 tracking-wide">
                        Google Place ID
                      </label>
                      <Input
                        placeholder="ChIJ... (or fill Review URL below)"
                        className="h-10 border-gray-200 rounded-lg"
                        {...register("content.placeId")}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700 tracking-wide">
                        Google Review URL *
                      </label>
                      <Input
                        placeholder="https://search.google.com/local/writereview?placeid=..."
                        className="h-10 border-gray-200 rounded-lg"
                        {...register("content.reviewUrl")}
                      />
                      {contentErrors?.reviewUrl?.message && (
                        <p className="text-rose-600 text-xs mt-0.5">
                          {contentErrors.reviewUrl.message}
                        </p>
                      )}
                      <span className="text-3xs text-gray-400">
                        Provide a Google Review URL or a Place ID (auto-builds the Google review link).
                      </span>
                    </div>
                  </div>
                )}

                {(type === "INSTAGRAM" ||
                  type === "FACEBOOK" ||
                  type === "LINKEDIN" ||
                  type === "X" ||
                  type === "YOUTUBE" ||
                  type === "TIKTOK") && (
                  <div className="flex flex-col gap-3 md:col-span-2">
                    {(type === "INSTAGRAM" ||
                      type === "X" ||
                      type === "TIKTOK") && (
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700 tracking-wide">
                          Username
                        </label>
                        <Input
                          placeholder="@username"
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.username")}
                        />
                      </div>
                    )}
                    {(type === "FACEBOOK" || type === "LINKEDIN") && (
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700 tracking-wide">
                          {type === "FACEBOOK" ? "Page Name" : "Profile Name"}
                        </label>
                        <Input
                          placeholder={type === "FACEBOOK" ? "My Page" : "John Doe"}
                          className="h-10 border-gray-200 rounded-lg"
                          {...register(type === "FACEBOOK" ? "content.pageName" : "content.profileName")}
                        />
                      </div>
                    )}
                    {type === "YOUTUBE" && (
                      <div className="flex flex-col gap-1.5">
                        <label className="text-xs font-semibold text-gray-700 tracking-wide">
                          Channel Name
                        </label>
                        <Input
                          placeholder="My Channel"
                          className="h-10 border-gray-200 rounded-lg"
                          {...register("content.channelName")}
                        />
                      </div>
                    )}
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700 tracking-wide">
                        Profile URL *
                      </label>
                      <Input
                        placeholder="https://..."
                        className="h-10 border-gray-200 rounded-lg"
                        {...register("content.url")}
                      />
                      {contentErrors?.url?.message && (
                        <p className="text-rose-600 text-xs mt-0.5">
                          {contentErrors.url.message}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {type === "SOCIAL" && (
                  <div className="flex flex-col gap-3 md:col-span-2">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700 tracking-wide">
                        Social Platform *
                      </label>
                      <Select
                        value={watch("content.platform") || "Pinterest"}
                        onValueChange={(v: string) =>
                          setValue("content.platform", v)
                        }
                      >
                        <SelectTrigger className="h-10 border-gray-200 rounded-lg">
                          <SelectValue placeholder="Select pending platform" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Pinterest">Pinterest</SelectItem>
                          <SelectItem value="Snapchat">Snapchat</SelectItem>
                          <SelectItem value="Reddit">Reddit</SelectItem>
                          <SelectItem value="Threads">Threads</SelectItem>
                          <SelectItem value="Telegram">Telegram</SelectItem>
                          <SelectItem value="Discord">Discord</SelectItem>
                          <SelectItem value="Twitch">Twitch</SelectItem>
                          <SelectItem value="GitHub">GitHub</SelectItem>
                          <SelectItem value="Medium">Medium</SelectItem>
                          <SelectItem value="Tumblr">Tumblr</SelectItem>
                          <SelectItem value="Spotify">Spotify</SelectItem>
                          <SelectItem value="Other">Other / Website</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700 tracking-wide">
                        Username / Profile Name
                      </label>
                      <Input
                        placeholder="@username or profile name"
                        className="h-10 border-gray-200 rounded-lg"
                        {...register("content.username")}
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-xs font-semibold text-gray-700 tracking-wide">
                        Profile URL *
                      </label>
                      <Input
                        placeholder="https://..."
                        className="h-10 border-gray-200 rounded-lg"
                        {...register("content.url")}
                      />
                      {contentErrors?.url?.message && (
                        <p className="text-rose-600 text-xs mt-0.5">
                          {contentErrors.url.message}
                        </p>
                      )}
                    </div>
                  </div>
                )}
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    Hard Scan Throttling Limit
                  </label>
                  <Input
                    type="number"
                    placeholder="No restriction thresholds (Unlimited)"
                    className="h-10 border-gray-200 rounded-lg"
                    value={watch("scanLimit") ?? ""}
                    onChange={(e) => {
                      const value = e.target.value;
                      setValue(
                        "scanLimit",
                        value === "" ? null : Number(value),
                      );
                    }}
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-semibold text-gray-700">
                    Fallback Routing Rule Redirect Status
                  </label>
                  <Select
                    value={watch("status") || "ACTIVE"}
                    onValueChange={(v: any) => setValue("status", v)}
                  >
                    <SelectTrigger className="h-10 border-gray-200 rounded-lg">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACTIVE">
                        Direct Live Redirect (Active)
                      </SelectItem>
                      <SelectItem value="PAUSED">
                        Hold Routing Rules (Paused / Inactive)
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Step 2 (Stage 3): Customization commented out per 2-stage QR creation flow
          {step === 2 && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 animate-in fade-in-50 duration-150">
              <div className="space-y-4">
                <div>
                  <h4 className="text-2xs font-bold tracking-wider text-gray-400 uppercase mb-2">
                    QR Vector Core Palette
                  </h4>
                  <div className="flex items-center gap-2 flex-wrap">
                    {[
                      "#1E1756",
                      "#4340C4",
                      "#0F6E56",
                      "#D85A30",
                      "#854F0B",
                      "#000000",
                    ].map((color) => (
                      <div
                        key={color}
                        onClick={() => setQrColor(color)}
                        style={{ backgroundColor: color }}
                        className={`w-7 h-7 rounded-lg cursor-pointer transition-transform relative ${
                          qrColor === color
                            ? "scale-110 ring-2 ring-indigo-500 ring-offset-2"
                            : "hover:scale-105"
                        }`}
                      />
                    ))}
                    <input
                      type="color"
                      value={qrColor}
                      onChange={(e) => setQrColor(e.target.value)}
                      className="w-7 h-7 rounded-lg border border-gray-200 cursor-pointer p-0.5 overflow-hidden"
                    />
                  </div>
                </div>

                <div>
                  <h4 className="text-2xs font-bold tracking-wider text-gray-400 uppercase mb-2">
                    Matrix Node Dot Style
                  </h4>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      "Square",
                      "Dots",
                      "Rounded",
                      "Diamond",
                      "Star",
                      "Heart",
                    ].map((style) => (
                      <button
                        key={style}
                        type="button"
                        onClick={() => setDotStyle(style)}
                        className={`text-xs p-2 rounded-lg border font-medium transition-all text-center ${
                          dotStyle === style
                            ? "border-indigo-600 bg-indigo-50 text-indigo-700 shadow-2xs"
                            : "border-gray-200 text-gray-600 hover:bg-slate-50"
                        }`}
                      >
                        {style}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-2xs font-bold tracking-wider text-gray-400 uppercase mb-2">
                    Export Vector Canvas Dimension
                  </h4>
                  <div className="flex gap-2">
                    {["300px", "600px", "1200px", "SVG"].map((size) => (
                      <button
                        key={size}
                        type="button"
                        onClick={() => setExportSize(size)}
                        className={`text-xs px-3 py-1.5 rounded-lg border font-medium flex-1 transition-all text-center ${
                          exportSize === size
                            ? "bg-gradient-to-b from-indigo-600 to-indigo-500 text-white border-transparent shadow-xs"
                            : "bg-white border-gray-200 text-gray-600 hover:bg-slate-50"
                        }`}
                      >
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-2xs font-bold tracking-wider text-gray-400 uppercase mb-1.5">
                    Centerpiece Watermark Overlay
                  </h4>
                  <div className="border border-dashed border-indigo-200 rounded-xl p-3 text-center cursor-pointer bg-indigo-50/20 group hover:bg-indigo-50/40 transition-colors">
                    <UploadCircle className="h-6 w-6 text-indigo-500 mx-auto mb-1 group-hover:scale-105 transition-transform" />
                    <span className="text-xs font-semibold text-indigo-700 block">
                      Drop asset workspace logo here
                    </span>
                    <span className="text-3xs text-gray-400">
                      Supports transparent alpha channel PNG or SVG (Max 2MB)
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex flex-col">
                <h4 className="text-2xs font-bold tracking-wider text-gray-400 uppercase mb-2">
                  Live Raster Viewport
                </h4>
                <div className="flex-1 bg-slate-50 border border-dashed border-indigo-100 rounded-2xl p-5 flex flex-col items-center justify-center gap-3">
                  <div
                    style={{ backgroundColor: bgColor }}
                    className="w-36 h-36 rounded-2xl flex items-center justify-center border-2 border-indigo-600/10 shadow-md transition-all relative"
                  >
                    <span
                      style={{ color: qrColor }}
                      className="text-6xl select-none font-light"
                    >
                      ⬡
                    </span>
                    <div className="absolute bottom-2 text-4xs font-bold px-2 py-0.5 rounded-full bg-slate-900 text-white tracking-widest uppercase scale-90">
                      {dotStyle}
                    </div>
                  </div>
                  <p className="text-3xs text-gray-400 text-center px-4 leading-tight">
                    Rasterization modifications modify paths instantly.
                    Real-time configuration validation pipeline status.
                  </p>
                  <div className="flex gap-1.5 w-full max-w-xs mt-1">
                    <Button
                      type="button"
                      variant="outline"
                      className="h-7 text-3xs font-medium bg-white flex-1 rounded-md shadow-2xs"
                    >
                      ⬇ PNG
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      className="h-7 text-3xs font-medium bg-white flex-1 rounded-md shadow-2xs"
                    >
                      ⬇ SVG
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          )}
          */}
        </div>

        <form
          onSubmit={handleSubmit(handleValidSubmit, handleInvalidSubmit)}
        >
          <DialogFooter className="mx-0 mb-0 px-4 sm:px-6 py-3.5 sm:py-4 h-auto border-t border-gray-100 bg-slate-50 flex flex-row flex-wrap items-center justify-between gap-2 sm:justify-between shrink-0">
            <div className="flex items-center ">
              {step > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  onClick={handlePrevStep}
                  className="h-9 text-xs text-gray-600 border border-gray-200/80 hover:bg-white bg-transparent rounded-lg flex items-center gap-1.5 px-3"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                className="h-9 text-xs bg-white text-gray-700 border-gray-200 hover:bg-gray-50 rounded-lg px-4"
              >
                Cancel
              </Button>

              {step < lastStep ? (
                <Button
                  type="button"
                  onClick={handleNextStep}
                  className="h-9 text-xs bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-lg shadow-sm shadow-indigo-600/10 flex items-center gap-1 px-4"
                >
                  Next Stage <ArrowRight className="h-3.5 w-3.5 ml-1" />
                </Button>
              ) : (
                <Button
                  type="submit"
                  disabled={loading}
                  className="h-9 text-xs bg-linear-to-b from-indigo-600 to-indigo-500 hover:from-indigo-700 hover:to-indigo-600 text-white font-semibold rounded-lg shadow-md shadow-indigo-600/15 flex items-center gap-1.5 px-5"
                >
                  {loading ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      {mode === "create"
                        ? "Generate Vector Assets"
                        : "Commit System Changes"}
                    </>
                  )}
                </Button>
              )}
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
