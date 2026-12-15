/* eslint-disable @typescript-eslint/no-unused-vars */
import { logger } from "@/config/logger";
import { env } from "@/env";
import { ApiError } from "@/shared/utils/ApiError";
import { NextFunction, Request, Response } from "express";
import {
  PrismaClientInitializationError,
  PrismaClientKnownRequestError,
  PrismaClientRustPanicError,
  PrismaClientUnknownRequestError,
  PrismaClientValidationError,
} from "@/generated/prisma/internal/prismaNamespace";
import { ZodError } from "zod";
import { MulterError } from "multer";
import { APIResponse } from "@/shared/utils";

export const errorHandler = (
  err: any,
  req: Request,
  res: Response,
  next: NextFunction,
): Response => {
  let error: any = { ...err };
  let meta: APIResponse<null>["meta"] = null;
  error.message = err.message || "An error occurred";

  // Handle Multer upload errors
  if (err instanceof MulterError) {
    error.statusCode = err.code === "LIMIT_FILE_SIZE" ? 413 : 400;
    error.message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File size exceeds the 15MB upload limit."
        : err.message;
    error.isOperational = true;
  }

  // Handle ApiError
  if (err instanceof ApiError) {
    error.statusCode = err.statusCode;
    error.isOperational = err.isOperational;
  }

  // Mongoose & Common Errors
  if (err.name === "ValidationError") {
    error.statusCode = 400;
    error.message = Object.values(err.errors)
      .map((e: any) => e.message)
      .join(". ");
    error.isOperational = true;
  }

  if (err.name === "ValidatorError") {
    error.statusCode = 400;
    error.message = `Error: ${err.message}`;
    error.isOperational = true;
  }

  if (err.code === 11000) {
    error.statusCode = 400;
    error.message = "Duplicate field value entered";
    error.isOperational = true;
  }

  if (err.name === "CastError") {
    error.statusCode = 400;
    error.message = "Invalid resource ID";
    error.isOperational = true;
  }

  if (err instanceof SyntaxError) {
    error.statusCode = 400;
    error.message = "Invalid JSON payload";
    error.isOperational = true;
  }

  if (err.name === "JsonWebTokenError") {
    error.statusCode = 401;
    error.message = "Unauthorised Access!";
    error.isOperational = true;
  }

  if (err.name === "TokenExpiredError") {
    error.statusCode = 401;
    error.message = "Token Expired!";
    error.isOperational = true;
  }

  if (!error.statusCode) {
    error.statusCode = 500;
    error.message = "Intrenal Server Error!";
    error.isOperational = false;
  }

  // Prisma Validation Error
  if (err instanceof PrismaClientValidationError) {
    error.statusCode = 400;
    error.message = "Invalid data provided";
    error.isOperational = true;
  }

  // Prisma Known Database Errors
  if (err instanceof PrismaClientKnownRequestError) {
    error.isOperational = true;
    switch (err.code) {
      // Unique constraint failed
      case "P2002": {
        const target = err.meta?.target;
        const targetLabel = Array.isArray(target)
          ? target.join(", ")
          : typeof target === "string"
            ? target
            : "unknown";
        error.statusCode = 409;
        error.message = `Duplicate value for field: ${targetLabel}`;
        break;
      }

      // Record not found
      case "P2025":
        error.statusCode = 404;
        error.message = "Requested resource not found";
        break;

      // Foreign key violation
      case "P2003":
        error.statusCode = 400;
        error.message = `Invalid reference: ${
          err.meta?.field_name || "foreign key constraint failed"
        }`;
        break;

      // Required relation missing
      case "P2014":
        error.statusCode = 400;
        error.message = "Invalid relationship between records";
        break;

      // Required value missing
      case "P2011":
        error.statusCode = 400;
        error.message = "Required field is missing";
        break;

      // Value too long 
      case "P2000":
        error.statusCode = 400;
        error.message = "One or more fields exceed allowed length";
        break;
      
      case "P2022":
        error.statusCode=400;
        error.message="column is missing";
        break;

      default:
        error.statusCode = 400;
        error.message = `Database error (${err.code})`;
    }
  }

  if (err instanceof ZodError) {
    error.statusCode = 400;
    error.isOperational = true;

    if (err.issues.length === 1) {
      const issue = err.issues[0];

      error.message = `${issue.path.join(".")}: ${issue.message}`;
    } else {
      error.message = "Validation failed";

      meta = {
        errors: err.issues.map((issue) => ({
          field: issue.path.join("."),
          error: issue.message,
        })),
      };
    }
  }
  // Prisma Unknown Error
  if (err instanceof PrismaClientUnknownRequestError) {
    error.statusCode = 500;
    error.message = "Unknown database error occurred";
    error.isOperational = false;
  }

  // Prisma Engine Panic
  if (err instanceof PrismaClientRustPanicError) {
    error.statusCode = 500;
    error.message = "Database engine failure";
    error.isOperational = false;
  }

  // Prisma Initialization Error
  if (err instanceof PrismaClientInitializationError) {
    error.statusCode = 503;
    error.message = "Unable to connect to database";
    error.isOperational = false;
  }

  // Logging
  if (env.IS_PRODUCTION) {
    if (error.isOperational) {
      logger.warn(JSON.stringify({ url: req.url, body: req.body }, null, 2));
      logger.warn(error);
    } else {
      logger.error(JSON.stringify({ url: req.url, body: req.body }, null, 2));
      logger.error(error);
    }
  } else {
    logger.error(error);
  }

  if (!env.IS_PRODUCTION) {
    if (meta) {
      meta = { ...meta, stack: err.stack };
    } else {
      meta = { stack: err.stack };
    }
  }
  // Final API response
  if (res.apiResponse) {
    return res.apiResponse<null>(error.statusCode, error.message, null, meta);
  }

  return res.status(error.statusCode).json({
    success: false,
    message: error.message,
    stack: env.IS_PRODUCTION ? null : err.stack,
  });
};
