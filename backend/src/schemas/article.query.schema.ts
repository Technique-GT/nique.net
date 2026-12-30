import { z } from "zod";
import { contentPaginationQuerySchema } from "./content.query.schema";
import { objectIdString } from "./objectId.schema";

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

export const publishedArticlesQuerySchema = contentPaginationQuerySchema.extend(
    {
        search: z.string().trim().min(1).optional(),
        categoryId: objectIdString.optional(),
    },
);
