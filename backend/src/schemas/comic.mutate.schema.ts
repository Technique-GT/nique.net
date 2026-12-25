import { z } from "zod";
import { objectIdString } from "./objectId.schema";

export const createComicBodySchema = z.object({
    title: z.string().trim().min(1).max(200),
    authors: z.array(objectIdString).optional(),
    imageUrl: z.string().trim().optional(),
    allowComments: z.boolean().optional(),
});

export const updateComicBodySchema = createComicBodySchema.partial();

export const updateComicStatusBodySchema = z.object({
    published: z.boolean(),
});
