# Backend

The backend is an Express and TypeScript API backed by MongoDB through Mongoose. The repository-level [README](../README.md) explains the local-development and staging workflows; this guide covers backend-specific configuration and implementation.

## Development

From the repository root, install dependencies and start the API:

```sh
npm ci
npm run dev:api
```

The API listens on port `5050` by default. In the Dev Container, its default database is the local MongoDB service at `mongodb://mongodb:27017`, using database `nique_dev`.

The backend loads `.env` from the repository root. Start in the Dev Container without a local environment file to use the built-in development defaults. For a custom setup, copy the root [`.env.example`](../.env.example) to `.env` and fill in the values required for your environment.

## Environment Variables

The root [`.env.example`](../.env.example) is the authoritative list of application environment variables. It documents the backend settings for MongoDB, Google OAuth, JWT cookies/signing, Cloudflare cache purging, and R2 media storage, along with the public frontend's `VITE_` build settings. Do not add old or undocumented environment variable names to deployments.

The backend callback URL is derived from `API_URL` (`${API_URL}/auth/google/callback`); there is no separate OAuth redirect variable. `JWT_COOKIE_NAME` controls the HTTP-only auth cookie, and `JWT_SIGNING_SECRET` signs and verifies its JWT. Keep all credentials out of source control. For staging, use `npm run staging` to load settings from Infisical rather than copying staging values into `.env`.

The backend refuses to start outside production if `MONGO_DB_NAME=technique`. Tests also refuse to use that database. Use `nique_dev` for local development and a separate test database for tests.

## Build and Tests

Run backend commands from the repository root:

```sh
npm run build --workspace backend
npm test
npm run test:watch --workspace backend
npm run test:coverage --workspace backend
```

The test suite uses Vitest and Supertest and connects to the `test` database at `ATLAS_URI`. Tests require valid backend settings from the root `.env` or the test process environment; consult the root [`.env.example`](../.env.example). Point `ATLAS_URI` only at a local/test MongoDB instance, never staging or production.

The repository-wide Biome and unused-code checks are `npx biome check` and `npx knip`; run them from the repository root before committing.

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

Request schemas are defined with Zod in `src/schemas/` and applied by validation middleware. The API uses Pino for structured logging; development logs are pretty-printed, while production logs are JSON. Log verbosity is fixed by the application.
