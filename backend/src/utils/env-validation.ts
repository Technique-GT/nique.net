import { z } from "zod";

/** Default values used when `NODE_ENV` is unset or set to `test`. */
export const localDevelopmentEnv = {
    CLOUDFLARE_PURGE_ENABLED: "false",
    NODE_ENV: "development",
    R2_ACCESS_KEY_ID: "",
    R2_ACCOUNT_ID: "",
    R2_BUCKET_NAME: "",
    R2_SECRET_ACCESS_KEY: "",
    ATLAS_URI: "mongodb://mongodb:27017/",
    MONGO_DB_NAME: "nique_dev",
    PROD_DB_NAME: "technique",
    STAGING_DB_NAME: "nique_dev",
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    CLOUDFLARE_API_TOKEN: "",
    CLOUDFLARE_ZONE_ID: "",
    ALLOW_SEARCH_ENGINE_INDEXING: "false",
    API_URL: "http://localhost:5050/api/",
    DASHBOARD_URL: "http://localhost:5174",
    JWT_COOKIE_NAME: "nique_local_jwt",
    JWT_SIGNING_SECRET: "local-only-jwt-secret",
    MEDIA_URL: "",
    PUBLIC_URL: "http://localhost:5173",
};

/**
 * Validates and normalizes application environment variables.
 *
 * Uses {@link localDevelopmentEnv} when `NODE_ENV` is unset or set to `test`.
 *
 * @param processEnv - Environment variables to validate.
 * @returns The validated environment configuration.
 * @throws {z.ZodError} If the selected environment values are invalid.
 */
export function getEnv(processEnv: NodeJS.ProcessEnv) {
    const isStagingOrBelow = processEnv.NODE_ENV !== "production";
    const isDevelopment = processEnv.NODE_ENV === "development";

    const envToParse =
        processEnv.NODE_ENV === undefined || processEnv.NODE_ENV === "test"
            ? localDevelopmentEnv
            : processEnv;

    const parsed = z
        .object({
            CLOUDFLARE_PURGE_ENABLED: z
                .enum(["true", "false"])
                .transform((value) => value === "true"),
            NODE_ENV: z.enum([
                "development",
                "local-staging",
                "staging",
                "production",
                "test",
            ]),
            R2_ACCESS_KEY_ID: isDevelopment
                ? z.string().optional()
                : z.string(),
            R2_ACCOUNT_ID: isDevelopment ? z.string().optional() : z.string(),
            R2_BUCKET_NAME: isDevelopment ? z.string().optional() : z.string(),
            R2_SECRET_ACCESS_KEY: isDevelopment
                ? z.string().optional()
                : z.string(),
            ATLAS_URI: z.string(),
            MONGO_DB_NAME: z.string(),
            PROD_DB_NAME: z.string(),
            STAGING_DB_NAME: z.string(),
            GOOGLE_CLIENT_ID: isDevelopment
                ? z.string().optional()
                : z.string(),
            GOOGLE_CLIENT_SECRET: isDevelopment
                ? z.string().optional()
                : z.string(),
            CLOUDFLARE_API_TOKEN: isStagingOrBelow
                ? z.string().optional()
                : z.string(),
            CLOUDFLARE_ZONE_ID: isStagingOrBelow
                ? z.string().optional()
                : z.string(),
            ALLOW_SEARCH_ENGINE_INDEXING: z
                .enum(["true", "false"])
                .transform((value) => value === "true"),
            API_URL: z.url(),
            DASHBOARD_URL: z.url(),
            JWT_COOKIE_NAME: z.string(),
            JWT_SIGNING_SECRET: z.string(),
            MEDIA_URL: isDevelopment ? z.string().optional() : z.string(),
            PUBLIC_URL: z.url(),
        })
        .parse(envToParse);

    return parsed;
}
