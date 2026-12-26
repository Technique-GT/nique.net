import mongoose from "mongoose";
import { afterAll, beforeAll } from "vitest";
import { env } from "#env";

process.env.NODE_ENV = "test";
const MONGO_DB_NAME = "test";

beforeAll(async () => {
    // Connect to test database
    await mongoose.connect(env.ATLAS_URI, { dbName: MONGO_DB_NAME });
});

afterAll(async () => {
    await mongoose.disconnect();
});
