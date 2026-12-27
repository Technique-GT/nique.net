import { z } from "zod";

/** Development defaults used when the app environment is unset or development. */
export const localDevelopmentEnv = {
    VITE_APP_ENV: "development",
    VITE_PUBLIC_URL: "http://localhost:5173",
    VITE_DASHBOARD_URL: "http://localhost:5174",
    VITE_API_URL: "http://localhost:5050/api/",
};

/**
 * Validates and normalizes public frontend environment variables.
 *
 * Missing URLs use local development defaults only when the app environment is
 * unset or set to `development`.
 *
 * @param metaEnv - Values from the frontend environment.
 * @returns The validated public environment configuration.
 * @throws {z.ZodError} If the selected environment values are invalid.
 */
export function getEnv(metaEnv: Record<string, string | boolean | undefined>) {
    const mode = metaEnv.VITE_APP_ENV;
    const isDevelopment = mode === undefined || mode === "development";

    return z
        .object({
            VITE_APP_ENV: z.enum([
                "development",
                "local-staging",
                "staging",
                "production",
                "test",
            ]),
            VITE_PUBLIC_URL: z.url(),
            VITE_DASHBOARD_URL: z.url(),
            VITE_API_URL: z.url(),
        })
        .parse({
            VITE_APP_ENV: mode ?? localDevelopmentEnv.VITE_APP_ENV,
            VITE_PUBLIC_URL:
                metaEnv.VITE_PUBLIC_URL ??
                (isDevelopment
                    ? localDevelopmentEnv.VITE_PUBLIC_URL
                    : undefined),
            VITE_DASHBOARD_URL:
                metaEnv.VITE_DASHBOARD_URL ??
                (isDevelopment
                    ? localDevelopmentEnv.VITE_DASHBOARD_URL
                    : undefined),
            VITE_API_URL:
                metaEnv.VITE_API_URL ??
                (isDevelopment ? localDevelopmentEnv.VITE_API_URL : undefined),
        });
}

/** Validated public environment configuration for this frontend build. */
export const env = getEnv(import.meta.env);
