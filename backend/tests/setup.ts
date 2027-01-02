import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { afterAll, beforeAll } from "vitest";

export const JWT_SIGNING_SECRET: string = "local-only-jwt-secret";

let mongoServer: MongoMemoryServer;

export function getMongoServerUri(): string {
    return mongoServer.getUri();
}

beforeAll(async () => {
    mongoServer = await MongoMemoryServer.create({
        binary: { os: { os: "linux", dist: "ubuntu" } },
    });
    await mongoose.connect(mongoServer.getUri(), {
        dbName: "test",
    });
});

afterAll(async () => {
    await mongoose.disconnect();
    await mongoServer.stop();
});
