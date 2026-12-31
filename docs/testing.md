# Testing

## Running tests

Vitest is configured for all three workspaces in the root [Vitest config](../vitest.config.mts). The root command runs all configured projects:

```sh
npm test
```

To run one workspace project from the repository root:

```sh
npx vitest run --project backend
npx vitest run --project dashboard
npx vitest run --project frontend
```

## Writing tests

Add TypeScript test files matching `*.test.ts` under the relevant workspace's `tests/` directory. Import the function you whish to test and any Vitest functions you plan to use for testing. Create an example input for your function and corresponding output that the function you are testing should return to test its functionality. If you are new to unit testing you can reference Vitest's [test writing guide](https://vitest.dev/guide/learn/writing-tests). For more advanced test that can simulate thousands of example inputs and corresponding outputs consider using [fast-check](https://fast-check.dev/docs/introduction/).

## Backend Database Connection

Backend tests use a temporary MongoDB instance, not the configured production or staging database. The shared project setup in [backend/tests/setup.ts](../backend/tests/setup.ts) starts a `MongoMemoryServer`, connects Mongoose to a database named `test`, then disconnects and stops the server after the tests. When writing tests you can insert data into the test database for the function you are testing to reference before verifying its output. For more information about the `MongoMemoryServer` reference the [mongodb-memory-server](https://typegoose.github.io/mongodb-memory-server/) documentation.
