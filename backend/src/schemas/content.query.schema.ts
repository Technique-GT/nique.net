import { z } from "zod";
import { objectIdString } from "./objectId.schema";

/** Common pagination parameters for content queries. */
export const contentPaginationQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});

/** Validates administrative article library queries. */
export const listArticlesQuerySchema = contentPaginationQuerySchema.extend({
    search: z.string().trim().min(1).optional(),
    status: z
        .enum(["published", "draft", "in_review", "changes_requested"])
        .optional(),
    categoryId: objectIdString.optional(),
    subcategoryId: objectIdString.optional(),
    isFeatured: z.coerce.boolean().optional(),
    isSticky: z.coerce.boolean().optional(),
    hideDrafts: z.coerce.boolean().optional(),
});

/** Validates public article queries. */
export const publishedArticlesQuerySchema = contentPaginationQuerySchema.extend(
    {
        search: z.string().trim().min(1).optional(),
        categoryId: objectIdString.optional(),
    },
);

/** Validates public comic gallery queries. */
export const publishedComicsQuerySchema = contentPaginationQuerySchema.extend({
    limit: contentPaginationQuerySchema.shape.limit.default(24),
    authorId: objectIdString.optional(),
});

/** Validates administrative comic library queries. */
export const listComicsQuerySchema = contentPaginationQuerySchema.extend({
    search: z.string().trim().max(200).optional(),
    status: z.enum(["all", "draft", "published"]).default("all"),
    authorId: objectIdString.optional(),
});
