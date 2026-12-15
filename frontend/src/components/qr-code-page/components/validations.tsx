import { QRStatus, QRType } from "@/types";
import { z } from "zod";

const emptyToUndefined = (val: unknown) => {
  if (typeof val !== "string") return val;
  const trimmed = val.trim();
  return trimmed === "" ? undefined : trimmed;
};

const normalizeUrlValue = (val: unknown) => {
  const cleaned = emptyToUndefined(val);
  if (typeof cleaned !== "string") return cleaned;
  if (/^[a-zA-Z][a-zA-Z\d+\-.]*:\/\//.test(cleaned)) return cleaned;
  return `https://${cleaned}`;
};

const requiredUrl = (message: string) =>
  z.preprocess(normalizeUrlValue, z.string().url(message));

const optionalUrl = (message: string) =>
  z.preprocess(normalizeUrlValue, z.string().url(message).optional());

const optionalEmail = () =>
  z.preprocess(emptyToUndefined, z.string().email("Invalid email").optional());

const urlSchema = z.object({
  url: requiredUrl("Valid URL is required"),
});

const textSchema = z.object({
  text: z.string().trim().min(1, "Text content is required"),
});

const emailSchema = z.object({
  email: z.string().trim().email("Valid recipient email is required"),
  subject: z.string().optional(),
  body: z.string().optional(),
});

const phoneSchema = z.object({
  phone: z.string().trim().min(1, "Phone number is required"),
});

const smsSchema = z.object({
  phone: z.string().trim().min(1, "Phone number is required"),
  message: z.string().optional(),
});

const wifiSchema = z.object({
  ssid: z.string().trim().min(1, "Network SSID is required"),
  password: z.string().optional().default(""),
  encryption: z.enum(["WPA", "WPA2", "WEP", "NONE"]).default("WPA2"),
  hidden: z.boolean().optional(),
});

const vcardSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required"),
  lastName: z.string().optional(),
  company: z.string().optional(),
  title: z.string().optional(),
  phone: z.string().optional(),
  email: optionalEmail(),
  website: optionalUrl("Invalid website URL"),
  address: z.string().optional(),
  note: z.string().optional(),
});

const whatsappSchema = z.object({
  phone: z.string().trim().min(1, "Phone number is required"),
  message: z.string().optional(),
});

const googleReviewSchema = z
  .object({
    placeId: z.preprocess(emptyToUndefined, z.string().optional()),
    reviewUrl: optionalUrl("Invalid Google Review URL"),
  })
  .refine((data) => Boolean(data.reviewUrl || data.placeId), {
    message: "Enter a Google Place ID or Review URL",
    path: ["reviewUrl"],
  });

const instagramSchema = z.object({
  username: z.string().optional(),
  url: requiredUrl("Valid Instagram URL is required"),
});

const facebookSchema = z.object({
  pageName: z.string().optional(),
  url: requiredUrl("Valid Facebook URL is required"),
});

const linkedinSchema = z.object({
  profileName: z.string().optional(),
  url: requiredUrl("Valid LinkedIn URL is required"),
});

const xSchema = z.object({
  username: z.string().optional(),
  url: requiredUrl("Valid X / Twitter URL is required"),
});

const youtubeSchema = z.object({
  channelName: z.string().optional(),
  url: requiredUrl("Valid YouTube URL is required"),
});

const tiktokSchema = z.object({
  username: z.string().optional(),
  url: requiredUrl("Valid TikTok URL is required"),
});

const socialSchema = z
  .object({
    platform: z.string().optional(),
    username: z.string().optional(),
    profileName: z.string().optional(),
    url: optionalUrl("Valid Profile URL is required"),
    title: z.string().optional(),
    description: z.string().optional(),
    links: z.record(z.string(), z.string()).optional(),
  })
  .refine(
    (data) =>
      Boolean(
        data.url || (data.links && Object.values(data.links).some(Boolean)),
      ),
    {
      message: "Profile URL is required",
      path: ["url"],
    },
  );

const fileSchema = z
  .object({
    fileId: z.number().int().positive().nullable().optional(),
    fileName: z.preprocess(emptyToUndefined, z.string().optional()),
    url: z.preprocess(emptyToUndefined, z.string().optional()),
    storageKey: z.preprocess(emptyToUndefined, z.string().optional()),
    hasPendingUpload: z.boolean().optional(),
  })
  .refine(
    (data) =>
      Boolean(
        data.hasPendingUpload || data.fileId || data.url || data.storageKey,
      ),
    {
      message: "Please select a file to upload (max 15MB)",
      path: ["url"],
    },
  );

export const createQRSchema = z
  .object({
    name: z.string().trim().min(1, "QR name is required").max(100),

    type: z.string(),

    status: z.string().default("ACTIVE"),

    scanLimit: z.number().int().positive().nullable().optional(),

    content: z.any(),
  })
  .superRefine((data, ctx) => {
    const validators: Record<string, z.ZodTypeAny> = {
      URL: urlSchema,
      TEXT: textSchema,
      EMAIL: emailSchema,
      PHONE: phoneSchema,
      SMS: smsSchema,
      WIFI: wifiSchema,
      VCARD: vcardSchema,
      WHATSAPP: whatsappSchema,
      GOOGLE_REVIEW: googleReviewSchema,
      INSTAGRAM: instagramSchema,
      FACEBOOK: facebookSchema,
      LINKEDIN: linkedinSchema,
      X: xSchema,
      YOUTUBE: youtubeSchema,
      TIKTOK: tiktokSchema,
      SOCIAL: socialSchema,
      FILE: fileSchema,
    };

    const validator = validators[data.type];

    if (!validator) return;

    const result = validator.safeParse(data.content);

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        ctx.addIssue({
          code: "custom",
          path: ["content", ...issue.path],
          message: issue.message,
        });
      });
    }
  });

export type CreateQRForm = z.infer<
  typeof createQRSchema & { status: QRStatus; type: QRType }
>;
