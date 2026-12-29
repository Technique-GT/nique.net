import mongoose from "mongoose";
import { afterAll, beforeAll } from "vitest";
import { z } from "zod";

const testEnvSchema = z.object({
    ATLAS_URI: z.string().default("mongodb://mongodb:27017/"),
    MONGO_DB_NAME: z.string().default("test"),
    JWT_SIGNING_SECRET: z.string().default("local-only-jwt-secret"),
});

/** Test database and authentication settings parsed from the process environment. */
export const testEnv = testEnvSchema.parse(process.env);

beforeAll(async () => {
    // Connect to test database
    await mongoose.connect(testEnv.ATLAS_URI, {
        dbName: testEnv.MONGO_DB_NAME,
    });
});

afterAll(async () => {
    await mongoose.disconnect();
});
