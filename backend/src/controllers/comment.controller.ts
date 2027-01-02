import type { Request, Response } from "express";
import mongoose from "mongoose";
import Comment from "../models/Comment";
import CommentReaction from "../models/CommentReaction";
import Content from "../models/Content";
import { safeErrorResponse, stripHtml } from "../utils/security";

const toObjectId = (
    id: string | string[] | undefined,
): mongoose.Types.ObjectId | null => {
    if (!id || Array.isArray(id) || !mongoose.Types.ObjectId.isValid(id))
        return null;
    return new mongoose.Types.ObjectId(id);
};

const getDeviceId = (req: Request): string | null => {
    const header = req.header("x-device-id");
    if (typeof header === "string" && header.trim()) return header.trim();
    if (typeof req.body?.deviceId === "string" && req.body.deviceId.trim()) {
        return req.body.deviceId.trim();
    }
    return null;
};

/**
 * Finds an approved comment associated with published content.
 * Used to validate public reaction requests.
 */
const findPublicComment = async (id: string | string[] | undefined) => {
    const commentId = toObjectId(id);

    if (!commentId) return null;

    const comment = await Comment.findOne({
        _id: commentId,
        approved: true,
    });

    if (!comment) return null;

    const targetContent = await Content.exists({
        _id: comment.contentId,
        published: true,
    });

    return targetContent ? comment : null;
};

/**
 * Creates a comment or reply for published content that allows comments.
 * New comments require approval before appearing publicly.
 *
 * @param req - Request containing the comment and content details.
 * @param res - Response containing the submitted comment or an error.
 */
export const createComment = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const contentRaw =
            typeof req.body?.content === "string" ? req.body.content : "";
        // Sanitize comment content to prevent XSS
        const content = stripHtml(contentRaw.trim());

        const legacyArticleId = req.body?.articleId;
        const contentId = toObjectId(req.body?.contentId ?? legacyArticleId);

        const parentCommentIdRaw =
            typeof req.body?.parentCommentId === "string"
                ? req.body.parentCommentId
                : typeof req.body?.parentComment === "string"
                  ? req.body.parentComment
                  : undefined;
        const parentCommentId = toObjectId(parentCommentIdRaw) ?? undefined;

        const usernameRaw =
            typeof req.body?.username === "string" ? req.body.username : "";
        // Sanitize username to prevent XSS
        const username = stripHtml(usernameRaw.trim()) || "Anonymous";

        if (!content) {
            res.status(400).json({
                success: false,
                message: "Comment content is required",
            });
            return;
        }

        if (!contentId) {
            res.status(400).json({
                success: false,
                message: "Invalid content ID",
            });
            return;
        }

        const targetContent = await Content.findOne({
            _id: contentId,
            published: true,
            ...(legacyArticleId ? { type: "article" } : {}),
        });

        if (!targetContent) {
            res.status(404).json({
                success: false,
                message: "Published content not found",
            });
            return;
        }

        if (targetContent.allowComments === false) {
            res.status(403).json({
                success: false,
                message: "Comments are disabled for this content",
            });
            return;
        }

        if (parentCommentId) {
            const parent = await Comment.findById(parentCommentId);
            if (!parent) {
                res.status(404).json({
                    success: false,
                    message: "Parent comment not found",
                });
                return;
            }
            if (String(parent.contentId) !== String(contentId)) {
                res.status(400).json({
                    success: false,
                    message: "Parent comment does not match content",
                });
                return;
            }
            if (!parent.approved) {
                res.status(400).json({
                    success: false,
                    message: "Parent comment is not approved",
                });
                return;
            }
        }

        const comment = await Comment.create({
            contentId,
            ...(parentCommentId ? { parentCommentId } : {}),
            content,
            username,
            thumbsUp: 0,
            thumbsDown: 0,
            approved: false,
        });

        res.status(201).json({
            success: true,
            message:
                "Comment submitted successfully. It will appear after approval.",
            data: {
                ...comment.toObject(),
                ...(legacyArticleId ? { articleId: contentId } : {}),
            },
        });
    } catch (error: any) {
        res.status(500).json(safeErrorResponse("Server error", error));
    }
};

/**
 * Retrieves approved comments and their replies for published content.
 * Supports pagination and device-specific reaction information.
 */
export const getCommentsByContent = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const legacyArticleId = req.params.articleId ?? req.query.articleId;

        const rawContentId = req.params.contentId ?? legacyArticleId;

        const contentId = toObjectId(
            typeof rawContentId === "string" ? rawContentId : undefined,
        );

        const {
            includeReplies = true,
            page = 1,
            limit = 50,
        } = req.query as unknown as {
            includeReplies?: boolean;
            page?: number;
            limit?: number;
        };

        const deviceId = getDeviceId(req);

        if (!contentId) {
            res.status(400).json({
                success: false,
                message: "Invalid content ID",
            });
            return;
        }

        const targetContent = await Content.exists({
            _id: contentId,
            published: true,
            ...(legacyArticleId ? { type: "article" } : {}),
        });

        if (!targetContent) {
            res.status(404).json({
                success: false,
                message: "Published content not found",
            });
            return;
        }

        const query: any = {
            contentId,
            approved: true,
        };

        if (!includeReplies) {
            query.$or = [
                { parentCommentId: { $exists: false } },
                { parentCommentId: null },
            ];
        }

        const pageNum = page;
        const limitNum = limit;
        const skip = (pageNum - 1) * limitNum;

        const [comments, total] = await Promise.all([
            Comment.find(query)
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Comment.countDocuments(query),
        ]);

        const reactionMap = new Map<string, "up" | "down">();
        if (deviceId && comments.length > 0) {
            const ids = comments.map((c) => c._id);
            const reactions = await CommentReaction.find({
                commentId: { $in: ids },
                deviceId,
            }).lean();
            for (const reaction of reactions) {
                reactionMap.set(String(reaction.commentId), reaction.reaction);
            }
        }

        // Structure comments as a tree (parent with children)
        const byId = new Map<string, any>();
        const roots: any[] = [];

        for (const c of comments) {
            const myReaction = reactionMap.get(String(c._id)) ?? null;
            byId.set(String(c._id), {
                ...c,
                ...(legacyArticleId ? { articleId: c.contentId } : {}),
                myReaction,
                replies: [],
            });
        }

        for (const c of comments) {
            const node = byId.get(String(c._id));
            const parentId = c.parentCommentId
                ? String(c.parentCommentId)
                : null;

            if (parentId && byId.has(parentId)) {
                byId.get(parentId).replies.push(node);
            } else {
                roots.push(node);
            }
        }

        res.status(200).json({
            success: true,
            data: roots,
            count: roots.length,
            pagination: {
                total,
                page: pageNum,
                pages: Math.ceil(total / limitNum),
                limit: limitNum,
            },
        });
    } catch (error: any) {
        res.status(500).json(
            safeErrorResponse("Error fetching comments", error),
        );
    }
};

export const getCommentById = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const objectId = toObjectId(req.params.id);
        if (!objectId) {
            res.status(400).json({
                success: false,
                message: "Invalid comment ID",
            });
            return;
        }
        const deviceId = getDeviceId(req);

        const comment = await Comment.findById(objectId).lean();
        if (!comment) {
            res.status(404).json({
                success: false,
                message: "Comment not found",
            });
            return;
        }

        let myReaction: "up" | "down" | null = null;
        if (deviceId) {
            const reaction = await CommentReaction.findOne({
                commentId: comment._id,
                deviceId,
            }).lean();
            if (reaction?.reaction === "up" || reaction?.reaction === "down") {
                myReaction = reaction.reaction;
            }
        }

        res.status(200).json({
            success: true,
            data: { ...comment, myReaction },
        });
    } catch (error: any) {
        res.status(500).json(
            safeErrorResponse("Error fetching comment", error),
        );
    }
};

/**
 * Retrieves paginated comments for moderation, with optional
 * filtering by approval status and associated content.
 * Supports searching by comment text, username, and content title.
 *
 * @param req - Request containing pagination and search options.
 * @param res - Response containing comments and pagination metadata.
 */
export const getAllComments = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const {
            page = "1",
            limit = "50",
            approved,
            contentId,
            articleId,
            search,
        } = req.query;

        const filter: any = {};

        const rawContentId = contentId ?? articleId;

        if (typeof rawContentId === "string") {
            const contentObjectId = toObjectId(rawContentId);

            if (!contentObjectId) {
                res.status(400).json({
                    success: false,
                    message: "Invalid content ID",
                });
                return;
            }

            filter.contentId = contentObjectId;

            if (
                articleId &&
                !(await Content.exists({
                    _id: contentObjectId,
                    type: "article",
                }))
            ) {
                filter.contentId = { $in: [] };
            }
        }

        if (typeof approved === "boolean") {
            filter.approved = approved;
        } else if (approved === "true" || approved === "false") {
            filter.approved = approved === "true";
        }

        if (typeof search === "string" && search.trim()) {
            const escapedSearch = search
                .trim()
                .replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

            const searchRegex = new RegExp(escapedSearch, "i");

            const matchingContent = await Content.find({
                title: searchRegex,
            })
                .select("_id")
                .lean();

            filter.$or = [
                { content: searchRegex },
                { username: searchRegex },
                {
                    contentId: {
                        $in: matchingContent.map((item) => item._id),
                    },
                },
            ];
        }

        const pageNum = Math.max(parseInt(page as string, 10) || 1, 1);
        const limitNum = Math.max(parseInt(limit as string, 10) || 50, 1);
        const skip = (pageNum - 1) * limitNum;

        const [comments, total] = await Promise.all([
            Comment.find(filter)
                .populate<{
                    contentId: {
                        _id: mongoose.Types.ObjectId;
                        title: string;
                        slug: string;
                        type: "article" | "comic";
                    } | null;
                }>("contentId", "title slug type")
                .sort({ createdAt: -1 })
                .skip(skip)
                .limit(limitNum)
                .lean(),
            Comment.countDocuments(filter),
        ]);

        res.status(200).json({
            success: true,
            data: comments.map((comment) => ({
                ...comment,
                ...(comment.contentId?.type === "article"
                    ? { articleId: comment.contentId }
                    : {}),
            })),
            pagination: {
                total,
                page: pageNum,
                pages: Math.ceil(total / limitNum),
                limit: limitNum,
            },
        });
    } catch (error: any) {
        res.status(500).json(
            safeErrorResponse("Error fetching comments", error),
        );
    }
};

export const updateComment = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const objectId = toObjectId(req.params.id);
        if (!objectId) {
            res.status(400).json({
                success: false,
                message: "Invalid comment ID",
            });
            return;
        }

        const update: any = {};
        if (typeof req.body?.content === "string") {
            update.content = req.body.content.trim();
            if (!update.content) {
                res.status(400).json({
                    success: false,
                    message: "Content cannot be empty",
                });
                return;
            }
        }

        if (typeof req.body?.username === "string") {
            update.username = req.body.username.trim() || "Anonymous";
        }

        const comment = await Comment.findByIdAndUpdate(objectId, update, {
            new: true,
            runValidators: true,
        });
        if (!comment) {
            res.status(404).json({
                success: false,
                message: "Comment not found",
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: "Comment updated successfully",
            data: comment,
        });
    } catch (error: any) {
        res.status(500).json(
            safeErrorResponse("Error updating comment", error),
        );
    }
};

/**
 * Deletes a comment, all nested replies, and their associated reactions.
 *
 * @param req - Request containing the comment ID.
 * @param res - Response indicating whether deletion succeeded.
 */
export const deleteComment = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const objectId = toObjectId(req.params.id);
        if (!objectId) {
            res.status(400).json({
                success: false,
                message: "Invalid comment ID",
            });
            return;
        }

        const comment = await Comment.findById(objectId);
        if (!comment) {
            res.status(404).json({
                success: false,
                message: "Comment not found",
            });
            return;
        }

        // Collect the selected comment and all of its nested replies.
        const commentIds = new Set<string>([objectId.toString()]);
        let parentIds = [objectId.toString()];

        while (parentIds.length > 0) {
            const replies = await Comment.find({
                parentCommentId: { $in: parentIds },
            })
                .select("_id")
                .lean();

            parentIds = [];

            for (const reply of replies) {
                const replyId = String(reply._id);

                if (!commentIds.has(replyId)) {
                    commentIds.add(replyId);
                    parentIds.push(replyId);
                }
            }
        }

        const idsToDelete = [...commentIds];

        await Comment.deleteMany({
            _id: { $in: idsToDelete },
        });

        await CommentReaction.deleteMany({
            commentId: { $in: idsToDelete },
        });

        res.status(200).json({
            success: true,
            message: "Comment deleted successfully",
        });
    } catch (error: any) {
        res.status(500).json(
            safeErrorResponse("Error deleting comment", error),
        );
    }
};

export const updateCommentStatus = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const objectId = toObjectId(req.params.id);
        if (!objectId) {
            res.status(400).json({
                success: false,
                message: "Invalid comment ID",
            });
            return;
        }

        let approved: boolean | undefined;
        if (typeof req.body?.approved === "boolean")
            approved = req.body.approved;
        if (typeof req.body?.status === "string")
            approved = req.body.status === "approved";

        if (approved === undefined) {
            res.status(400).json({
                success: false,
                message: "Missing approved/status",
            });
            return;
        }

        const comment = await Comment.findByIdAndUpdate(
            objectId,
            { approved },
            { new: true, runValidators: true },
        );
        if (!comment) {
            res.status(404).json({
                success: false,
                message: "Comment not found",
            });
            return;
        }

        res.status(200).json({
            success: true,
            message: "Comment status updated successfully",
            data: comment,
        });
    } catch (error: any) {
        res.status(500).json(
            safeErrorResponse("Error updating comment status", error),
        );
    }
};

/**
 * Increments a reaction count for a publicly visible comment.
 * Preserves compatibility with legacy reaction endpoints.
 */
const incrementCommentReaction = async (
    req: Request,
    res: Response,
    field: "thumbsUp" | "thumbsDown",
): Promise<void> => {
    try {
        const targetComment = await findPublicComment(req.params.id);

        if (!targetComment) {
            res.status(404).json({
                success: false,
                message: "Comment not found",
            });
            return;
        }

        const comment = await Comment.findOneAndUpdate(
            {
                _id: targetComment._id,
                approved: true,
            },
            { $inc: { [field]: 1 } },
            { returnDocument: "after" },
        );

        if (!comment) {
            res.status(404).json({
                success: false,
                message: "Comment not found",
            });
            return;
        }

        res.status(200).json({
            success: true,
            data: comment,
        });
    } catch (error) {
        res.status(500).json(
            safeErrorResponse("Error updating comment reaction", error),
        );
    }
};

export const likeComment = async (
    req: Request,
    res: Response,
): Promise<void> => {
    await incrementCommentReaction(req, res, "thumbsUp");
};

export const dislikeComment = async (
    req: Request,
    res: Response,
): Promise<void> => {
    await incrementCommentReaction(req, res, "thumbsDown");
};

/**
 * Adds, changes, or removes a device's reaction to an existing
 * comment and updates the corresponding reaction counts.
 *
 * @param req - Request containing the comment ID, device ID, and reaction.
 * @param res - Response containing the updated comment and reaction.
 */
export const setCommentReaction = async (
    req: Request,
    res: Response,
): Promise<void> => {
    try {
        const objectId = toObjectId(req.params.id);
        if (!objectId) {
            res.status(400).json({
                success: false,
                message: "Invalid comment ID",
            });
            return;
        }

        const deviceId = getDeviceId(req);
        if (!deviceId) {
            res.status(400).json({
                success: false,
                message: "Missing device ID",
            });
            return;
        }

        const reaction = req.body?.reaction;
        if (reaction !== "up" && reaction !== "down" && reaction !== null) {
            res.status(400).json({
                success: false,
                message: "Invalid reaction",
            });
            return;
        }

        const targetComment = await findPublicComment(req.params.id);

        if (!targetComment) {
            res.status(404).json({
                success: false,
                message: "Comment not found",
            });
            return;
        }

        const existing = await CommentReaction.findOne({
            commentId: objectId,
            deviceId,
        });

        let incUp = 0;
        let incDown = 0;
        let nextReaction: "up" | "down" | null = reaction;

        if (!existing) {
            if (reaction === null) {
                res.status(200).json({
                    success: true,
                    data: { ...targetComment.toObject(), myReaction: null },
                });
                return;
            }

            await CommentReaction.create({
                commentId: objectId,
                deviceId,
                reaction,
            });
            if (reaction === "up") incUp = 1;
            if (reaction === "down") incDown = 1;
        } else {
            const prev = existing.reaction;
            if (reaction === null) {
                await CommentReaction.deleteOne({ _id: existing._id });
                nextReaction = null;
                if (prev === "up") incUp = -1;
                if (prev === "down") incDown = -1;
            } else if (prev !== reaction) {
                existing.reaction = reaction;
                await existing.save();
                if (prev === "up") incUp -= 1;
                if (prev === "down") incDown -= 1;
                if (reaction === "up") incUp += 1;
                if (reaction === "down") incDown += 1;
            } else {
                nextReaction = prev;
            }
        }

        const comment = await Comment.findByIdAndUpdate(
            objectId,
            { $inc: { thumbsUp: incUp, thumbsDown: incDown } },
            { new: true },
        );

        if (!comment) {
            res.status(404).json({
                success: false,
                message: "Comment not found",
            });
            return;
        }

        res.status(200).json({
            success: true,
            data: { ...comment.toObject(), myReaction: nextReaction },
        });
    } catch (error: any) {
        res.status(500).json(
            safeErrorResponse("Error updating comment reaction", error),
        );
    }
};

export const getCommentStats = async (
    _req: Request,
    res: Response,
): Promise<void> => {
    try {
        const [total, approved] = await Promise.all([
            Comment.countDocuments({}),
            Comment.countDocuments({ approved: true }),
        ]);

        res.status(200).json({
            success: true,
            data: {
                totalComments: total,
                approvedComments: approved,
                pendingComments: total - approved,
            },
        });
    } catch (error: any) {
        res.status(500).json(
            safeErrorResponse("Error fetching comment stats", error),
        );
    }
};
