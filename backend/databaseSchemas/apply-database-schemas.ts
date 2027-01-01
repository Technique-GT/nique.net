import fs from "node:fs";
import path from "node:path";
import dotenv from "dotenv";
import mongoose from "mongoose";

type SchemaEntry = {
    collectionName: string;
    validator: mongoose.mongo.Document;
};

const schemaDirectory = __dirname;
dotenv.config({ path: path.resolve(schemaDirectory, "../.env") });

const atlasUri = process.env.ATLAS_URI
    ? process.env.ATLAS_URI
    : "mongodb://mongodb:27017/";
const mongoDbName = process.env.MONGO_DB_NAME
    ? process.env.MONGO_DB_NAME
    : "nique_dev";

export const defaultValidationLevel = "warning";
export const defaultValidationAction = "moderate";

/**
 * Checks whether a value is a non-array object.
 *
 * @param value - Value to inspect.
 * @returns Whether the value is a record that can contain named fields.
 */
function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Loads and validates JSON schema files from the database schema directory.
 *
 * @returns The collection names and MongoDB `$jsonSchema` validators found.
 * @throws {Error} If no schemas exist or a file lacks a `$jsonSchema` object.
 */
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

/**
 * Applies the JSON schemas in this directory to a MongoDB database.
 *
 * Existing collections receive updated validators; missing collections are
 * created with strict validation and validation errors.
 *
 * @param uri - MongoDB connection URI.
 * @param targetDatabaseName - Name of the database to update.
 * @param validationLevel - MongoDB validation level; defaults to `moderate`.
 * @param validationAction - MongoDB validation action; defaults to `warn`.
 * @returns A promise that resolves after all validators are applied and the
 * connection is closed.
 * @throws {Error} If required configuration is missing, target collections
 * are invalid, or MongoDB operations fail.
 */
export async function run(
    uri: string | undefined,
    targetDatabaseName: string | undefined,
    validationLevel: string = defaultValidationLevel,
    validationAction: string = defaultValidationAction,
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
    run(atlasUri, mongoDbName).catch((error: unknown) => {
        console.error("Schema application failed:", error);
        process.exitCode = 1;
    });
}
