import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

const localDevelopmentEnv = {
    CLOUDFLARE_PURGE_ENABLED: false,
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
    ALLOW_SEARCH_ENGINE_INDEXING: false,
    API_URL: "http://localhost:5050/api/",
    DASHBOARD_URL: "http://localhost:5174",
    JWT_COOKIE_NAME: "nique_local_jwt",
    JWT_SIGNING_SECRET:
        "82901f6d85105d4296006f8adb5ff7db7058d846e7b923b65d8a964d6bac977f",
    MEDIA_URL: "",
    PUBLIC_URL: "http://localhost:5173",
};

export function getEnv(
    processEnv: NodeJS.ProcessEnv,
): Record<string, string | boolean> {
    const envSchema: Record<string, z.ZodType> = {
        CLOUDFLARE_PURGE_ENABLED: z
            .enum(["true", "false"])
            .transform((value) => value === "true"),
        NODE_ENV: z.enum(["development", "staging", "production"]),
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
        MEDIA_URL: z.url(),
        PUBLIC_URL: z.url(),
    };

    const stagingNotRequired = ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ZONE_ID"];
    const localNotRequired = [
        "R2_ACCESS_KEY_ID",
        "R2_ACCOUNT_ID",
        "R2_BUCKET_NAME",
        "R2_SECRET_ACCESS_KEY",
        "GOOGLE_CLIENT_ID",
        "GOOGLE_CLIENT_SECRET",
        "MEDIA_URL",
    ];

    if (processEnv.NODE_ENV === "staging") {
        for (const key of stagingNotRequired) {
            envSchema[key] = z.string().optional();
        }
    }

    if (processEnv.NODE_ENV === "development") {
        for (const key of localNotRequired) {
            envSchema[key] = z.string().optional();
        }
    }

    const envToParse =
        processEnv.NODE_ENV === undefined ? undefined : processEnv;

    const parsed = z
        .object(envSchema)
        .default(localDevelopmentEnv)
        .parse(envToParse);

    return parsed as Record<string, string | boolean>;
}

export function loadEnv() {
    dotenv.config({ path: path.resolve("../../../.env") });
    return getEnv(process.env);
}

if (require.main === module) {
    loadEnv();

    console.log(loadEnv());
}
