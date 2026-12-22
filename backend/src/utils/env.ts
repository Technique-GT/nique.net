import dotenv from "dotenv";
import { z } from "zod";

// Load variables from the backend workspace's `.env` for local development.
dotenv.config();

// Treat missing and empty optional values as undefined.
const optionalString = z
    .string()
    .optional()
    .transform((v) => v?.trim() || undefined);

const parsedEnv = z
    .object({
        ATLAS_URI: z.string().min(1).default("mongodb://mongodb:27017"),
        MONGO_DB_NAME: z.string().min(1).default("nique_dev"),
        PORT: z.coerce.number().int().min(1).max(65535).default(5050),
        JWT_TOKEN: z.string().trim().min(1).optional(),
        GOOGLE_CLIENT_ID: optionalString,
        GOOGLE_CLIENT_SECRET: optionalString,
        GOOGLE_REDIRECT_URI: optionalString,
        CLIENT_URLS: z.string().optional(),
        LOG_LEVEL: z.string().optional(),
        NODE_ENV: z.string().optional().default("development"),
        CLOUDFLARE_ZONE_ID: optionalString,
        CLOUDFLARE_API_TOKEN: optionalString,
        CLOUDFLARE_PURGE_ENABLED: z.coerce.boolean().optional().default(false),
        PUBLIC_API_BASE_URL: optionalString,
        PUBLIC_CACHE_PURGE_ORIGINS: z.string().trim().optional(),
        R2_ACCOUNT_ID: optionalString,
        R2_ACCESS_KEY_ID: optionalString,
        R2_SECRET_ACCESS_KEY: optionalString,
        R2_BUCKET_NAME: optionalString,
        R2_PUBLIC_URL: optionalString,
    })
    .parse(process.env);

if (parsedEnv.NODE_ENV === "production" && !parsedEnv.JWT_TOKEN) {
    throw new Error("JWT_TOKEN is required when NODE_ENV=production");
}

export const env = {
    ...parsedEnv,
    JWT_TOKEN: parsedEnv.JWT_TOKEN ?? "local-dev-only-placeholder",
};
