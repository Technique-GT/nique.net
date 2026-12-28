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
    API_URL: "http://localhost:5050/api",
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
    const envToParse =
        processEnv.NODE_ENV === undefined || processEnv.NODE_ENV === "test"
            ? localDevelopmentEnv
            : processEnv;

    const stagingNotRequired = {
        CLOUDFLARE_API_TOKEN: true,
        CLOUDFLARE_ZONE_ID: true,
    } as const;
    const devNotRequired = {
        ...stagingNotRequired,
        R2_ACCESS_KEY_ID: true,
        R2_ACCOUNT_ID: true,
        R2_BUCKET_NAME: true,
        R2_SECRET_ACCESS_KEY: true,
        GOOGLE_CLIENT_ID: true,
        GOOGLE_CLIENT_SECRET: true,
        MEDIA_URL: true,
    } as const;

    let schema: z.ZodObject<z.ZodRawShape> = z.object({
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
        R2_ACCESS_KEY_ID: z.string(),
        R2_ACCOUNT_ID: z.string(),
        R2_BUCKET_NAME: z.string(),
        R2_SECRET_ACCESS_KEY: z.string(),
        ATLAS_URI: z.string(),
        MONGO_DB_NAME: z.string(),
        PROD_DB_NAME: z.string(),
        STAGING_DB_NAME: z.string(),
        GOOGLE_CLIENT_ID: z.string(),
        GOOGLE_CLIENT_SECRET: z.string(),
        CLOUDFLARE_API_TOKEN: z.string(),
        CLOUDFLARE_ZONE_ID: z.string(),
        ALLOW_SEARCH_ENGINE_INDEXING: z
            .enum(["true", "false"])
            .transform((value) => value === "true"),
        API_URL: z.url(),
        DASHBOARD_URL: z.url(),
        JWT_COOKIE_NAME: z.string(),
        JWT_SIGNING_SECRET: z.string(),
        MEDIA_URL: z.string(),
        PUBLIC_URL: z.url(),
    });

    if (processEnv.NODE_ENV === "staging") {
        schema = schema.partial(stagingNotRequired);
    }
    if (processEnv.NODE_ENV === "development") {
        schema = schema.partial(devNotRequired);
    }

    const parsed = schema.parse(envToParse);

    return parsed;
}
