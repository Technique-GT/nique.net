import { z } from "zod";
import { objectIdString } from "./objectId.schema";

/**
 * Validates public comment pagination and reply options.
 * Only approved comments may be retrieved publicly.
 */
export const commentsByContentQuerySchema = z.object({
    status: z.literal("approved").default("approved"),
    includeReplies: z
        .enum(["true", "false"])
        .default("true")
        .transform((v) => v === "true"),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(50),
});

/**
 * Supports the existing article comment query endpoint.
 */
export const commentsByArticleQuerySchema = commentsByContentQuerySchema.extend(
    {
        articleId: objectIdString,
    },
);
