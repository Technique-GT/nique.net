import { fc, test } from "@fast-check/vitest";
import { omit } from "lodash";
import { describe, expect } from "vitest";
import { getEnv } from "#env";

const nodeEnvOptions = new Set(["development", "staging", "production"]);

const localDevelopmentEnv: Record<string, string | boolean> = {
    CLOUDFLARE_PURGE_ENABLED: false,
    NODE_ENV: "development",
    R2_ACCESS_KEY_ID: "",
    R2_ACCOUNT_ID: "",
    R2_BUCKET_NAME: "",
    R2_SECRET_ACCESS_KEY: "",
    ATLAS_URI: "mongodb://mongodb:27017/",
    MONGO_DB_NAME: "nique_dev",
    PROD_DB_NAME: "technique",
    STAGING_DB_NAME: "nique_dev",
    GOOGLE_CLIENT_ID: "",
    GOOGLE_CLIENT_SECRET: "",
    CLOUDFLARE_API_TOKEN: "",
    CLOUDFLARE_ZONE_ID: "",
    ALLOW_SEARCH_ENGINE_INDEXING: false,
    API_URL: "http://localhost:5050/api/",
    DASHBOARD_URL: "http://localhost:5174",
    JWT_COOKIE_NAME: "nique_local_jwt",
    JWT_SIGNING_SECRET:
        "82901f6d85105d4296006f8adb5ff7db7058d846e7b923b65d8a964d6bac977f",
    MEDIA_URL: "",
    PUBLIC_URL: "http://localhost:5173",
};

const prodRequired = Object.keys(omit(localDevelopmentEnv, ["NODE_ENV"]));

const stagingNotRequired = ["CLOUDFLARE_API_TOKEN", "CLOUDFLARE_ZONE_ID"];
const stagingRequired = prodRequired.filter(
    (key) => !stagingNotRequired.includes(key),
);

const localNotRequired = [
    "R2_ACCESS_KEY_ID",
    "R2_ACCOUNT_ID",
    "R2_BUCKET_NAME",
    "R2_SECRET_ACCESS_KEY",
    "GOOGLE_CLIENT_ID",
    "GOOGLE_CLIENT_SECRET",
    "MEDIA_URL",
];
const localRequired = stagingRequired.filter(
    (key) => !localNotRequired.includes(key),
);

const mockEnvGenerators = {
    CLOUDFLARE_PURGE_ENABLED: fc.constantFrom("true", "false"),
    NODE_ENV: fc.constantFrom("development", "staging", "production"),
    R2_ACCESS_KEY_ID: fc.string({ minLength: 1, maxLength: 100 }),
    R2_ACCOUNT_ID: fc.string({ minLength: 1, maxLength: 100 }),
    R2_BUCKET_NAME: fc.string({ minLength: 1, maxLength: 100 }),
    R2_SECRET_ACCESS_KEY: fc.string({ minLength: 1, maxLength: 100 }),
    ATLAS_URI: fc.string({ minLength: 1, maxLength: 100 }),
    MONGO_DB_NAME: fc.string({ minLength: 1, maxLength: 100 }),
    PROD_DB_NAME: fc.string({ minLength: 1, maxLength: 100 }),
    STAGING_DB_NAME: fc.string({ minLength: 1, maxLength: 100 }),
    GOOGLE_CLIENT_ID: fc.string({ minLength: 1, maxLength: 100 }),
    GOOGLE_CLIENT_SECRET: fc.string({ minLength: 1, maxLength: 100 }),
    CLOUDFLARE_API_TOKEN: fc.string({ minLength: 1, maxLength: 100 }),
    CLOUDFLARE_ZONE_ID: fc.string({ minLength: 1, maxLength: 100 }),
    ALLOW_SEARCH_ENGINE_INDEXING: fc.constantFrom("true", "false"),
    API_URL: fc.webUrl(),
    DASHBOARD_URL: fc.webUrl(),
    JWT_COOKIE_NAME: fc.string({ minLength: 1, maxLength: 100 }),
    JWT_SIGNING_SECRET: fc.string({ minLength: 1, maxLength: 100 }),
    MEDIA_URL: fc.webUrl(),
    PUBLIC_URL: fc.webUrl(),
} satisfies Record<string, fc.Arbitrary<string>>;

type MockEnvKey = keyof typeof mockEnvGenerators;
type MockEnvOverrides = Partial<
    Record<MockEnvKey, string | fc.Arbitrary<string>>
>;

function createMockEnv(overrides: MockEnvOverrides = {}) {
    const generators: Record<MockEnvKey, fc.Arbitrary<string | undefined>> = {
        ...mockEnvGenerators,
    };

    for (const key of Object.keys(overrides) as MockEnvKey[]) {
        const override = overrides[key];
        if (override !== undefined) {
            generators[key] =
                typeof override === "string" ? fc.constant(override) : override;
        }
        if (key === "NODE_ENV" && override === undefined) {
            generators[key] = fc.constant(undefined);
        }
    }

    return fc.record(generators);
}

function convertBooleanEnv(env: Record<MockEnvKey, string | undefined>) {
    const cFPurgeEnabled = env.CLOUDFLARE_PURGE_ENABLED === "true";
    const allowSearchEngineIndexing =
        env.ALLOW_SEARCH_ENGINE_INDEXING === "true";

    return {
        ...env,
        CLOUDFLARE_PURGE_ENABLED: cFPurgeEnabled,
        ALLOW_SEARCH_ENGINE_INDEXING: allowSearchEngineIndexing,
    };
}

describe("Basic Environment Variables", () => {
    test.prop([createMockEnv()])(
        "Completed input returns same output",
        (mockEnv) => {
            expect(getEnv(mockEnv)).toEqual(convertBooleanEnv(mockEnv));
        },
    );

    test.prop([createMockEnv({ NODE_ENV: undefined })])(
        "Empty NODE_ENV returns default local development values",
        (mockEnv) => {
            expect(getEnv(mockEnv)).toEqual(localDevelopmentEnv);
        },
    );

    test.prop([
        createMockEnv({
            NODE_ENV: fc
                .string({ minLength: 1 })
                .filter((value) => !nodeEnvOptions.has(value)),
        }),
    ])("Invalid NODE_ENV throws error", (mockEnv) => {
        expect(() => getEnv(mockEnv)).toThrow();
    });

    test.prop([
        createMockEnv({
            CLOUDFLARE_PURGE_ENABLED: fc
                .string()
                .filter((string) => !["true", "false"].includes(string)),
        }),
    ])("Invalid CLOUDFLARE_PURGE_ENABLED throws error", (mockEnv) => {
        expect(() => getEnv(mockEnv)).toThrow();
    });

    test.prop([
        createMockEnv({
            ALLOW_SEARCH_ENGINE_INDEXING: fc
                .string()
                .filter((string) => !["true", "false"].includes(string)),
        }),
    ])("Invalid ALLOW_SEARCH_ENGINE_INDEXING throws error", (mockEnv) => {
        expect(() => getEnv(mockEnv)).toThrow();
    });

    test.prop([
        createMockEnv({ NODE_ENV: "production" }),
        fc.constantFrom(...prodRequired),
    ])("Production throws when a required key is missing", (mockEnv, key) => {
        expect(() => getEnv(omit(mockEnv, key))).toThrow();
    });

    test.prop([
        createMockEnv({ NODE_ENV: "staging" }),
        fc.constantFrom(...stagingRequired),
    ])("Staging throws when a required key is missing", (mockEnv, key) => {
        expect(() => getEnv(omit(mockEnv, key))).toThrow();
    });

    test.prop([
        createMockEnv({ NODE_ENV: "development" }),
        fc.constantFrom(...localRequired),
    ])("Development throws when a required key is missing", (mockEnv, key) => {
        expect(() => getEnv(omit(mockEnv, key))).toThrow();
    });
});
