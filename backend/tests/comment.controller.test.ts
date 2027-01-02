import type { Request, Response } from "express";
import { Types } from "mongoose";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
    createComment,
    getAllComments,
    getCommentsByContent,
    setCommentReaction,
} from "../src/controllers/comment.controller";
import Comment from "../src/models/Comment";
import CommentReaction from "../src/models/CommentReaction";
import Content from "../src/models/Content";
import { commentsByContentQuerySchema } from "../src/schemas/comment.query.schema";
import { createCommentBodySchema } from "../src/schemas/comment.schema";

vi.mock("../src/models/Content", () => ({
    default: {
        find: vi.fn(),
        findOne: vi.fn(),
        exists: vi.fn(),
    },
}));

vi.mock("../src/models/Comment", () => ({
    default: {
        create: vi.fn(),
        findById: vi.fn(),
        findByIdAndUpdate: vi.fn(),
        findOne: vi.fn(),
        find: vi.fn(),
        countDocuments: vi.fn(),
    },
}));

vi.mock("../src/models/CommentReaction", () => ({
    default: {
        create: vi.fn(),
        find: vi.fn(),
        findOne: vi.fn(),
    },
}));

const articleId = new Types.ObjectId();
const comicId = new Types.ObjectId();
const commentId = new Types.ObjectId();

/** Creates a mock Express request. */
function createRequest(fields: Partial<Request> = {}) {
    return {
        body: {},
        params: {},
        query: {},
        header: vi.fn(),
        ...fields,
    } as unknown as Request;
}

/** Creates a mock Express response. */
function createResponse() {
    const response = {
        status: vi.fn(),
        json: vi.fn(),
    };

    response.status.mockReturnValue(response);
    return response;
}

/** Creates a mock chain for comment database queries. */
function createCommentQuery(result: unknown) {
    return {
        sort: vi.fn().mockReturnThis(),
        skip: vi.fn().mockReturnThis(),
        limit: vi.fn().mockReturnThis(),
        lean: vi.fn().mockResolvedValue(result),
        select: vi.fn().mockReturnThis(),
        populate: vi.fn().mockReturnThis(),
    };
}

beforeEach(() => {
    vi.resetAllMocks();
});

describe("createComment", () => {
    beforeEach(() => {
        vi.mocked(Content.findOne).mockResolvedValue({
            published: true,
            allowComments: true,
        } as never);

        vi.mocked(Comment.create).mockResolvedValue({
            toObject: () => ({ _id: commentId }),
        } as never);
    });

    it.each([
        ["article", articleId],
        ["comic", comicId],
    ])("creates a pending comment for a %s", async (_, id) => {
        const response = createResponse();

        await createComment(
            createRequest({
                body: {
                    contentId: String(id),
                    content: "Great work!",
                    username: "Reader",
                },
            }),
            response as unknown as Response,
        );

        expect(Content.findOne).toHaveBeenCalledWith({
            _id: id,
            published: true,
        });

        expect(Comment.create).toHaveBeenCalledWith(
            expect.objectContaining({
                contentId: id,
                content: "Great work!",
                username: "Reader",
                approved: false,
            }),
        );

        expect(response.status).toHaveBeenCalledWith(201);
    });

    it("supports the legacy articleId field", async () => {
        const response = createResponse();

        await createComment(
            createRequest({
                body: {
                    articleId: String(articleId),
                    content: "Great article!",
                },
            }),
            response as unknown as Response,
        );

        expect(Content.findOne).toHaveBeenCalledWith({
            _id: articleId,
            published: true,
            type: "article",
        });

        expect(Comment.create).toHaveBeenCalledWith(
            expect.objectContaining({
                contentId: articleId,
            }),
        );

        expect(response.status).toHaveBeenCalledWith(201);
    });

    it("rejects unpublished or missing content", async () => {
        vi.mocked(Content.findOne).mockResolvedValue(null);

        const response = createResponse();

        await createComment(
            createRequest({
                body: {
                    contentId: String(comicId),
                    content: "Test comment",
                },
            }),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(404);
        expect(Comment.create).not.toHaveBeenCalled();
    });

    it("rejects comments when commenting is disabled", async () => {
        vi.mocked(Content.findOne).mockResolvedValue({
            published: true,
            allowComments: false,
        } as never);

        const response = createResponse();

        await createComment(
            createRequest({
                body: {
                    contentId: String(comicId),
                    content: "Test comment",
                },
            }),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(403);
        expect(Comment.create).not.toHaveBeenCalled();
    });

    it("rejects replies belonging to different content", async () => {
        vi.mocked(Comment.findById).mockResolvedValue({
            contentId: articleId,
            approved: true,
        } as never);

        const response = createResponse();

        await createComment(
            createRequest({
                body: {
                    contentId: String(comicId),
                    parentCommentId: String(commentId),
                    content: "Test reply",
                },
            }),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(400);
        expect(Comment.create).not.toHaveBeenCalled();
    });

    it("rejects replies to unapproved comments", async () => {
        vi.mocked(Comment.findById).mockResolvedValue({
            contentId: comicId,
            approved: false,
        } as never);

        const response = createResponse();

        await createComment(
            createRequest({
                body: {
                    contentId: String(comicId),
                    parentCommentId: String(commentId),
                    content: "Test reply",
                },
            }),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(400);
        expect(Comment.create).not.toHaveBeenCalled();
    });

    it("allows replies to approved comments on the same content", async () => {
        vi.mocked(Comment.findById).mockResolvedValue({
            contentId: comicId,
            approved: true,
        } as never);

        const response = createResponse();

        await createComment(
            createRequest({
                body: {
                    contentId: String(comicId),
                    parentCommentId: String(commentId),
                    content: "Test reply",
                },
            }),
            response as unknown as Response,
        );

        expect(Comment.create).toHaveBeenCalledWith(
            expect.objectContaining({
                contentId: comicId,
                parentCommentId: commentId,
                approved: false,
            }),
        );

        expect(response.status).toHaveBeenCalledWith(201);
    });
});

describe("getCommentsByContent", () => {
    beforeEach(() => {
        vi.mocked(Content.exists).mockResolvedValue({
            _id: comicId,
        } as never);

        vi.mocked(Comment.countDocuments).mockResolvedValue(0);
    });

    it("only retrieves approved comments", async () => {
        vi.mocked(Comment.find).mockReturnValue(
            createCommentQuery([]) as never,
        );

        const response = createResponse();

        await getCommentsByContent(
            createRequest({
                params: { contentId: String(comicId) },
            }),
            response as unknown as Response,
        );

        expect(Comment.find).toHaveBeenCalledWith({
            contentId: comicId,
            approved: true,
        });

        expect(response.status).toHaveBeenCalledWith(200);
    });

    it("applies pagination", async () => {
        const query = createCommentQuery([]);

        vi.mocked(Comment.find).mockReturnValue(query as never);

        await getCommentsByContent(
            createRequest({
                params: { contentId: String(comicId) },
                query: { page: 2, limit: 10 } as never,
            }),
            createResponse() as unknown as Response,
        );

        expect(query.skip).toHaveBeenCalledWith(10);
        expect(query.limit).toHaveBeenCalledWith(10);
    });

    it("excludes replies when requested", async () => {
        vi.mocked(Comment.find).mockReturnValue(
            createCommentQuery([]) as never,
        );

        await getCommentsByContent(
            createRequest({
                params: { contentId: String(comicId) },
                query: { includeReplies: false } as never,
            }),
            createResponse() as unknown as Response,
        );

        expect(Comment.find).toHaveBeenCalledWith({
            contentId: comicId,
            approved: true,
            $or: [
                { parentCommentId: { $exists: false } },
                { parentCommentId: null },
            ],
        });
    });

    it("rejects requests for unpublished or missing content", async () => {
        vi.mocked(Content.exists).mockResolvedValue(null);

        const response = createResponse();

        await getCommentsByContent(
            createRequest({
                params: { contentId: String(comicId) },
            }),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(404);
        expect(Comment.find).not.toHaveBeenCalled();
    });

    it("preserves the legacy article endpoint", async () => {
        vi.mocked(Comment.find).mockReturnValue(
            createCommentQuery([]) as never,
        );

        await getCommentsByContent(
            createRequest({
                params: { articleId: String(articleId) },
            }),
            createResponse() as unknown as Response,
        );

        expect(Content.exists).toHaveBeenCalledWith({
            _id: articleId,
            published: true,
            type: "article",
        });
    });
});

describe("setCommentReaction", () => {
    it("rejects reactions to comments that are not publicly visible", async () => {
        vi.mocked(Comment.findOne).mockResolvedValue(null);

        const response = createResponse();

        await setCommentReaction(
            createRequest({
                params: { id: String(commentId) },
                body: { reaction: "up" },
                header: vi.fn().mockReturnValue("test-device"),
            }),
            response as unknown as Response,
        );

        expect(Comment.findOne).toHaveBeenCalledWith({
            _id: commentId,
            approved: true,
        });

        expect(response.status).toHaveBeenCalledWith(404);
    });
});

describe("getAllComments", () => {
    it("searches comments by shared content title", async () => {
        vi.mocked(Content.find).mockReturnValue(
            createCommentQuery([{ _id: comicId }]) as never,
        );

        const query = createCommentQuery([]);

        vi.mocked(Comment.find).mockReturnValue(query as never);
        vi.mocked(Comment.countDocuments).mockResolvedValue(0);

        await getAllComments(
            createRequest({
                query: { search: "Test Comic" },
            }),
            createResponse() as unknown as Response,
        );

        expect(Content.find).toHaveBeenCalledWith({
            title: /Test Comic/i,
        });

        expect(Comment.find).toHaveBeenCalledWith({
            $or: [
                { content: /Test Comic/i },
                { username: /Test Comic/i },
                { contentId: { $in: [comicId] } },
            ],
        });

        expect(query.populate).toHaveBeenCalledWith(
            "contentId",
            "title slug type",
        );
    });

    it("filters pending comments by content ID", async () => {
        vi.mocked(Comment.find).mockReturnValue(
            createCommentQuery([]) as never,
        );

        vi.mocked(Comment.countDocuments).mockResolvedValue(0);

        await getAllComments(
            createRequest({
                query: {
                    contentId: String(comicId),
                    approved: false,
                } as never,
            }),
            createResponse() as unknown as Response,
        );

        expect(Comment.find).toHaveBeenCalledWith({
            contentId: comicId,
            approved: false,
        });
    });
});

describe("shared comment reactions", () => {
    it("allows reactions to approved comments on published content", async () => {
        vi.mocked(Comment.findOne).mockResolvedValue({
            _id: commentId,
            contentId: comicId,
            approved: true,
        } as never);

        vi.mocked(Content.exists).mockResolvedValue({
            _id: comicId,
        } as never);

        vi.mocked(CommentReaction.findOne).mockResolvedValue(null);

        vi.mocked(Comment.findByIdAndUpdate).mockResolvedValue({
            toObject: () => ({
                _id: commentId,
                thumbsUp: 1,
                thumbsDown: 0,
            }),
        } as never);

        const response = createResponse();

        await setCommentReaction(
            createRequest({
                params: { id: String(commentId) },
                body: { reaction: "up" },
                header: vi.fn().mockReturnValue("test-device"),
            }),
            response as unknown as Response,
        );

        expect(CommentReaction.create).toHaveBeenCalledWith({
            commentId,
            deviceId: "test-device",
            reaction: "up",
        });

        expect(response.status).toHaveBeenCalledWith(200);
    });

    it("rejects reactions to comments on unpublished content", async () => {
        vi.mocked(Comment.findOne).mockResolvedValue({
            _id: commentId,
            contentId: comicId,
            approved: true,
        } as never);

        vi.mocked(Content.exists).mockResolvedValue(null);

        const response = createResponse();

        await setCommentReaction(
            createRequest({
                params: { id: String(commentId) },
                body: { reaction: "up" },
                header: vi.fn().mockReturnValue("test-device"),
            }),
            response as unknown as Response,
        );

        expect(response.status).toHaveBeenCalledWith(404);
        expect(CommentReaction.create).not.toHaveBeenCalled();
    });
});

describe("comment validation", () => {
    it("accepts the shared content ID", () => {
        expect(
            createCommentBodySchema.safeParse({
                contentId: String(comicId),
                content: "Great comic!",
            }).success,
        ).toBe(true);
    });

    it("rejects ambiguous content references", () => {
        expect(
            createCommentBodySchema.safeParse({
                contentId: String(comicId),
                articleId: String(articleId),
                content: "Test comment",
            }).success,
        ).toBe(false);
    });

    it("rejects comments exceeding 1000 characters", () => {
        expect(
            createCommentBodySchema.safeParse({
                contentId: String(comicId),
                content: "a".repeat(1001),
            }).success,
        ).toBe(false);
    });

    it("prevents public requests for pending comments", () => {
        expect(
            commentsByContentQuerySchema.safeParse({
                status: "pending",
            }).success,
        ).toBe(false);
    });
});
