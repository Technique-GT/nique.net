# Technique Monorepo

Technique is an npm-workspaces monorepo with three applications:

- `frontend/`: public-facing Vite and React site
- `dashboard/`: authenticated Vite and TanStack Router content management system
- `backend/`: Express and TypeScript API

## Setup

### Dev Container

The recommended setup uses the VS Code Dev Containers extension and Docker. The configuration builds a Node.js 24 app container and starts a MongoDB 7.0 service. It also installs MongoDB database tools in the app container, the GitHub CLI, and VS Code extensions for Biome, MongoDB, and GitHub Pull Requests.

Prerequisites:

- Docker Desktop, OrbStack, or another Docker-compatible runtime
- Visual Studio Code
- [VS Code Dev Containers extension](https://marketplace.visualstudio.com/items?itemName=ms-vscode-remote.remote-containers)

Clone the repository, open it in VS Code, and run **Dev Containers: Reopen in Container** from the Command Palette:

```sh
git clone <repository-url>
cd nique.net
code .
```

Container creation installs workspace dependencies and the global Biome and Infisical CLIs. GitHub Codespaces uses the same Dev Container configuration.

References:

- [VS Code Dev Containers](https://code.visualstudio.com/docs/devcontainers/containers)
- [Dev Containers specification](https://containers.dev/)
- [Docker Compose](https://docs.docker.com/compose/)

### Manual Installation

Install Node.js 24, MongoDB 7.0, and the [MongoDB Database Tools](https://www.mongodb.com/docs/database-tools/) on your machine. Install the monorepo dependencies from the repository root:

```sh
npm install
```

The Dev Container uses built-in development settings and does not require a local environment file. For a manual setup or custom service URLs, copy [`.env.example`](.env.example) to `.env` in the repository root and fill in the values needed for your environment. For a local MongoDB installed on your host, set `ATLAS_URI` to `mongodb://localhost:27017`; the default `mongodb` hostname is only resolvable inside the Dev Container network. The example is the authoritative list of application environment variables. Keep credentials out of source control.

## Running the Application

### Development

Start all three applications from the repository root:

```sh
npm run dev
```

This starts the API, public site, and dashboard concurrently, using local environment variables and backend defaults. By default, the backend connects to the local development database `nique_dev` at `mongodb://mongodb:27017`.
See [backend/README.md](backend/README.md) for backend-specific environment settings and implementation details.

Run an individual app in its own terminal if needed:

```sh
npm run dev:api   # Backend API: http://localhost:5050
npm run dev:web   # Public frontend: http://localhost:5173
npm run dev:dash  # Dashboard: http://localhost:5174
```

In the Dev Container, these ports are forwarded automatically. MongoDB is available to other containers at `mongodb:27017`; it is not exposed as a forwarded host port by default.

#### Local Database

The Dev Container starts a MongoDB 7.0 service with persistent data in the `mongodb-data` Docker volume. The app container has the MongoDB VS Code extension and the `mongodump`/`mongorestore` database tools. `mongosh` is not installed in the app container; use the VS Code extension to browse or query documents.

To connect using the MongoDB VS Code extension, create a connection with:

```text
mongodb://mongodb:27017
```

Select the `nique_dev` database. Outside the Dev Container, use the address of your own MongoDB server (commonly `mongodb://localhost:27017`).

The backend's models and database structure are documented in [backend/README.md](backend/README.md).

##### Seed local development data

The repository includes a local starter dataset under `localDatabase/data/nique_dev/`. It lets you develop and test without access to staging or other shared databases. Restore it after MongoDB is running:

```sh
./localDatabase/seed.sh
```

The script asks for confirmation because it drops existing collections in the local `nique_dev` database before restoring the fixture. It does not target staging. Do not modify the scripts to point at a shared or production database.

The included scripts connect to the Dev Container's MongoDB hostname. If you installed MongoDB directly on your host, restore the fixture with the local connection URI instead:

```sh
mongorestore --drop --uri="mongodb://localhost:27017" --db=nique_dev localDatabase/data/nique_dev
```

This also replaces collections in `nique_dev`; use it only against your local development database.

When intentionally refreshing the checked-in starter fixture, first prepare useful test data in your local `nique_dev` database, then run the dump script from the repository root:

```sh
./localDatabase/dump.sh
```

Confirm the prompt to replace the checked-in fixture. Review the resulting files before committing: include only appropriate development/test content, and never include staging/production data, secrets, or personal information. The scripts use MongoDB Database Tools; see [mongodump](https://www.mongodb.com/docs/database-tools/mongodump/) and [mongorestore](https://www.mongodb.com/docs/database-tools/mongorestore/) for details.

### Staging

`npm run staging` starts the same three applications as `npm run dev`, but injects the staging environment variables from Infisical:

```sh
npm run staging
```

This uses the staging MongoDB connection and other staging configuration supplied by Infisical. It is for testing against the staging environment, not routine local work. **Do not run local database dump or seed scripts against staging.**

#### Infisical

Staging access is granted by the project team. If you need access, contact [technology@nique.net](mailto:technology@nique.net). After you have been granted access, authenticate with Infisical as directed by the team (the CLI login command is `infisical login`), then run `npm run staging`.

If you do not have access or are not logged in, Infisical will return an authorization or authentication error. Do not copy secrets into source files, commit them, or share them in issues or pull requests.

References:

- [Infisical CLI overview](https://infisical.com/docs/cli/overview)
- [Infisical secrets management](https://infisical.com/docs/documentation/platform/secrets-management)

## Build, Test, and Quality Checks

Run these checks from the repository root before committing changes. They match the main checks used for pull requests:

```sh
npx biome check   # Biome lint, formatting, and import checks
npx knip    # Find unused files, exports, and dependencies
npm test        # Run backend API tests
npm run build   # Type-check and build backend, frontend, and dashboard
```

`npm test` uses the test-specific settings in [`backend/tests/setup.ts`](backend/tests/setup.ts); it does not require the root `.env`. `ATLAS_URI` defaults to `mongodb://mongodb:27017/`, `MONGO_DB_NAME` to `test`, and `JWT_SIGNING_SECRET` to a local-only value. Override these through the test process environment when needed, and point `ATLAS_URI` only at a local/test MongoDB instance—never staging or production.

If `npx biome check` reports formatting issues, `npx biome check:fix` applies safe automatic fixes. Review the resulting changes before committing. `npx biome check:unsafe` enables additional potentially unsafe fixes and should only be used deliberately.

## Troubleshooting

### Rebuild the Dev Container

If container configuration changes are not applied, run **Dev Containers: Rebuild Container** from the Command Palette. Use **Dev Containers: Rebuild Without Cache** for a full image rebuild.

### Dependencies are out of sync

From the repository root, run:

```sh
npm install
```

For a clean lockfile install, use `npm ci`; it replaces existing `node_modules` contents.

### MongoDB is unavailable

Check the Compose service status and logs from the repository root:

```sh
docker compose -f .devcontainer/docker-compose.yml ps
docker compose -f .devcontainer/docker-compose.yml logs mongodb
```

The app container waits for MongoDB's health check before it starts.

### A forwarded app port is missing

Open the VS Code **Ports** view and check ports `5050`, `5173`, and `5174`. If a port is missing, use **Ports: Forward a Port** and enter its number.
