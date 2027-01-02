import { defineConfig } from "vitest/config";

export default defineConfig({
    test: {
        projects: [
            {
                extends: true,
                test: {
                    name: "backend",
                    environment: "node",
                    include: ["backend/tests/**/*.test.ts"],
                    globals: true,
                    setupFiles: ["backend/tests/setup.ts"],
                    testTimeout: 30000,
                    hookTimeout: 30000,
                },
            },
            {
                extends: true,
                test: {
                    name: "dashboard",
                    environment: "node",
                    include: ["dashboard/tests/**/*.test.ts"],
                },
            },
            {
                extends: true,
                test: {
                    name: "frontend",
                    environment: "node",
                    include: ["frontend/tests/**/*.test.ts"],
                },
            },
        ],
    },
});
