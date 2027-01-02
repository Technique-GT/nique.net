import { z } from "zod";
import { objectIdString } from "./objectId.schema";

/**
 * Validates a new comment or reply.
 * Supports articleId for compatibility with existing article clients.
 */
export const createCommentBodySchema = z
    .object({
        contentId: objectIdString.optional(),
        articleId: objectIdString.optional(),
        username: z.string().trim().min(1).optional(),
        content: z.string().trim().min(1).max(1000),
        parentCommentId: objectIdString.optional(),
    })
    .refine((v) => Boolean(v.contentId) !== Boolean(v.articleId), {
        message: "Provide either contentId or articleId",
    });

export const updateCommentBodySchema = z.object({
    content: z.string().trim().min(1).optional(),
    username: z.string().trim().min(1).optional(),
});

export const updateCommentStatusBodySchema = z
    .object({
        approved: z.boolean().optional(),
        status: z.string().optional(),
    })
    .refine((v) => v.approved !== undefined || v.status !== undefined, {
        message: "Either approved or status is required",
    });
