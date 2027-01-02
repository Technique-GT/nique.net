import mongoose from "mongoose";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { run } from "../databaseSchemas/apply-database-schemas";
import { getMongoServerUri } from "./setup";

const databaseName = "mongo-schemas-test";
let database: mongoose.mongo.Db;

beforeAll(async () => {
    await run(getMongoServerUri(), databaseName, "strict", "error");

    const connectedDatabase = mongoose.connection.useDb(databaseName).db;
    if (!connectedDatabase) {
        throw new Error(`Could not open database ${databaseName}`);
    }

    database = connectedDatabase;
});

afterAll(async () => {
    await database.dropDatabase();
});

function contentCollection() {
    if (!database) {
        throw new Error("MongoDB test database has not been initialized");
    }

    return database.collection("content");
}

function requiredContentFields(type: "article" | "comic") {
    const now = new Date();

    return {
        _id: new mongoose.mongo.ObjectId(),
        title: `Schema test ${type}`,
        slug: `schema-test-${type}-${new mongoose.mongo.ObjectId().toHexString()}`,
        authors: [],
        type,
        createdAt: now,
        updatedAt: now,
        publishedAt: now,
        published: true,
        viewCount: new mongoose.mongo.Int32(0),
        allowComments: true,
        isFeatured: false,
        isSticky: false,
        ownerId: new mongoose.mongo.ObjectId(),
    };
}

describe("MongoDB content schema validation", () => {
    it("accepts articles with string content and rejects missing or null content", async () => {
        await expect(
            contentCollection().insertOne({
                ...requiredContentFields("article"),
                content: "Article body",
            }),
        ).resolves.toBeDefined();

        await expect(
            contentCollection().insertOne(requiredContentFields("article")),
        ).rejects.toThrow();

        await expect(
            contentCollection().insertOne({
                ...requiredContentFields("article"),
                content: null,
            }),
        ).rejects.toThrow();
    });

    it("accepts comics with null category IDs and rejects non-null category IDs", async () => {
        await expect(
            contentCollection().insertOne({
                ...requiredContentFields("comic"),
                categoryId: null,
                subcategoryId: null,
            }),
        ).resolves.toBeDefined();

        await expect(
            contentCollection().insertOne({
                ...requiredContentFields("comic"),
                categoryId: new mongoose.mongo.ObjectId(),
                subcategoryId: null,
            }),
        ).rejects.toThrow();
    });

    it("rejects unexpected properties", async () => {
        await expect(
            contentCollection().insertOne({
                ...requiredContentFields("article"),
                unexpectedField: "unexpected",
            }),
        ).rejects.toThrow();
    });
});
