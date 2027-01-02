import { z } from "zod";
import { objectIdString } from "./objectId.schema";

/**
 * Accepts author IDs or author objects with explicit ordering.
 * Shared by all content types.
 */
const contentAuthorsSchema = z
    .array(
        z.union([
            objectIdString,
            z.object({
                authorId: objectIdString,
                order: z.coerce.number().int().min(0).optional(),
            }),
        ]),
    )
    .optional();

/** Common fields used when creating publishable content. */
const createContentBodySchema = z.object({
    title: z.string().trim().min(1),
    authors: contentAuthorsSchema,
    allowComments: z.boolean().optional(),
});

/** Validates article creation requests. */
export const createArticleBodySchema = createContentBodySchema.extend({
    slug: z.string().trim().min(1).optional(),
    content: z.string().min(1),

    categoryId: objectIdString,
    subcategoryId: objectIdString.optional(),
    tagIds: z.array(objectIdString).optional(),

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

/** Validates partial updates to existing articles. */
export const updateArticleBodySchema = createArticleBodySchema
    .partial()
    .extend({
        featuredMediaUrl: z.string().trim().optional(),
    });

/** Validates article publication, featured and sticky status updates. */
export const updateArticleStatusBodySchema = z.object({
    status: z.enum(["draft", "published"]).optional(),
    isFeatured: z.boolean().optional(),
    isSticky: z.boolean().optional(),
});

/** Validates comic creation requests. */
export const createComicBodySchema = createContentBodySchema.extend({
    title: createContentBodySchema.shape.title.max(200),
    imageUrl: z
        .string()
        .trim()
        .refine(
            (value) => {
                if (value === "") return true;

                try {
                    const url = new URL(value);

                    return (
                        url.protocol === "https:" || url.protocol === "http:"
                    );
                } catch {
                    return false;
                }
            },
            { message: "Image URL must be a valid HTTP or HTTPS URL" },
        )
        .optional(),
});

/** Validates partial updates to existing comics. */
export const updateComicBodySchema = createComicBodySchema.partial();

/** Validates comic publication status updates. */
export const updateComicStatusBodySchema = z.object({
    published: z.boolean(),
});
