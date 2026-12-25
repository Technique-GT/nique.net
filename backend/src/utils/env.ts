import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";
import { logger } from "./logger";

export function getEnv(processEnv: NodeJS.ProcessEnv) {
    const envSchema: z.ZodObject = z.object({
        CLOUDFLARE_PURGE_ENABLED: z.enum(["true", "false"]),
        NODE_ENV: z.enum(["development", "staging", "production"]),
        R2_ACCESS_KEY_ID: z.string().min(1),
        R2_ACCOUNT_ID: z.string().min(1),
        R2_BUCKET_NAME: z.string().min(1),
        R2_SECRET_ACCESS_KEY: z.string().min(1),
        ATLAS_URI: z.string().min(1),
        MONGO_DB_NAME: z.string().min(1),
        PROD_DB_NAME: z.string().min(1),
        STAGING_DB_NAME: z.string().min(1),
        GOOGLE_CLIENT_ID: z.string().min(1),
        GOOGLE_CLIENT_SECRET: z.string().min(1),
        CLOUDFLARE_API_TOKEN: z.string().min(1),
        CLOUDFLARE_ZONE_ID: z.string().min(1),
        ALLOW_SEARCH_ENGINE_INDEXING: z.enum(["true", "false"]),
        API_URL: z.url(),
        DASHBOARD_URL: z.url(),
        JWT_COOKIE_NAME: z.string().min(1),
        JWT_SIGNING_SECRET: z.string().min(1),
        MEDIA_URL: z.url(),
        PUBLIC_URL: z.url(),
    });

    envSchema.parse(processEnv);
    return processEnv;
}

export function setEnv() {
    dotenv.config({ path: path.resolve("../../.env") });
    return getEnv(process.env);
}

if (require.main === module) {
    logger.info("Loaded environment variables from .env");
}
