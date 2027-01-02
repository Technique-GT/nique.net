import express from "express";

import {
    createComment,
    deleteComment,
    dislikeComment,
    getAllComments,
    getCommentById,
    getCommentStats,
    getCommentsByContent,
    likeComment,
    setCommentReaction,
    updateComment,
    updateCommentStatus,
} from "../controllers/comment.controller";
import { adminMiddleware } from "../middleware/admin.middleware";
import { authMiddleware } from "../middleware/auth.middleware";
import {
    validateBody,
    validateParams,
    validateQuery,
} from "../middleware/validate.middleware";
import { listCommentsQuerySchema } from "../schemas/comment.admin.query.schema";
import {
    commentsByArticleQuerySchema,
    commentsByContentQuerySchema,
} from "../schemas/comment.query.schema";
import {
    createCommentBodySchema,
    updateCommentBodySchema,
    updateCommentStatusBodySchema,
} from "../schemas/comment.schema";
import {
    articleIdParamSchema,
    contentIdParamSchema,
    idParamSchema,
} from "../schemas/params.schema";

const router = express.Router();

// ==========================================
// PUBLIC ROUTES (no authentication required)
// ==========================================

// Create a new comment (public, but comments require approval)
router.post("/", validateBody(createCommentBodySchema), createComment);

// Get approved comments for an article (public)
// Get approved comments for any published content.
router.get(
    "/content/:contentId",
    validateParams(contentIdParamSchema),
    validateQuery(commentsByContentQuerySchema),
    getCommentsByContent,
);

// Preserve existing article comment endpoints.
router.get(
    "/by-article",
    validateQuery(commentsByArticleQuerySchema),
    getCommentsByContent,
);

router.get(
    "/article/:articleId",
    validateParams(articleIdParamSchema),
    validateQuery(commentsByContentQuerySchema),
    getCommentsByContent,
);

// Reaction endpoints (public - uses device ID for tracking)
router.patch("/:id/like", validateParams(idParamSchema), likeComment);
router.patch("/:id/dislike", validateParams(idParamSchema), dislikeComment);
router.put("/:id/reaction", validateParams(idParamSchema), setCommentReaction);

// ==========================================
// ADMIN ROUTES (authentication + admin required)
// ==========================================

// List all comments (admin only - includes pending)
router.get(
    "/",
    authMiddleware,
    adminMiddleware,
    validateQuery(listCommentsQuerySchema),
    getAllComments,
);

// Comment stats (admin only)
router.get("/stats", authMiddleware, adminMiddleware, getCommentStats);

// Get single comment (admin only - may include unapproved)
router.get(
    "/:id",
    authMiddleware,
    adminMiddleware,
    validateParams(idParamSchema),
    getCommentById,
);

// Update comment content (admin only)
router.put(
    "/:id",
    authMiddleware,
    adminMiddleware,
    validateParams(idParamSchema),
    validateBody(updateCommentBodySchema),
    updateComment,
);

// Delete comment (admin only)
router.delete(
    "/:id",
    authMiddleware,
    adminMiddleware,
    validateParams(idParamSchema),
    deleteComment,
);

// Approve/reject comment (admin only)
router.patch(
    "/:id/status",
    authMiddleware,
    adminMiddleware,
    validateParams(idParamSchema),
    validateBody(updateCommentStatusBodySchema),
    updateCommentStatus,
);

export default router;
