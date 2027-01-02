import type { Response } from "express";
import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    deleteMediaImage,
    getMediaImageUsage,
} from "../src/controllers/media.controller";
import type { AuthRequest } from "../src/middleware/auth.middleware";
import Content from "../src/models/Content";
import MediaAsset from "../src/models/MediaAsset";
import { deleteFromR2 } from "../src/utils/r2";

vi.mock("../src/models/Content", () => ({
    default: {
        aggregate: vi.fn(),
    },
}));

vi.mock("../src/models/MediaAsset", () => ({
    default: {
        findById: vi.fn(),
        deleteOne: vi.fn(),
    },
}));

vi.mock("../src/utils/r2", () => ({
    deleteFromR2: vi.fn(),
    listR2Objects: vi.fn(),
    uploadToR2: vi.fn(),
}));

vi.mock("../src/services/cloudflare-cache.service", () => ({
    CloudflareCacheService: {
        purgeUrls: vi.fn(),
    },
}));

const mediaId = "65f0a305095c8b6a0b100001";

const media = {
    _id: new Types.ObjectId(mediaId),
    key: "test.webp",
    url: "https://example.com/test.webp",
    variants: [
        {
            key: "test-small.webp",
            url: "https://example.com/test-small.webp",
        },
    ],
};

const article = {
    _id: new Types.ObjectId(),
    type: "article",
    title: "Test Article",
    slug: "test-article",
    published: true,
    updatedAt: new Date(),
};

/** Creates a mock media request. */
function createRequest(query: Record<string, string> = {}) {
    return {
        params: { id: mediaId },
        query,
    } as unknown as AuthRequest;
}

/** Creates a mock Express response. */
function createResponse() {
    const response = {
        json: vi.fn(),
        status: vi.fn(),
    };

    response.status.mockReturnValue(response);

    return response;
}

describe("Shared media usage", () => {
    beforeEach(() => {
        vi.resetAllMocks();

        vi.mocked(MediaAsset.findById).mockReturnValue({
            lean: vi.fn().mockResolvedValue(media),
        } as never);
    });

    it("returns combined article and comic usage counts", async () => {
        vi.mocked(Content.aggregate).mockResolvedValue([
            {
                items: [article],
                counts: [
                    { _id: "article", count: 1 },
                    { _id: "comic", count: 1 },
                ],
            },
        ]);

        const response = createResponse();

        await getMediaImageUsage(
            createRequest({ page: "1", limit: "1" }),
            response as unknown as Response,
        );

        expect(response.json).toHaveBeenCalledWith({
            success: true,
            data: [
                {
                    ...article,
                    _id: String(article._id),
                },
            ],
            pagination: {
                total: 2,
                comicCount: 1,
                page: 1,
                pages: 2,
                limit: 1,
            },
        });
    });

    it("returns zero usage for unreferenced images", async () => {
        vi.mocked(Content.aggregate).mockResolvedValue([
            {
                items: [],
                counts: [],
            },
        ]);

        const response = createResponse();

        await getMediaImageUsage(
            createRequest(),
            response as unknown as Response,
        );

        expect(response.json).toHaveBeenCalledWith({
            success: true,
            data: [],
            pagination: {
                total: 0,
                comicCount: 0,
                page: 1,
                pages: 0,
                limit: 10,
            },
        });
    });

    it("searches both article and comic image fields", async () => {
        vi.mocked(Content.aggregate).mockResolvedValue([
            {
                items: [],
                counts: [],
            },
        ]);

        await getMediaImageUsage(
            createRequest(),
            createResponse() as unknown as Response,
        );

        expect(Content.aggregate).toHaveBeenCalledWith(
            expect.arrayContaining([
                {
                    $match: {
                        $or: [
                            {
                                type: "article",
                                featuredMediaUrl: {
                                    $in: [
                                        expect.any(RegExp),
                                        expect.any(RegExp),
                                    ],
                                },
                            },
                            {
                                type: "comic",
                                imageUrl: {
                                    $in: [
                                        expect.any(RegExp),
                                        expect.any(RegExp),
                                    ],
                                },
                            },
                        ],
                    },
                },
            ]),
        );
    });

    it("blocks deletion when a comic references the image", async () => {
        vi.mocked(Content.aggregate).mockResolvedValue([
            {
                items: [],
                counts: [{ _id: "comic", count: 1 }],
            },
        ]);

        const response = createResponse();

        await deleteMediaImage(
            createRequest({ confirmInUse: "true" }),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(409);
        expect(deleteFromR2).not.toHaveBeenCalled();
        expect(MediaAsset.deleteOne).not.toHaveBeenCalled();
    });

    it("requires confirmation for images used by articles", async () => {
        vi.mocked(Content.aggregate).mockResolvedValue([
            {
                items: [article],
                counts: [{ _id: "article", count: 1 }],
            },
        ]);

        const response = createResponse();

        await deleteMediaImage(
            createRequest(),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(409);
        expect(deleteFromR2).not.toHaveBeenCalled();
        expect(MediaAsset.deleteOne).not.toHaveBeenCalled();
    });

    it("allows confirmed deletion of article-only images", async () => {
        vi.mocked(Content.aggregate).mockResolvedValue([
            {
                items: [article],
                counts: [{ _id: "article", count: 1 }],
            },
        ]);

        const response = createResponse();

        await deleteMediaImage(
            createRequest({ confirmInUse: "true" }),
            response as unknown as Response,
        );

        expect(deleteFromR2).toHaveBeenCalledWith(media.key);
        expect(deleteFromR2).toHaveBeenCalledWith("test-small.webp");

        expect(MediaAsset.deleteOne).toHaveBeenCalledWith({
            _id: media._id,
        });

        expect(response.json).toHaveBeenCalledWith({
            success: true,
            data: {
                _id: mediaId,
                key: media.key,
                url: media.url,
                usageCount: 1,
            },
        });
    });

    it("allows deletion of unreferenced images", async () => {
        vi.mocked(Content.aggregate).mockResolvedValue([
            {
                items: [],
                counts: [],
            },
        ]);

        const response = createResponse();

        await deleteMediaImage(
            createRequest(),
            response as unknown as Response,
        );

        expect(deleteFromR2).toHaveBeenCalledWith(media.key);
        expect(deleteFromR2).toHaveBeenCalledTimes(2);
        expect(MediaAsset.deleteOne).toHaveBeenCalledOnce();

        expect(response.json).toHaveBeenCalledWith({
            success: true,
            data: {
                _id: mediaId,
                key: media.key,
                url: media.url,
                usageCount: 0,
            },
        });
    });
});
