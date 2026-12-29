import { z } from "zod";
import { objectIdString } from "./objectId.schema";

export const publishedComicsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(24),
    authorId: objectIdString.optional(),
});

export const listComicsQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
    search: z.string().trim().max(200).optional(),
    status: z.enum(["all", "draft", "published"]).default("all"),
    authorId: objectIdString.optional(),
});
