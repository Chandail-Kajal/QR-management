import { QRStatus, QRType } from "@/generated/prisma/enums";
import { z } from "zod";

const parseJsonObject = (val: unknown) => {
  if (typeof val === "string") {
    try {
      return JSON.parse(val);
    } catch {
      return {};
    }
  }
  return val ?? {};
};

const parseNullablePositiveInt = (val: unknown) => {
  if (val === "" || val === undefined || val === null || val === "null") {
    return null;
  }
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
};

const parseOptionalPositiveInt = (val: unknown) => {
  if (val === "" || val === undefined || val === null || val === "null") {
    return undefined;
  }
  const num = Number(val);
  return Number.isNaN(num) ? val : num;
};

const parseOptionalBoolean = (val: unknown) => {
  if (val === undefined || val === null || val === "") return undefined;
  if (typeof val === "boolean") return val;
  if (val === "true") return true;
  if (val === "false") return false;
  return Boolean(val);
};

export const createQRSchema = z.object({
  name: z.string().min(1).max(100),
  type: z.nativeEnum(QRType),
  content: z.preprocess(parseJsonObject, z.record(z.any(), z.any())),
  folderId: z.preprocess(parseOptionalPositiveInt, z.number().int().positive().optional()),
  userId: z.preprocess(parseOptionalPositiveInt, z.number().optional()),
  scanLimit: z.preprocess(parseNullablePositiveInt, z.number().int().positive().nullable().optional()),
  isActive: z.preprocess(parseOptionalBoolean, z.boolean().optional()),
});

export const listQRSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
  search: z.string().optional(),
  isActive:z.boolean().optional(),
  type: z.nativeEnum(QRType).optional(),
  userId: z.coerce.number().optional(),
});

export type CreateQRInput = z.infer<typeof createQRSchema>;

export type ListQRInput = z.infer<typeof listQRSchema>;

export const qrIdSchema = z.object({
  id: z.coerce.number().int().positive(),
});

export const folderIdSchema = z.object({
  folderId: z.coerce.number().int().positive(),
});

export const isActiveSchema=z.object({
isActive:z.coerce.boolean(),
})

export const updateQRSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  status: z.nativeEnum(QRStatus).optional(),
  isActive: z.preprocess(parseOptionalBoolean, z.boolean().optional()),
  content: z.preprocess(parseJsonObject, z.record(z.any(), z.any())),
  folderId: z.preprocess(parseOptionalPositiveInt, z.number().int().positive().optional()),
  scanLimit: z.preprocess(parseNullablePositiveInt, z.number().int().positive().nullable().optional()),
});

export type UpdateQRInput = z.infer<typeof updateQRSchema>;
export type QRIdInput = z.infer<typeof qrIdSchema>;
