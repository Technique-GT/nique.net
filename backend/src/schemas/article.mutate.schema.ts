import { z } from "zod";
import { createContentBodySchema } from "./content.mutate.schema";
import { objectIdString } from "./objectId.schema";

export const createArticleBodySchema = createContentBodySchema.extend({
    slug: z.string().trim().min(1).optional(),
    content: z.string().min(1),

    categoryId: objectIdString,
    subcategoryId: objectIdString.optional(),
    tagIds: z.array(objectIdString).optional(),

    // Accept either canonical authors or legacy string[]
    authors: z
        .array(
            z.union([
                objectIdString,
                z.object({
                    authorId: objectIdString,
                    order: z.coerce.number().int().min(0).optional(),
                }),
            ]),
        )
        .optional(),

    featuredMediaUrl: z.string().trim().min(1).optional(),
    youtubeVideoId: z
        .string()
        .regex(/^[A-Za-z0-9_-]{11}$/)
        .nullable()
        .optional(),
    imageCaption: z.string().optional(),

    editorState: z.any().optional(),
    reviewStatus: z
        .enum(["draft", "in_review", "changes_requested", "published"])
        .optional(),

    published: z.boolean().optional(),
    isFeatured: z.boolean().optional(),
    isSticky: z.boolean().optional(),
});

export const updateArticleBodySchema = createArticleBodySchema
    .partial()
    .extend({
        featuredMediaUrl: z.string().trim().optional(),
    });

export const updateArticleStatusBodySchema = z.object({
    status: z.enum(["draft", "published"]).optional(),
    isFeatured: z.boolean().optional(),
    isSticky: z.boolean().optional(),
});
