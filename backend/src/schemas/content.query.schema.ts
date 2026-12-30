import { z } from "zod";

/**
 * Common pagination parameters for content queries.
 */
export const contentPaginationQuerySchema = z.object({
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(20),
});
