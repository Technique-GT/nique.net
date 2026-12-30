import { z } from "zod";
import { createContentBodySchema } from "./content.mutate.schema";
import { objectIdString } from "./objectId.schema";

export const createComicBodySchema = createContentBodySchema.extend({
    title: createContentBodySchema.shape.title.max(200),
    authors: z.array(objectIdString).optional(),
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

export const updateComicBodySchema = createComicBodySchema.partial();

export const updateComicStatusBodySchema = z.object({
    published: z.boolean(),
});
