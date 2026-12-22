# Backend

The backend is an Express and TypeScript API backed by MongoDB through Mongoose. The repository-level [README](../README.md) explains the local-development and staging workflows; this guide covers backend-specific configuration and implementation.

## Development

From the repository root, install dependencies and start the API:

```sh
npm ci
npm run dev:api
```

The API listens on port `5050` by default. In the Dev Container, its default database is the local MongoDB service at `mongodb://mongodb:27017`, using database `nique_dev`.

The backend loads `backend/.env` for local development. No `.env.example` is currently provided. The default local database configuration needs no environment file when using the Dev Container.

## Environment Variables

Most settings are parsed in `src/utils/env.ts`. The auth controller also reads `ADMIN_EMAIL_ALLOWLIST` and `APP_BASE_URL` directly from the process environment.

| Variable                                                                                       | Default                   | Purpose                                                     |
| ---------------------------------------------------------------------------------------------- | ------------------------- | ----------------------------------------------------------- |
| `ATLAS_URI`                                                                                    | `mongodb://mongodb:27017` | MongoDB connection URI                                      |
| `MONGO_DB_NAME`                                                                                | `nique_dev`               | Database name                                               |
| `PORT`                                                                                         | `5050`                    | API listening port                                          |
| `NODE_ENV`                                                                                     | `development`             | Runtime environment                                         |
| `JWT_TOKEN`                                                                                    | Local-only placeholder    | JWT signing secret; required when `NODE_ENV=production`     |
| `GOOGLE_CLIENT_ID`                                                                             | —                         | Google OAuth client ID                                      |
| `GOOGLE_CLIENT_SECRET`                                                                         | —                         | Google OAuth client secret                                  |
| `GOOGLE_REDIRECT_URI`                                                                          | —                         | Google OAuth callback URI                                   |
| `ADMIN_EMAIL_ALLOWLIST`                                                                        | —                         | Comma-separated email allowlist used by the auth controller |
| `APP_BASE_URL`                                                                                 | —                         | Base URL used in auth redirects                             |
| `CLIENT_URLS`                                                                                  | Built-in origins only     | Additional comma-separated client origins                   |
| `LOG_LEVEL`                                                                                    | `info`                    | Pino log level                                              |
| `CLOUDFLARE_ZONE_ID`, `CLOUDFLARE_API_TOKEN`                                                   | —                         | Cloudflare cache purge credentials                          |
| `CLOUDFLARE_PURGE_ENABLED`                                                                     | `false`                   | Enables Cloudflare cache purging                            |
| `PUBLIC_API_BASE_URL`, `PUBLIC_CACHE_PURGE_ORIGINS`                                            | —                         | Public cache-purge configuration                            |
| `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`, `R2_PUBLIC_URL` | —                         | Cloudflare R2 media storage                                 |

Optional integration strings normalized by the environment parser are trimmed, and blank values are treated as unset. Keep credentials out of source control. For staging, use the repository's `npm run staging` workflow rather than copying staging values into a local `.env`.

The backend refuses to start outside production if `MONGO_DB_NAME=technique`. Tests also refuse to use that database. Use `nique_dev` for local development and a separate test database for tests.

## Build and Tests

Run backend commands from the repository root:

```sh
npm run build --workspace backend
npm test
npm run test:watch --workspace backend
npm run test:coverage --workspace backend
```

The test suite uses Vitest and Supertest and connects to MongoDB. It uses `MONGO_DB_NAME` if set, otherwise `test`, and `ATLAS_URI` if set, otherwise `mongodb://mongodb:27017`. Point tests only at a local/test database, never staging or production.

The repository-wide Biome and unused-code checks are `npm run check` and `npm run knip`; run them from the repository root before committing.

## API and Project Structure

The Express application is assembled in `src/app.ts`; the database connection and listener are started in `src/index.ts`.

| Directory or file                      | Responsibility                                                        |
| -------------------------------------- | --------------------------------------------------------------------- |
| `src/routes/`                          | API route definitions                                                 |
| `src/controllers/`                     | Request handlers                                                      |
| `src/middleware/`                      | Authentication, authorization, request validation, and error handling |
| `src/models/`                          | Mongoose models and indexes                                           |
| `src/schemas/`                         | Zod request schemas                                                   |
| `src/services/`                        | Cache and notification services                                       |
| `src/utils/`                           | Environment parsing, logging, permissions, and helpers                |
| `tests/`                               | Vitest and Supertest tests                                            |
| `json-schemas/canonical-contract.json` | Canonical MongoDB document contract                                   |
| `openapi.json`                         | OpenAPI document served by the API                                    |

The API exposes route groups for articles, admin articles, auth, categories, subcategories, tags, users, authors, playlists, publications, slivers, comments, admin media, and notifications. The checked-in OpenAPI document is available at `GET /api/openapi.json`; health checks are available at `GET /api/health`.

### Database Collections

Collections are created from the Mongoose models in `src/models/`.

| Collection          | Model              | Purpose                                                                                   |
| ------------------- | ------------------ | ----------------------------------------------------------------------------------------- |
| `articles`          | `Article`          | Article content, author references, publication/review state, category and tag references |
| `categories`        | `Category`         | Top-level article categories                                                              |
| `subcategories`     | `SubCategory`      | Secondary categories                                                                      |
| `tags`              | `Tag`              | Article tags                                                                              |
| `users`             | `User`             | Author and editor profiles                                                                |
| `comments`          | `Comment`          | Article comments and moderation state                                                     |
| `commentreactions`  | `CommentReaction`  | Comment reactions                                                                         |
| `mediaassets`       | `MediaAsset`       | Uploaded media metadata and storage keys                                                  |
| `notifications`     | `Notification`     | User notifications                                                                        |
| `playlists`         | `Playlist`         | Playlist records                                                                          |
| `printpublications` | `PrintPublication` | Print issue metadata                                                                      |
| `slivers`           | `Sliver`           | Short-lived announcements                                                                 |
| `revokedtokens`     | `RevokedToken`     | Revoked authentication tokens                                                             |

Articles reference users, categories, subcategories, and tags by `ObjectId`. Comments reference articles and can reference parent comments. Article publication and editorial review state are stored on the article document.

## Request Validation and Logging

Request schemas are defined with Zod in `src/schemas/` and applied by validation middleware. The API uses Pino for structured logging; development logs are pretty-printed, while production logs are JSON. Set `LOG_LEVEL` to change the log verbosity.
