import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import type { Document } from "mongodb";
import mongoose from "mongoose";

type SchemaEntry = {
    collectionName: string;
    validator: Document;
};

const schemaDirectory = __dirname;

dotenv.config({ path: path.resolve(__dirname, "../.env") });

const validationLevel = "strict";
const validationAction = "error";

function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

function loadSchemas(): SchemaEntry[] {
    const files = fs
        .readdirSync(schemaDirectory)
        .filter((file) => file.endsWith(".json"))
        .sort();

    if (files.length === 0) {
        throw new Error(`No JSON schemas found in ${schemaDirectory}`);
    }

    return files.map((file) => {
        const collectionName = path.basename(file, ".json");
        const parsed: unknown = JSON.parse(
            fs.readFileSync(path.join(schemaDirectory, file), "utf8"),
        );

        if (!isRecord(parsed) || !isRecord(parsed.$jsonSchema)) {
            throw new Error(`${file} must contain a $jsonSchema object`);
        }

        return {
            collectionName,
            validator: { $jsonSchema: parsed.$jsonSchema },
        };
    });
}

export async function run(
    uri: string | undefined,
    targetDatabaseName: string | undefined,
): Promise<void> {
    if (!uri) {
        throw new Error("ATLAS_URI must be set");
    }
    if (!targetDatabaseName) {
        throw new Error("MONGO_DB_NAME must be set");
    }

    const schemas = loadSchemas();
    console.log(
        `Applying validators to ${targetDatabaseName} with ${validationLevel}/${validationAction}`,
    );

    const connection = await mongoose
        .createConnection(uri, { dbName: targetDatabaseName })
        .asPromise();

    try {
        const targetDb = connection.db;
        if (!targetDb) {
            throw new Error(`Could not open database ${targetDatabaseName}`);
        }

        const targetInfos = await targetDb
            .listCollections({}, { nameOnly: false })
            .toArray();
        const targetTypes = new Map(
            targetInfos.map((info) => [info.name, info.type]),
        );

        for (const { collectionName, validator } of schemas) {
            const existingType = targetTypes.get(collectionName);
            if (existingType && existingType !== "collection") {
                throw new Error(
                    `${collectionName} exists in the target as a ${existingType}, not a collection`,
                );
            }

            if (!existingType) {
                await targetDb.createCollection(collectionName, {
                    validator,
                    validationLevel,
                    validationAction,
                });
                targetTypes.set(collectionName, "collection");
            } else {
                await targetDb.command({
                    collMod: collectionName,
                    validator,
                    validationLevel,
                    validationAction,
                });
            }

            console.log(
                `${existingType ? "Set validator on" : "Created validated"} ${collectionName}`,
            );
        }
    } finally {
        await connection.close();
    }
}

if (require.main === module) {
    run(process.env.ATLAS_URI, process.env.MONGO_DB_NAME).catch(
        (error: unknown) => {
            console.error("Schema application failed:", error);
            process.exitCode = 1;
        },
    );
}
