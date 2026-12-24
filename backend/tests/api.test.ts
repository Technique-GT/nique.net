import jwt from "jsonwebtoken";
import request from "supertest";
import { describe, expect, it } from "vitest";
import { createApp } from "#app";
import User from "../src/models/User";
import { testEnv } from "./setup";

const app = createApp();

// Helper to generate test JWT tokens
const generateToken = (payload: {
    id: string;
    name: string;
    isAdmin: boolean;
}) => {
    return jwt.sign(payload, testEnv.JWT_SIGNING_SECRET, {
        expiresIn: "1h",
    });
};

const adminToken = generateToken({
    id: "000000000000000000000001",
    name: "Admin User",
    isAdmin: true,
});

describe("Health Endpoint", () => {
    it("GET /api/health returns success", async () => {
        const res = await request(app).get("/api/health");

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.message).toBe("Server is running");
        expect(res.body.timestamp).toBeDefined();
    });
});

describe("Google Auth Development Login", () => {
    it("logs in as Technique WebDev when NODE_ENV is development", async () => {
        const existingUser = await User.findOne({ name: "Technique WebDev" });
        const user =
            existingUser ??
            (await User.create({
                name: "Technique WebDev",
                isAdmin: false,
            }));

        const previousNodeEnv = env.NODE_ENV;
        env.NODE_ENV = "development";
        try {
            const response = await request(app)
                .get("/api/auth/google")
                .query({ redirect: "http://localhost:5174/dash" });

            expect(response.status).toBe(302);
            expect(response.headers.location).toBe(
                "http://localhost:5174/dash",
            );

            const setCookieHeader = response.headers["set-cookie"];
            const jwtCookie = Array.isArray(setCookieHeader)
                ? setCookieHeader.find((cookie) => cookie.startsWith("jwt="))
                : undefined;
            expect(jwtCookie).toBeDefined();

            const token = jwtCookie?.split(";")[0]?.slice("jwt=".length);
            expect(token).toBeTruthy();
            if (!token) {
                throw new Error("Development login did not set a JWT cookie");
            }

            const currentUserResponse = await request(app)
                .get("/api/auth/me")
                .set("Authorization", `Bearer ${token}`);

            expect(currentUserResponse.status).toBe(200);
            expect(currentUserResponse.body.data.name).toBe("Technique WebDev");
        } finally {
            env.NODE_ENV = previousNodeEnv;
            if (!existingUser) {
                await User.deleteOne({ _id: user._id });
            }
        }
    });
});

describe("CORS", () => {
    it("allows the dashboard CSRF header on mutation preflights", async () => {
        const res = await request(app)
            .options("/api/auth/login")
            .set("Origin", "http://localhost:5174")
            .set("Access-Control-Request-Method", "POST")
            .set("Access-Control-Request-Headers", "content-type,x-csrf-token");

        expect(res.status).toBe(204);
        expect(res.headers["access-control-allow-origin"]).toBe(
            "http://localhost:5174",
        );
        expect(res.headers["access-control-allow-headers"]).toContain(
            "x-csrf-token",
        );
    });
});

describe("Articles Endpoints", () => {
    describe("GET /api/articles/feed", () => {
        it("returns paginated articles", async () => {
            const res = await request(app).get("/api/articles/feed?limit=5");

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.pagination).toBeDefined();
            expect(res.body.pagination.limit).toBeDefined();
        });

        it("filters by categoryId", async () => {
            const res = await request(app).get(
                "/api/articles/feed?categoryId=65f0a305095c8b6a0b100004",
            );

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
        });

        it("rejects invalid limit", async () => {
            const res = await request(app).get("/api/articles/feed?limit=abc");

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
            expect(res.body.errors).toBeDefined();
        });

        it("rejects negative page", async () => {
            const res = await request(app).get("/api/articles/feed?page=-1");

            expect(res.status).toBe(400);
            expect(res.body.success).toBe(false);
        });
    });

    describe("GET /api/articles/published", () => {
        it("returns published articles only", async () => {
            const res = await request(app).get(
                "/api/articles/published?limit=5",
            );

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toBeInstanceOf(Array);
        });
    });

    describe("GET /api/articles/category/:category", () => {
        it("supports paginated category requests", async () => {
            const res = await request(app).get(
                "/api/articles/category/65f0a305095c8b6a0b100004?limit=2&page=1",
            );

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.pagination).toBeDefined();
            expect(res.body.pagination.limit).toBe(2);
        });
    });

    describe("GET /api/articles/:id", () => {
        it("returns 400 for invalid ObjectId", async () => {
            const res = await request(app).get("/api/articles/invalid-id");

            expect(res.status).toBe(400);
        });

        it("returns 404 for non-existent article", async () => {
            const res = await request(app).get(
                "/api/articles/000000000000000000000000",
            );

            expect(res.status).toBe(404);
        });
    });

    describe("GET /api/articles/slug/:slug", () => {
        it("returns 404 for non-existent slug", async () => {
            const res = await request(app).get(
                "/api/articles/slug/non-existent-slug-12345",
            );

            expect(res.status).toBe(404);
        });
    });
});

describe("Categories Endpoints", () => {
    it("GET /api/categories returns all categories (public)", async () => {
        const res = await request(app).get("/api/categories");

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toBeInstanceOf(Array);
    });
});

describe("Tags Endpoints", () => {
    it("GET /api/tags returns all tags (public)", async () => {
        const res = await request(app).get("/api/tags");

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toBeInstanceOf(Array);
    });
});

describe("Users Endpoints", () => {
    it("GET /api/users requires authentication", async () => {
        const res = await request(app).get("/api/users");

        expect(res.status).toBe(401);
    });

    it("GET /api/users returns data for admin", async () => {
        const res = await request(app)
            .get("/api/users")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toBeInstanceOf(Array);
    });

    it("GET /api/users/:id requires authentication", async () => {
        const res = await request(app).get(
            "/api/users/000000000000000000000001",
        );

        expect(res.status).toBe(401);
    });

    it("PUT /api/users/:id clears profilePictureUrl when null is provided", async () => {
        const created = await User.create({
            name: `Headshot Clear Test ${Date.now()}`,
            isAdmin: false,
            profilePictureUrl: "https://example.com/headshot.png",
            socialLinks: [],
        });

        const res = await request(app)
            .put(`/api/users/${created._id.toString()}`)
            .set("Authorization", `Bearer ${adminToken}`)
            .send({ profilePictureUrl: null });

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data.profilePictureUrl).toBeUndefined();

        const reloaded = await User.findById(created._id).lean();
        expect(reloaded?.profilePictureUrl).toBeUndefined();
    });
});

describe("Authors Endpoints", () => {
    it("GET /api/authors/:authorName returns public author fields", async () => {
        const uniqueAuthorName = `Author API Test ${Date.now()}`;
        await User.create({
            name: uniqueAuthorName,
            bio: "A short test bio",
            isAdmin: false,
            email: `author-api-${Date.now()}@example.com`,
            googleSub: `author-api-sub-${Date.now()}`,
            profilePictureUrl: "https://example.com/avatar.png",
            socialLinks: [
                { platform: "instagram", url: "https://instagram.com/author" },
            ],
        });

        const res = await request(app).get(
            `/api/authors/${encodeURIComponent(uniqueAuthorName)}`,
        );

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toBeDefined();
        expect(res.body.data.name).toBe(uniqueAuthorName);
        expect(res.body.data.bio).toBe("A short test bio");
        expect(res.body.data.profilePictureUrl).toBe(
            "https://example.com/avatar.png",
        );
        expect(Array.isArray(res.body.data.socialLinks)).toBe(true);

        // Sensitive fields should not be exposed
        expect(res.body.data.email).toBeUndefined();
        expect(res.body.data.googleSub).toBeUndefined();
        expect(res.body.data.isAdmin).toBeUndefined();
    });

    it("GET /api/authors/:authorName returns 404 for unknown author", async () => {
        const res = await request(app).get(
            `/api/authors/${encodeURIComponent(`missing-author-${Date.now()}`)}`,
        );

        expect(res.status).toBe(404);
        expect(res.body.success).toBe(false);
    });
});

describe("Slivers Endpoints", () => {
    it("GET /api/slivers/all requires authentication", async () => {
        const res = await request(app).get("/api/slivers/all");

        expect(res.status).toBe(401);
    });

    it("GET /api/slivers/all returns all slivers for admin", async () => {
        const res = await request(app)
            .get("/api/slivers/all")
            .set("Authorization", `Bearer ${adminToken}`);

        expect(res.status).toBe(200);
        expect(res.body.success).toBe(true);
        expect(res.body.data).toBeInstanceOf(Array);
        expect(res.body.count).toBeDefined();
        expect(res.body.pagination).toBeDefined();
    });
});

describe("Comments Endpoints", () => {
    describe("GET /api/comments (admin)", () => {
        it("requires authentication", async () => {
            const res = await request(app).get("/api/comments");

            expect(res.status).toBe(401);
        });

        it("returns comments for admin", async () => {
            const res = await request(app)
                .get("/api/comments")
                .set("Authorization", `Bearer ${adminToken}`);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toBeInstanceOf(Array);
            expect(res.body.pagination).toBeDefined();
        });
    });

    describe("GET /api/comments/by-article (public)", () => {
        it("returns comments for article", async () => {
            const res = await request(app).get(
                "/api/comments/by-article?articleId=000000000000000000000000",
            );

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            expect(res.body.data).toBeInstanceOf(Array);
        });
    });

    describe("POST /api/comments (public)", () => {
        it("rejects empty content", async () => {
            const res = await request(app)
                .post("/api/comments")
                .send({ articleId: "000000000000000000000000", content: "" });

            expect(res.status).toBe(400);
        });

        it("rejects missing articleId", async () => {
            const res = await request(app)
                .post("/api/comments")
                .send({ content: "Test comment" });

            expect(res.status).toBe(400);
        });
    });
});

describe("Admin Endpoints", () => {
    it("GET /api/admin/articles returns 401 when unauthorized", async () => {
        const res = await request(app).get("/api/admin/articles?limit=5");
        expect(res.status).toBe(401);
    });
});

describe("404 Handler", () => {
    it("returns 404 for unknown routes", async () => {
        const res = await request(app).get("/api/unknown-route");

        expect(res.status).toBe(404);
        expect(res.body.success).toBe(false);
        expect(res.body.message).toContain("not found");
    });
});
