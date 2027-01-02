import type { Request, Response } from "express";
import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    createComic,
    updateComicStatus,
} from "../src/controllers/admin.comic.controller";
import {
    getComicBySlug,
    getPublishedComics,
} from "../src/controllers/comic.controller";
import type { AuthRequest } from "../src/middleware/auth.middleware";
import Comic from "../src/models/Comic";
import User from "../src/models/User";

vi.mock("../src/models/Comic", () => ({
    default: {
        find: vi.fn(),
        findOne: vi.fn(),
        countDocuments: vi.fn(),
        create: vi.fn(),
    },
}));

vi.mock("../src/models/User", () => ({
    default: {
        countDocuments: vi.fn(),
    },
}));

const userId = "65f0a305095c8b6a0b100001";
const comicId = "65f0a305095c8b6a0b100002";

function createRequest(
    user: AuthRequest["user"],
    published = true,
    id = comicId,
): Parameters<typeof updateComicStatus>[0] {
    return {
        user,
        params: { id },
        body: { published },
    } as Parameters<typeof updateComicStatus>[0];
}

function createResponse() {
    const response = {
        json: vi.fn(),
        status: vi.fn(),
    };

    response.status.mockReturnValue(response);
    return response;
}

describe("updateComicStatus", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("rejects an invalid user session", async () => {
        const response = createResponse();

        await updateComicStatus(
            createRequest(undefined),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(401);
        expect(Comic.findOne).not.toHaveBeenCalled();
    });

    it("prevents non-admin users from publishing comics", async () => {
        const response = createResponse();

        await updateComicStatus(
            createRequest({ id: userId, isAdmin: false }),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(403);
        expect(Comic.findOne).not.toHaveBeenCalled();
    });

    it.each([
        {
            imageUrl: "",
            authors: [{ authorId: userId, order: 0 }],
        },
        {
            imageUrl: "https://example.com/comic.webp",
            authors: [],
        },
    ])("rejects incomplete comics before publishing", async (fields) => {
        const comic = {
            ...fields,
            published: false,
            publishedAt: null,
            save: vi.fn(),
        };

        vi.mocked(Comic.findOne).mockResolvedValue(comic as never);

        const response = createResponse();

        await updateComicStatus(
            createRequest({ id: userId, isAdmin: true }),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(400);
        expect(comic.save).not.toHaveBeenCalled();
        expect(comic.published).toBe(false);
    });

    it("preserves an existing publication date", async () => {
        const publishedAt = new Date("2026-01-01T12:00:00Z");

        const comic = {
            imageUrl: "https://example.com/comic.webp",
            authors: [{ authorId: userId, order: 0 }],
            published: true,
            publishedAt,
            save: vi.fn().mockResolvedValue(undefined),
        };

        vi.mocked(Comic.findOne).mockResolvedValue(comic as never);

        const response = createResponse();

        await updateComicStatus(
            createRequest({ id: userId, isAdmin: true }),
            response as unknown as Response,
        );

        expect(comic.published).toBe(true);
        expect(comic.publishedAt).toEqual(publishedAt);
        expect(comic.save).toHaveBeenCalledOnce();
        expect(response.json).toHaveBeenCalledWith({
            success: true,
            data: comic,
        });
    });

    it("allows publishing comics with identical titles and images", async () => {
        const secondComicId = "65f0a305095c8b6a0b100004";

        const sharedFields = {
            title: "Duplicate Comic",
            imageUrl: "https://example.com/comic.webp",
            authors: [{ authorId: userId, order: 0 }],
            published: false,
            publishedAt: null,
        };

        const firstComic = {
            ...sharedFields,
            slug: `duplicate-comic-${comicId}`,
            save: vi.fn().mockResolvedValue(undefined),
        };

        const secondComic = {
            ...sharedFields,
            slug: `duplicate-comic-${secondComicId}`,
            save: vi.fn().mockResolvedValue(undefined),
        };

        vi.mocked(Comic.findOne)
            .mockResolvedValueOnce(firstComic as never)
            .mockResolvedValueOnce(secondComic as never);

        const firstResponse = createResponse();
        const secondResponse = createResponse();

        await updateComicStatus(
            createRequest({ id: userId, isAdmin: true }),
            firstResponse as unknown as Response,
        );

        await updateComicStatus(
            createRequest({ id: userId, isAdmin: true }, true, secondComicId),
            secondResponse as unknown as Response,
        );

        expect(firstComic.published).toBe(true);
        expect(secondComic.published).toBe(true);

        expect(firstComic.save).toHaveBeenCalledOnce();
        expect(secondComic.save).toHaveBeenCalledOnce();

        expect(firstResponse.json).toHaveBeenCalledWith({
            success: true,
            data: firstComic,
        });

        expect(secondResponse.json).toHaveBeenCalledWith({
            success: true,
            data: secondComic,
        });
    });
});

/** Creates a mock chain for comic database queries. */
function createComicQuery(result: unknown) {
    return {
        select: vi.fn().mockReturnThis(),
        populate: vi.fn().mockReturnThis(),
        sort: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue(result),
    };
}

describe("getPublishedComics", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("only queries published comics", async () => {
        const comics = [
            {
                title: "Test Comic",
                slug: "test-comic",
                imageUrl: "https://example.com/comic.webp",
            },
        ];

        const query = createComicQuery(comics);

        vi.mocked(Comic.find).mockReturnValue(query as never);
        vi.mocked(Comic.countDocuments).mockResolvedValue(1);

        const response = createResponse();

        await getPublishedComics(
            { query: {} } as Request,
            response as unknown as Response,
        );

        expect(Comic.find).toHaveBeenCalledWith({
            published: true,
        });

        expect(Comic.countDocuments).toHaveBeenCalledWith({
            published: true,
        });

        expect(query.sort).toHaveBeenCalledWith({
            publishedAt: -1,
            _id: -1,
        });

        expect(response.json).toHaveBeenCalledWith({
            success: true,
            data: comics,
            pagination: {
                page: 1,
                limit: 24,
                total: 1,
                totalPages: 1,
            },
        });
    });

    it("applies pagination and author filtering", async () => {
        const query = createComicQuery([]);

        vi.mocked(Comic.find).mockReturnValue(query as never);
        vi.mocked(Comic.countDocuments).mockResolvedValue(25);

        const response = createResponse();

        await getPublishedComics(
            {
                query: {
                    page: "2",
                    limit: "10",
                    authorId: userId,
                },
            } as unknown as Request,
            response as unknown as Response,
        );

        expect(Comic.find).toHaveBeenCalledWith({
            published: true,
            "authors.authorId": userId,
        });

        expect(query.skip).toHaveBeenCalledWith(10);
        expect(query.limit).toHaveBeenCalledWith(10);

        expect(response.json).toHaveBeenCalledWith({
            success: true,
            data: [],
            pagination: {
                page: 2,
                limit: 10,
                total: 25,
                totalPages: 3,
            },
        });
    });

    it("returns an empty result when no comics are published", async () => {
        vi.mocked(Comic.find).mockReturnValue(createComicQuery([]) as never);

        vi.mocked(Comic.countDocuments).mockResolvedValue(0);

        const response = createResponse();

        await getPublishedComics(
            { query: {} } as Request,
            response as unknown as Response,
        );

        expect(response.json).toHaveBeenCalledWith({
            success: true,
            data: [],
            pagination: {
                page: 1,
                limit: 24,
                total: 0,
                totalPages: 0,
            },
        });
    });

    it("propagates database errors to the error handler", async () => {
        const query = createComicQuery([]);

        query.lean.mockRejectedValue(new Error("Database error"));

        vi.mocked(Comic.find).mockReturnValue(query as never);
        vi.mocked(Comic.countDocuments).mockResolvedValue(0);

        await expect(
            getPublishedComics(
                { query: {} } as Request,
                createResponse() as unknown as Response,
            ),
        ).rejects.toThrow("Database error");
    });
});

describe("getComicBySlug", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("returns a published comic matching the slug", async () => {
        const comic = {
            title: "Test Comic",
            slug: "test-comic",
            imageUrl: "https://example.com/comic.webp",
        };

        vi.mocked(Comic.findOne).mockReturnValue(
            createComicQuery(comic) as never,
        );

        const response = createResponse();

        await getComicBySlug(
            {
                params: { slug: "test-comic" },
            } as Request<{ slug: string }>,
            response as unknown as Response,
        );

        expect(Comic.findOne).toHaveBeenCalledWith({
            slug: { $eq: "test-comic" },
            published: true,
        });

        expect(response.json).toHaveBeenCalledWith({
            success: true,
            data: comic,
        });
    });

    it("returns 404 when no published comic matches", async () => {
        vi.mocked(Comic.findOne).mockReturnValue(
            createComicQuery(null) as never,
        );

        const response = createResponse();

        await getComicBySlug(
            {
                params: { slug: "missing-comic" },
            } as Request<{ slug: string }>,
            response as unknown as Response,
        );

        expect(Comic.findOne).toHaveBeenCalledWith({
            slug: { $eq: "missing-comic" },
            published: true,
        });

        expect(response.status).toHaveBeenCalledWith(404);
        expect(response.json).toHaveBeenCalledWith({
            success: false,
            message: "Comic not found",
        });
    });
});

describe("createComic", () => {
    const secondAuthorId = "65f0a305095c8b6a0b100003";

    beforeEach(() => {
        vi.resetAllMocks();

        vi.mocked(User.countDocuments).mockResolvedValue(1);

        vi.mocked(Comic.create).mockResolvedValue({
            _id: comicId,
            populate: vi.fn().mockResolvedValue(undefined),
        } as never);
    });

    it("rejects an unauthenticated user", async () => {
        const response = createResponse();

        await createComic(
            {
                body: { title: "Test Comic" },
            } as unknown as AuthRequest,
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(401);
        expect(Comic.create).not.toHaveBeenCalled();
    });

    it("creates an unpublished comic owned by the current user", async () => {
        const response = createResponse();

        await createComic(
            {
                user: { id: userId, isAdmin: false },
                body: { title: "Test Comic" },
            } as unknown as AuthRequest,
            response as unknown as Response,
        );

        expect(Comic.create).toHaveBeenCalledWith(
            expect.objectContaining({
                title: "Test Comic",
                slug: expect.stringMatching(/^test-comic-/),
                ownerId: userId,
                published: false,
                publishedAt: null,
                allowComments: true,
                authors: [
                    {
                        authorId: new Types.ObjectId(userId),
                        order: 0,
                    },
                ],
            }),
        );

        expect(response.status).toHaveBeenCalledWith(201);
    });

    it("preserves author ID array ordering", async () => {
        vi.mocked(User.countDocuments).mockResolvedValue(2);

        await createComic(
            {
                user: { id: userId, isAdmin: true },
                body: {
                    title: "Test Comic",
                    authors: [secondAuthorId, userId],
                },
            } as unknown as AuthRequest,
            createResponse() as unknown as Response,
        );

        expect(Comic.create).toHaveBeenCalledWith(
            expect.objectContaining({
                authors: [
                    {
                        authorId: new Types.ObjectId(secondAuthorId),
                        order: 0,
                    },
                    {
                        authorId: new Types.ObjectId(userId),
                        order: 1,
                    },
                ],
            }),
        );
    });

    it("respects explicitly ordered author objects", async () => {
        vi.mocked(User.countDocuments).mockResolvedValue(2);

        await createComic(
            {
                user: { id: userId, isAdmin: true },
                body: {
                    title: "Test Comic",
                    authors: [
                        { authorId: userId, order: 1 },
                        { authorId: secondAuthorId, order: 0 },
                    ],
                },
            } as unknown as AuthRequest,
            createResponse() as unknown as Response,
        );

        expect(Comic.create).toHaveBeenCalledWith(
            expect.objectContaining({
                authors: [
                    {
                        authorId: new Types.ObjectId(secondAuthorId),
                        order: 0,
                    },
                    {
                        authorId: new Types.ObjectId(userId),
                        order: 1,
                    },
                ],
            }),
        );
    });

    it("removes duplicate authors", async () => {
        await createComic(
            {
                user: { id: userId, isAdmin: true },
                body: {
                    title: "Test Comic",
                    authors: [userId, userId],
                },
            } as unknown as AuthRequest,
            createResponse() as unknown as Response,
        );

        expect(Comic.create).toHaveBeenCalledWith(
            expect.objectContaining({
                authors: [
                    {
                        authorId: new Types.ObjectId(userId),
                        order: 0,
                    },
                ],
            }),
        );
    });

    it("rejects authors that do not exist", async () => {
        vi.mocked(User.countDocuments).mockResolvedValue(0);

        const response = createResponse();

        await createComic(
            {
                user: { id: userId, isAdmin: true },
                body: {
                    title: "Test Comic",
                    authors: [secondAuthorId],
                },
            } as unknown as AuthRequest,
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(400);
        expect(Comic.create).not.toHaveBeenCalled();
    });

    it("allows comics with identical titles and images", async () => {
        const request = {
            user: { id: userId, isAdmin: true },
            body: {
                title: "Duplicate Comic",
                imageUrl: "https://example.com/comic.webp",
            },
        } as unknown as AuthRequest;

        const firstResponse = createResponse();
        const secondResponse = createResponse();

        await createComic(request, firstResponse as unknown as Response);

        await createComic(request, secondResponse as unknown as Response);

        expect(Comic.create).toHaveBeenCalledTimes(2);
        expect(firstResponse.status).toHaveBeenCalledWith(201);
        expect(secondResponse.status).toHaveBeenCalledWith(201);

        const firstCall = vi.mocked(Comic.create).mock.calls[0];
        const secondCall = vi.mocked(Comic.create).mock.calls[1];

        expect(firstCall).not.toEqual(secondCall);
    });
});
