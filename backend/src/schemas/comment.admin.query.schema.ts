import { z } from "zod";
import { objectIdString } from "./objectId.schema";

/**
 * Validates pagination, search, and filtering parameters
 * for administrative comment requests.
 */
export const listCommentsQuerySchema = z
    .object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(50),
        search: z.string().trim().max(200).optional(),
        approved: z
            .union([z.literal("true"), z.literal("false")])
            .optional()
            .transform((v) => (v === undefined ? undefined : v === "true")),
        contentId: objectIdString.optional(),
        articleId: objectIdString.optional(),
    })
    .refine((v) => !(v.contentId && v.articleId), {
        message: "Provide at most one content ID",
    });
