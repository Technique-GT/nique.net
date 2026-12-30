import { z } from "zod";

/**
 * Common fields used when creating publishable content.
 */
export const createContentBodySchema = z.object({
    title: z.string().trim().min(1),
    allowComments: z.boolean().optional(),
});
