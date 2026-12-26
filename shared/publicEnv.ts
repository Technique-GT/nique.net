import path from "node:path";
import dotenv from "dotenv";
import { z } from "zod";

export const localDevelopmentEnv = {
    NODE_ENV: "development",
    PUBLIC_URL: "http://localhost:5173",
    DASHBOARD_URL: "http://localhost:5174",
    API_URL: "http://localhost:5050/api/",
};

export function getEnv(processEnv: NodeJS.ProcessEnv) {
    const envToParse =
        processEnv.NODE_ENV === undefined ? localDevelopmentEnv : processEnv;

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

dotenv.config({ path: path.resolve(__dirname, "../.env") });
export const env = getEnv(process.env);
