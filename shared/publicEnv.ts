import { z } from "zod";

export const localDevelopmentEnv = {
    NODE_ENV: "development",
    PUBLIC_URL: "http://localhost:5173",
    DASHBOARD_URL: "http://localhost:5174",
    API_URL: "http://localhost:5050/api/",
};

export function getEnv(metaEnv: Record<string, string>) {
    const envToParse =
        import.meta.env.NODE_ENV === undefined ? localDevelopmentEnv : metaEnv;

    const parsed = z
        .object({
            NODE_ENV: z.enum([
                "development",
                "local-staging",
                "staging",
                "production",
                "test",
            ]),
            PUBLIC_URL: z.url(),
            DASHBOARD_URL: z.url(),
            API_URL: z.url(),
        })
        .parse(envToParse);

    return parsed;
}

export const env = getEnv(import.meta.env);
