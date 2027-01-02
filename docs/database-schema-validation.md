# MongoDB Schema Validation

MongoDB collection validators are maintained as JSON files in [`backend/databaseSchemas/`](../backend/databaseSchemas/). Each file must contain a top-level `$jsonSchema` object. The filename, without `.json`, is the MongoDB collection name; for example, `content.json` configures the `content` collection.

The uploader is [`apply-database-schemas.ts`](../backend/databaseSchemas/apply-database-schemas.ts). It reads every JSON schema in that directory and applies it with `validationLevel: "strict"` and `validationAction: "error"`.

## What applying schemas does

- For an existing collection, `collMod` replaces its validator with the validator from the matching JSON file. Validators are replaced, not merged.
- If the collection does not exist, the uploader creates it with the validator.
- Views with a matching name, malformed schema files, or MongoDB command errors stop the run.
- Applying a validator does not rewrite or immediately scan existing documents. New inserts and updates are checked; invalid writes are rejected.
- The uploader does not create, copy, or remove indexes.

Review schema changes carefully before merging. In particular, `additionalProperties: false` rejects documents with fields that are not declared in `properties`. Strict/error validation can prevent application writes if existing data or application writes do not match the validator.

## Automatic application

The GitHub Actions workflow [`apply-database-schemas.yml`](../.github/workflows/apply-database-schemas.yml) runs on pushes to `staging` and `main` when files under `backend/databaseSchemas/` change:

| Branch    | MongoDB database |
| --------- | ---------------- |
| `staging` | `staging`        |
| `main`    | `technique`      |

Configure the GitHub Actions secret `SCHEMA_VALIDATION_URI` with a MongoDB connection URI. The workflow passes it to the uploader as `ATLAS_URI` and sets `MONGO_DB_NAME` from the branch. The MongoDB user in that URI needs permissions `listCollections`, `createCollection`, and `collMod`.

## Run manually

From the repository root, set `ATLAS_URI` and `MONGO_DB_NAME`, then run:

```sh
MONGO_DB_NAME=staging npm run db:apply-schemas
```

## Tests

The backend tests use `mongodb-memory-server` and verify the actual MongoDB validation behavior for article and comic documents, including rejected documents.
