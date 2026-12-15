import { Router, Request, Response } from "express";
import path from "path";
import fs from "fs";
import zlib from "zlib";
import { findQr } from "./public.controller";
import { generateVisitorId, resolveQRDestination } from "./public.utils";
import { prisma } from "@/config/prisma";
import { SERVER_COMPRESSED_SUFFIX, UPLOADS_DIR } from "@/config/upload";
import { QRContent } from "@/types";
import { UAParser } from "ua-parser-js";
import { z } from "zod";
import { ApiError } from "@/shared/utils";
import { updateGeolocationOnScan } from "@/shared/3rd-party/geolocaiton-ip-api";

export const qrTokenSchema = z.object({
  token: z.coerce.string().min(8, "Invalid qr token"),
});

export const publicRouter = Router();

publicRouter.get("/qr/:token", async (req, res, next) => {
  try {
    const { token } = qrTokenSchema.parse(req.params);
    const qr = await findQr(token);
    const ipAddress =
      req.headers["x-forwarded-for"]?.toString().split(",")[0] ||
      req.socket.remoteAddress;
    const userAgent = req.headers["user-agent"];
    const parser = new UAParser(userAgent);
    const result = parser.getResult();
    const language = req.header("x-language");

    const txn = await prisma.$transaction([
      prisma.qR.update({
        where: {
          id: qr.id,
        },
        data: {
          scanCount: {
            increment: 1,
          },
        },
      }),

      prisma.qRScan.create({
        data: {
          qrId: qr.id,
          ipAddress,
          userAgent,
          referer: req.headers["referer"],
          visitorId: generateVisitorId(ipAddress, userAgent),
          browser: result.browser.name,
          os: result.os.name,
          device:
            result.device.type === "mobile"
              ? "Mobile"
              : result.device.type === "tablet"
                ? "Tablet"
                : "Desktop",
          language,
        },
      }),
    ]);
    const redirectContent = resolveQRDestination(
      qr.content as unknown as QRContent,
      qr.type,
    );
    res.apiResponse(200, null, redirectContent);

    updateGeolocationOnScan(ipAddress!, txn[1].id);
  } catch (error) {
    next(error);
  }
});

function streamFileRecord(
  fileRecord: { storageKey: string; originalName: string; fileName: string; mimeType: string },
  req: Request,
  res: Response,
) {
  const safeKey = path.basename(fileRecord.storageKey);
  const filePath = path.join(UPLOADS_DIR, safeKey);

  if (!fs.existsSync(filePath)) {
    throw new ApiError(404, "Uploaded file not found on server");
  }

  const stat = fs.statSync(filePath);
  const displayName = (fileRecord.originalName || fileRecord.fileName || safeKey).replace(
    /["\r\n]/g,
    "_",
  );
  const wantsDownload = req.query.download === "1";
  const disposition = wantsDownload ? "attachment" : "inline";
  const isServerCompressed = safeKey.endsWith(SERVER_COMPRESSED_SUFFIX);
  const acceptEncoding = String(req.headers["accept-encoding"] || "").toLowerCase();
  const clientAcceptsGzip = acceptEncoding
    .split(",")
    .some((part) => part.trim().startsWith("gzip"));

  res.setHeader("Content-Type", fileRecord.mimeType || "application/octet-stream");
  res.setHeader(
    "Content-Disposition",
    `${disposition}; filename="${encodeURIComponent(displayName)}"`,
  );

  const handleStreamError = () => {
    if (!res.headersSent) {
      res.status(500).json({ message: "Error streaming file" });
    } else {
      res.end();
    }
  };

  if (isServerCompressed) {
    res.setHeader("X-File-Compressed", "gzip");
    res.setHeader("Vary", "Accept-Encoding");

    if (!wantsDownload && clientAcceptsGzip) {
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Content-Length", stat.size);
      const stream = fs.createReadStream(filePath);
      stream.on("error", handleStreamError);
      stream.pipe(res);
      return;
    }

    // Decompress transparently when downloading or when client does not accept gzip
    const readStream = fs.createReadStream(filePath);
    const gunzip = zlib.createGunzip();
    readStream.on("error", handleStreamError);
    gunzip.on("error", handleStreamError);
    readStream.pipe(gunzip).pipe(res);
    return;
  }

  res.setHeader("Content-Length", stat.size);
  const stream = fs.createReadStream(filePath);
  stream.on("error", handleStreamError);
  stream.pipe(res);
}

publicRouter.get("/files/id/:fileId", async (req, res, next) => {
  try {
    const fileId = Number(req.params.fileId);
    if (!Number.isInteger(fileId) || fileId <= 0) {
      throw new ApiError(400, "Invalid file ID");
    }

    const fileRecord = await prisma.file.findFirst({
      where: { id: fileId, deletedAt: null },
    });
    if (!fileRecord) {
      throw new ApiError(404, "File not found");
    }

    streamFileRecord(fileRecord, req, res);
  } catch (error) {
    next(error);
  }
});

publicRouter.get("/files/:storageKey", async (req, res, next) => {
  try {
    const safeKey = path.basename(req.params.storageKey || "");
    if (!safeKey) {
      throw new ApiError(400, "Invalid file reference");
    }

    const fileRecord = await prisma.file.findFirst({
      where: { storageKey: safeKey, deletedAt: null },
    });
    if (!fileRecord) {
      throw new ApiError(404, "File not found");
    }

    streamFileRecord(fileRecord, req, res);
  } catch (error) {
    next(error);
  }
});
