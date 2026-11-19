import { CorsOptions } from "cors";
import { env } from "@/env";

export const corsConfig: CorsOptions = {
  origin: (origin, callback) => {
    // Server-to-server, curl, Next.js proxy rewrite
    if (!origin) return callback(null, true);

    // Explicitly allowed origins
    if (env.ALLOWED_ORIGINS.includes(origin) || env.ALLOWED_ORIGINS.includes("*")) {
      return callback(null, true);
    }

    // Localhost on any port, LAN IPs (192.168.x, 10.x, 172.16-31.x), or Dev Tunnels
    if (
      !env.IS_PRODUCTION ||
      /^https?:\/\/(localhost|127\.0\.0\.1|192\.168\.\d+\.\d+|10\.\d+\.\d+\.\d+|172\.(1[6-9]|2[0-9]|3[0-1])\.\d+\.\d+)(:\d+)?$/.test(origin) ||
      origin.endsWith(".devtunnels.ms")
    ) {
      return callback(null, true);
    }

    callback(new Error(`Origin ${origin} not allowed by CORS`));
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
  allowedHeaders: [
    "Content-Type",
    "Authorization",
    "X-Workspace-Id",
    "X-Language",
  ],
  exposedHeaders: ["Content-Disposition"],
};
