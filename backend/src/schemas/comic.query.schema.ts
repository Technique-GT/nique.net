import { z } from "zod";
import { contentPaginationQuerySchema } from "./content.query.schema";
import { objectIdString } from "./objectId.schema";

export const publishedComicsQuerySchema = contentPaginationQuerySchema.extend({
    limit: contentPaginationQuerySchema.shape.limit.default(24),
    authorId: objectIdString.optional(),
});

export const listComicsQuerySchema = contentPaginationQuerySchema.extend({
    search: z.string().trim().max(200).optional(),
    status: z.enum(["all", "draft", "published"]).default("all"),
    authorId: objectIdString.optional(),
});
