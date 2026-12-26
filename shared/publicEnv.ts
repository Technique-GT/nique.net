import { z } from "zod";

export const localDevelopmentEnv = {
    VITE_APP_ENV: "development",
    VITE_PUBLIC_URL: "http://localhost:5173",
    VITE_DASHBOARD_URL: "http://localhost:5174",
    VITE_API_URL: "http://localhost:5050/api/",
};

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

export const env = getEnv(import.meta.env);
