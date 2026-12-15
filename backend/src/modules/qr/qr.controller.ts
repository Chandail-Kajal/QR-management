import { CreateQRInput, ListQRInput, UpdateQRInput } from "./qr.validator";
import type { Request, Response, NextFunction } from "express";
import { prisma } from "@/config/prisma";
import { QRType } from "@/generated/prisma/enums";
import crypto from "crypto";
import { cleanupUploadedArtifacts, maybeCompressUploadedFile } from "@/config/upload";
import { paginate } from "@/shared/utils/Paginate";
import { ApiError } from "@/shared/utils";

async function persistUploadedQrFile(
  file: Express.Multer.File,
  userId: number,
  content: Record<string, any> = {},
) {
  const prepared = await maybeCompressUploadedFile(file);
  const label =
    typeof content.fileName === "string" && content.fileName.trim()
      ? content.fileName.trim()
      : file.originalname;
  const streamUrl = `/api/v1/public/files/${encodeURIComponent(prepared.storageKey)}`;

  const savedFile = await prisma.file.create({
    data: {
      fileName: label,
      originalName: file.originalname,
      mimeType: file.mimetype || "application/octet-stream",
      size: prepared.storedSize,
      storageKey: prepared.storageKey,
      url: streamUrl,
      userId,
    },
  });

  return {
    ...content,
    fileId: savedFile.id,
    fileName: savedFile.fileName,
    originalName: savedFile.originalName,
    mimeType: savedFile.mimeType,
    size: savedFile.size,
    originalSize: prepared.originalSize,
    compressed: prepared.compressed,
    storageKey: savedFile.storageKey,
    url: savedFile.url,
  };
}

export async function getQrCountForUserId(userId: number) {
  return await prisma.qR.count({ where: { userId } })
}

export async function createQR(
  qrDetails: CreateQRInput,
  userId: number,
  uploadedFile?: Express.Multer.File,
) {
  const token = crypto.randomBytes(8).toString("hex");
  let content = ((qrDetails.content as Record<string, any>) || {});

  try {
    if (qrDetails.type === "FILE") {
      if (uploadedFile) {
        content = await persistUploadedQrFile(uploadedFile, userId, content);
      } else if (!content.url && !content.fileId && !content.storageKey) {
        throw new ApiError(400, "Please upload a file for FILE QR code.");
      }
    }

    return await prisma.qR.create({
      data: {
        token,
        name: qrDetails.name,
        type: qrDetails.type,
        content,
        isActive: qrDetails.isActive ?? true,
        scanLimit: qrDetails.scanLimit ?? null,
        folderId: qrDetails.folderId,
        userId,
      },
    });
  } catch (err) {
    cleanupUploadedArtifacts(uploadedFile?.path);
    throw err;
  }
}

export async function getQR(id: number) {
  const qr = await prisma.qR.findFirst({
    where: {
      id,
    },
  });

  if (!qr) {
    throw new ApiError(404, "QR code not found");
  }
  return qr;
}

export async function getQrTypesWithCount(folderId?: number, userId?: number) {
  const where: Record<string, number> = {};

  if (folderId) {
    where.folderId = folderId;
  }

  if (userId) {
    where.userId = userId
  }

  const result = await prisma.qR.groupBy({
    by: ["type"],
    _count: {
      type: true,
    },
    where: {
      ...where,
      deletedAt: null,
    },
  });

  const data =
    result.length === 0
      ? Object.keys(QRType).map((i) => ({ type: i, count: 0 }))
      : result.map((item) => ({
        type: item.type,
        count: item._count.type,
      }));

  return data;
}

export async function updateQR(
  id: number,
  { status, ...qr }: UpdateQRInput,
  uploadedFile?: Express.Multer.File,
) {
  let nextContent = (qr.content as Record<string, any>) || {};

  try {
    if (uploadedFile) {
      const existing = await prisma.qR.findFirst({ where: { id } });
      if (!existing) {
        cleanupUploadedArtifacts(uploadedFile.path);
        throw new ApiError(404, "QR code not found");
      }
      nextContent = await persistUploadedQrFile(
        uploadedFile,
        existing.userId,
        nextContent,
      );
    }

    return await prisma.qR.update({
      where: {
        id,
      },
      data: {
        ...qr,
        content: nextContent,
      },
    });
  } catch (err) {
    cleanupUploadedArtifacts(uploadedFile?.path);
    throw err;
  }
}

export async function listQRs(
  query: ListQRInput & { userId?: number },
  folderId?: number,
) {
  const { page, limit, search, isActive, type, userId } = query;
  const where = {
    deletedAt: null,
    ...(type && { type }),
    ...(folderId && { folderId }),
    ...(userId && { userId }),
    ...(search && {
      OR: [
        {
          name: {
            contains: search,
            mode: "insensitive" as const,
          },
        },
        {
          token: {
            contains: search,
            mode: "insensitive" as const,
          },
        },
      ],
    }),
    ...(isActive && {
      isActive,
    }),
  };

  const data = await paginate({
    prisma,
    limit,
    model: {
      count: prisma.qR.count,
      findMany: prisma.qR.findMany,
    },
    page,
    orderBy: { createdAt: "desc" },
    where,
  });

  return data;
}

export async function deleteQR(id: number) {
  return await prisma.qR.update({
    where: { id },
    data: {
      deletedAt: new Date(),
    },
  });
}

export async function qrStatus(id: number, isActive: boolean) {

  return await prisma.qR.update({
    where: { id },
    data: {
      isActive
    },
  })
}