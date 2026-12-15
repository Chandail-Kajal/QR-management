import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import zlib from "zlib";
import { pipeline } from "stream/promises";

export const UPLOADS_DIR = path.resolve(process.cwd(), "uploads");
export const AUTO_COMPRESS_THRESHOLD_BYTES = 10 * 1024 * 1024; // 10 MB
export const MAX_FILE_UPLOAD_BYTES = 15 * 1024 * 1024; // 15 MB
export const SERVER_COMPRESSED_SUFFIX = ".qr.gz";

export interface PreparedUploadedFile {
  storageKey: string;
  filePath: string;
  originalSize: number;
  storedSize: number;
  compressed: boolean;
}

/**
 * Automatically gzip-compresses uploaded files strictly larger than 10 MB (up to 15 MB)
 * when compression reduces stored size. Keeps files <= 10 MB uncompressed.
 */
export async function maybeCompressUploadedFile(
  file: Express.Multer.File,
): Promise<PreparedUploadedFile> {
  const originalSize = file.size;

  if (originalSize <= AUTO_COMPRESS_THRESHOLD_BYTES) {
    return {
      storageKey: file.filename,
      filePath: file.path,
      originalSize,
      storedSize: originalSize,
      compressed: false,
    };
  }

  const compressedStorageKey = `${file.filename}${SERVER_COMPRESSED_SUFFIX}`;
  const compressedPath = path.join(path.dirname(file.path), compressedStorageKey);

  try {
    await pipeline(
      fs.createReadStream(file.path),
      zlib.createGzip({ level: 6 }),
      fs.createWriteStream(compressedPath),
    );

    const compressedSize = fs.statSync(compressedPath).size;
    if (compressedSize < originalSize) {
      fs.unlinkSync(file.path);
      return {
        storageKey: compressedStorageKey,
        filePath: compressedPath,
        originalSize,
        storedSize: compressedSize,
        compressed: true,
      };
    }

    // Remove the compressed copy if the source payload is already compressed/incompressible
    if (fs.existsSync(compressedPath)) {
      fs.unlinkSync(compressedPath);
    }
  } catch (err) {
    if (fs.existsSync(compressedPath)) {
      fs.unlinkSync(compressedPath);
    }
    throw err;
  }

  return {
    storageKey: file.filename,
    filePath: file.path,
    originalSize,
    storedSize: originalSize,
    compressed: false,
  };
}

/** Remove an uploaded file and any server-compressed sibling from disk if present. */
export function cleanupUploadedArtifacts(filePath?: string) {
  if (!filePath) return;
  for (const candidate of [filePath, `${filePath}${SERVER_COMPRESSED_SUFFIX}`]) {
    if (fs.existsSync(candidate)) {
      fs.unlink(candidate, () => undefined);
    }
  }
}

if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    if (!fs.existsSync(UPLOADS_DIR)) {
      fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    }
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || "").replace(/[^a-zA-Z0-9.]/g, "");
    const unique = `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`;
    cb(null, unique);
  },
});

export const qrFileUpload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_UPLOAD_BYTES,
  },
});
