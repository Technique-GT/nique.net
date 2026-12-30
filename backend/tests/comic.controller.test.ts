import type { Response } from "express";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { updateComicStatus } from "../src/controllers/admin.comics.controller";
import type { AuthRequest } from "../src/middleware/auth.middleware";
import Comic from "../src/models/Comic";

vi.mock("../src/models/Comic", () => ({
    default: {
        findOne: vi.fn(),
    },
}));

const userId = "65f0a305095c8b6a0b100001";
const comicId = "65f0a305095c8b6a0b100002";

function createRequest(
    user: AuthRequest["user"],
    published = true,
): Parameters<typeof updateComicStatus>[0] {
    return {
        user,
        params: { id: comicId },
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
});
