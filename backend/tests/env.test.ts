import { fc, test } from "@fast-check/vitest";
import { describe, expect } from "vitest";
import { getEnv } from "#env";

function createMockEnv(overrides: Record<string, string> = {}) {
    const envString = fc.string({ minLength: 1, maxLength: 100 });
    const envBoolean = fc.constantFrom("true", "false");
    const mockEnv = fc.record({
        CLOUDFLARE_PURGE_ENABLED: envBoolean,
        NODE_ENV: fc.constantFrom("development", "staging", "production"),
        R2_ACCESS_KEY_ID: envString,
        R2_ACCOUNT_ID: envString,
        R2_BUCKET_NAME: envString,
        R2_SECRET_ACCESS_KEY: envString,
        ATLAS_URI: envString,
        MONGO_DB_NAME: envString,
        PROD_DB_NAME: envString,
        STAGING_DB_NAME: envString,
        GOOGLE_CLIENT_ID: envString,
        GOOGLE_CLIENT_SECRET: envString,
        CLOUDFLARE_API_TOKEN: envString,
        CLOUDFLARE_ZONE_ID: envString,
        ALLOW_SEARCH_ENGINE_INDEXING: envBoolean,
        API_URL: fc.webUrl(),
        DASHBOARD_URL: fc.webUrl(),
        JWT_COOKIE_NAME: envString,
        JWT_SIGNING_SECRET: envString,
        MEDIA_URL: fc.webUrl(),
        PUBLIC_URL: fc.webUrl(),
    });
    return mockEnv.map((env) => ({ ...env, ...overrides }));
}

describe("Basic Environment Variables", () => {
    test.prop([createMockEnv()])(
        "Completed input returns same output",
        (mockEnv) => {
            expect(getEnv(mockEnv)).toEqual({ ...mockEnv });
        },
    );

    test.prop([createMockEnv({ NODE_ENV: "test" })])(
        "Invalid NODE_ENV throws error",
        (mockEnv) => {
            expect(() => getEnv(mockEnv)).toThrow();
        },
    );
});
