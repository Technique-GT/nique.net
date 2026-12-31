import { describe, expect, it } from "vitest";
import { feedQuerySchema } from "../src/schemas/article.feed.schema";
import { listCommentsQuerySchema } from "../src/schemas/comment.admin.query.schema";
import { createCommentBodySchema } from "../src/schemas/comment.schema";
import {
    createArticleBodySchema,
    createComicBodySchema,
    updateArticleBodySchema,
    updateComicBodySchema,
    updateComicStatusBodySchema,
} from "../src/schemas/content.mutate.schema";
import {
    contentPaginationQuerySchema,
    listArticlesQuerySchema,
    listComicsQuerySchema,
    publishedArticlesQuerySchema,
    publishedComicsQuerySchema,
} from "../src/schemas/content.query.schema";
import {
    createUserBodySchema,
    updateUserBodySchema,
} from "../src/schemas/user.schema";

describe("Zod Schemas", () => {
    describe("feedQuerySchema", () => {
        it("accepts valid query params", () => {
            const result = feedQuerySchema.safeParse({
                page: "1",
                limit: "20",
                search: "test",
                categoryId: "65f0a305095c8b6a0b100004",
            });

            expect(result.success).toBe(true);
        });

        it("coerces string numbers to numbers", () => {
            const result = feedQuerySchema.safeParse({
                page: "5",
                limit: "10",
            });

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.page).toBe(5);
                expect(result.data.limit).toBe(10);
            }
        });

        it("applies defaults when params missing", () => {
            const result = feedQuerySchema.safeParse({});

            expect(result.success).toBe(true);
            if (result.success) {
                expect(result.data.page).toBe(1);
                expect(result.data.limit).toBe(20);
            }
        });

        it("rejects invalid page", () => {
            const result = feedQuerySchema.safeParse({ page: "abc" });

            expect(result.success).toBe(false);
        });

        it("rejects page less than 1", () => {
            const result = feedQuerySchema.safeParse({ page: "0" });

            expect(result.success).toBe(false);
        });

        it("rejects limit greater than max", () => {
            const result = feedQuerySchema.safeParse({ limit: "100" });

            expect(result.success).toBe(false);
        });
    });

    describe("listArticlesQuerySchema", () => {
        it("accepts valid query", () => {
            const result = listArticlesQuerySchema.safeParse({
                page: "1",
                limit: "20",
                search: "hello",
            });

            expect(result.success).toBe(true);
        });

        it("accepts empty query", () => {
            const result = listArticlesQuerySchema.safeParse({});

            expect(result.success).toBe(true);
        });
    });

    describe("publishedArticlesQuerySchema", () => {
        it("accepts valid query", () => {
            const result = publishedArticlesQuerySchema.safeParse({
                page: "2",
                limit: "15",
            });

            expect(result.success).toBe(true);
        });
    });

    describe("createArticleBodySchema", () => {
        it("accepts valid article body", () => {
            const result = createArticleBodySchema.safeParse({
                title: "Test Article",
                content: "<p>Test content</p>",
                categoryId: "65f0a305095c8b6a0b100004",
            });

            expect(result.success).toBe(true);
        });

        it("rejects missing title", () => {
            const result = createArticleBodySchema.safeParse({
                content: "<p>Test content</p>",
                categoryId: "65f0a305095c8b6a0b100004",
            });

            expect(result.success).toBe(false);
        });

        it("rejects empty title", () => {
            const result = createArticleBodySchema.safeParse({
                title: "",
                content: "<p>Test content</p>",
                categoryId: "65f0a305095c8b6a0b100004",
            });

            expect(result.success).toBe(false);
        });

        it("accepts optional fields", () => {
            const result = createArticleBodySchema.safeParse({
                title: "Test Article",
                content: "<p>Test content</p>",
                categoryId: "65f0a305095c8b6a0b100004",
                tagIds: [
                    "65f0a305095c8b6a0b100001",
                    "65f0a305095c8b6a0b100002",
                ],
                published: true,
                isFeatured: false,
                isSticky: false,
            });

            expect(result.success).toBe(true);
        });

        it("accepts a YouTube video ID", () => {
            const result = createArticleBodySchema.safeParse({
                title: "Test Article",
                content: "<p>Test content</p>",
                categoryId: "65f0a305095c8b6a0b100004",
                youtubeVideoId: "dQw4w9WgXcQ",
            });

            expect(result.success).toBe(true);
        });

        it("rejects a YouTube URL instead of a video ID", () => {
            const result = createArticleBodySchema.safeParse({
                title: "Test Article",
                content: "<p>Test content</p>",
                categoryId: "65f0a305095c8b6a0b100004",
                youtubeVideoId: "https://youtube.com/watch?v=dQw4w9WgXcQ",
            });

            expect(result.success).toBe(false);
        });
    });

    describe("updateArticleBodySchema", () => {
        it("accepts partial updates", () => {
            const result = updateArticleBodySchema.safeParse({
                title: "Updated Title",
            });

            expect(result.success).toBe(true);
        });

        it("accepts empty body", () => {
            const result = updateArticleBodySchema.safeParse({});

            expect(result.success).toBe(true);
        });

        it("accepts null to clear a YouTube video", () => {
            const result = updateArticleBodySchema.safeParse({
                youtubeVideoId: null,
            });

            expect(result.success).toBe(true);
        });
    });

    describe("listCommentsQuerySchema", () => {
        it("accepts valid query", () => {
            const result = listCommentsQuerySchema.safeParse({
                page: "1",
                limit: "50",
                approved: "true",
            });

            expect(result.success).toBe(true);
        });

        it("accepts articleId filter", () => {
            const result = listCommentsQuerySchema.safeParse({
                articleId: "65f0a305095c8b6a0b100004",
            });

            expect(result.success).toBe(true);
        });

        it("rejects invalid approved value", () => {
            const result = listCommentsQuerySchema.safeParse({
                approved: "yes",
            });

            expect(result.success).toBe(false);
        });
    });

    describe("createCommentBodySchema", () => {
        it("accepts valid comment", () => {
            const result = createCommentBodySchema.safeParse({
                articleId: "65f0a305095c8b6a0b100004",
                content: "This is a comment",
                username: "TestUser",
            });

            expect(result.success).toBe(true);
        });

        it("rejects missing content", () => {
            const result = createCommentBodySchema.safeParse({
                articleId: "65f0a305095c8b6a0b100004",
                username: "TestUser",
            });

            expect(result.success).toBe(false);
        });

        it("rejects missing articleId", () => {
            const result = createCommentBodySchema.safeParse({
                content: "This is a comment",
                username: "TestUser",
            });

            expect(result.success).toBe(false);
        });
    });

    describe("createUserBodySchema", () => {
        it("accepts instagram and linkedin social links", () => {
            const result = createUserBodySchema.safeParse({
                name: "Test User",
                socialLinks: [
                    {
                        platform: "instagram",
                        url: "https://instagram.com/testuser",
                    },
                    {
                        platform: "linkedin",
                        url: "https://linkedin.com/in/testuser",
                    },
                ],
            });

            expect(result.success).toBe(true);
        });

        it("rejects unsupported social platform", () => {
            const result = createUserBodySchema.safeParse({
                name: "Test User",
                socialLinks: [
                    {
                        platform: "twitter",
                        url: "https://twitter.com/testuser",
                    },
                ],
            });

            expect(result.success).toBe(false);
        });

        it("rejects social URL with wrong domain for platform", () => {
            const result = createUserBodySchema.safeParse({
                name: "Test User",
                socialLinks: [
                    {
                        platform: "instagram",
                        url: "https://linkedin.com/in/testuser",
                    },
                ],
            });

            expect(result.success).toBe(false);
        });
    });

    describe("updateUserBodySchema", () => {
        it("accepts profilePictureUrl null for clearing headshot", () => {
            const result = updateUserBodySchema.safeParse({
                profilePictureUrl: null,
            });

            expect(result.success).toBe(true);
        });
    });

    describe("Shared content schemas", () => {
        const authorId = "65f0a305095c8b6a0b100001";
        const secondAuthorId = "65f0a305095c8b6a0b100002";

        it("applies the default pagination values", () => {
            expect(contentPaginationQuerySchema.parse({})).toEqual({
                page: 1,
                limit: 20,
            });
        });

        it.each([
            { page: "0" },
            { page: "-1" },
            { page: "1.5" },
            { page: "invalid" },
            { limit: "0" },
            { limit: "101" },
            { limit: "invalid" },
        ])("rejects invalid pagination: %j", (query) => {
            expect(contentPaginationQuerySchema.safeParse(query).success).toBe(
                false,
            );
        });

        it("coerces valid pagination strings to numbers", () => {
            expect(
                contentPaginationQuerySchema.parse({
                    page: "2",
                    limit: "10",
                }),
            ).toEqual({
                page: 2,
                limit: 10,
            });
        });

        it("preserves the default comic gallery page size", () => {
            expect(publishedComicsQuerySchema.parse({})).toEqual({
                page: 1,
                limit: 24,
            });
        });

        it("accepts an author filter for published comics", () => {
            expect(publishedComicsQuerySchema.parse({ authorId })).toEqual({
                page: 1,
                limit: 24,
                authorId,
            });
        });

        it("rejects an invalid comic author filter", () => {
            expect(
                publishedComicsQuerySchema.safeParse({
                    authorId: "invalid",
                }).success,
            ).toBe(false);
        });

        it("defaults the admin comic status filter to all", () => {
            expect(listComicsQuerySchema.parse({})).toEqual({
                page: 1,
                limit: 20,
                status: "all",
            });
        });

        it.each([
            { status: "invalid" },
            { authorId: "invalid" },
            { search: "a".repeat(201) },
        ])("rejects invalid comic library filters: %j", (query) => {
            expect(listComicsQuerySchema.safeParse(query).success).toBe(false);
        });

        it("accepts a comic draft without an image", () => {
            expect(
                createComicBodySchema.safeParse({
                    title: "Test Comic",
                }).success,
            ).toBe(true);
        });

        it.each([
            {},
            { title: "" },
            { title: "   " },
            { title: 123 },
            { title: "a".repeat(201) },
        ])("rejects invalid comic titles: %j", (body) => {
            expect(createComicBodySchema.safeParse(body).success).toBe(false);
        });

        it.each([
            "",
            "https://example.com/comic.webp",
            "http://example.com/comic.png",
        ])("accepts a valid comic image value: %s", (imageUrl) => {
            expect(
                createComicBodySchema.safeParse({
                    title: "Test Comic",
                    imageUrl,
                }).success,
            ).toBe(true);
        });

        it.each([
            "javascript:alert(1)",
            "file:///image.png",
            "ftp://example.com/image.png",
            "not-a-url",
        ])("rejects invalid comic image URLs: %s", (imageUrl) => {
            expect(
                createComicBodySchema.safeParse({
                    title: "Test Comic",
                    imageUrl,
                }).success,
            ).toBe(false);
        });

        it("accepts an array of author IDs", () => {
            const authors = [authorId, secondAuthorId];

            expect(
                createComicBodySchema.parse({
                    title: "Test Comic",
                    authors,
                }).authors,
            ).toEqual(authors);
        });

        it("accepts explicitly ordered author objects", () => {
            const authors = [
                { authorId, order: 1 },
                { authorId: secondAuthorId, order: 0 },
            ];

            expect(
                createComicBodySchema.parse({
                    title: "Test Comic",
                    authors,
                }).authors,
            ).toEqual(authors);
        });

        it("accepts both author formats for articles", () => {
            const authors = [authorId, { authorId: secondAuthorId, order: 1 }];

            expect(
                createArticleBodySchema.parse({
                    title: "Test Article",
                    content: "<p>Test content</p>",
                    categoryId: authorId,
                    authors,
                }).authors,
            ).toEqual(authors);
        });

        it.each([
            { authors: "invalid" },
            { authors: ["invalid-id"] },
            { authors: [{ order: 0 }] },
            { authors: [{ authorId: "invalid" }] },
            { authors: [{ authorId, order: -1 }] },
            { authors: [{ authorId, order: 1.5 }] },
            { authors: [{ authorId, order: "invalid" }] },
        ])("rejects malformed authors: %j", (body) => {
            expect(
                createComicBodySchema.safeParse({
                    title: "Test Comic",
                    ...body,
                }).success,
            ).toBe(false);
        });

        it("accepts partial comic updates", () => {
            expect(
                updateComicBodySchema.safeParse({
                    title: "Updated Comic",
                }).success,
            ).toBe(true);
        });

        it("allows clearing a comic draft image", () => {
            expect(updateComicBodySchema.parse({ imageUrl: "" })).toEqual({
                imageUrl: "",
            });
        });

        it("accepts boolean publication status", () => {
            expect(
                updateComicStatusBodySchema.parse({ published: true }),
            ).toEqual({ published: true });

            expect(
                updateComicStatusBodySchema.parse({ published: false }),
            ).toEqual({ published: false });
        });

        it.each([
            {},
            { published: "true" },
            { published: 1 },
            { published: null },
        ])("rejects invalid publication status: %j", (body) => {
            expect(updateComicStatusBodySchema.safeParse(body).success).toBe(
                false,
            );
        });
    });
});
