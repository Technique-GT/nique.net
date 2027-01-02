/** Common query parameters for paginated content libraries. */
export type AdminContentQuery = {
    page?: number;
    limit?: number;
    search?: string;
};

/** Supported content types in the shared content collection. */
export type ContentType = "article" | "comic";

/** Fields shared by all content types returned by the backend. */
export type BackendContent = {
    _id: string;
    title: string;
    type: ContentType;
    slug: string;
    published: boolean;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
};

/** Pagination metadata returned by the backend. */
export type Pagination = {
    total: number;
    page: number;
    pages: number;
    limit: number;
};

/** A collection of content items and its pagination metadata. */
export type PaginatedResponse<T> = {
    data: T[];
    pagination?: Pagination;
};

/**
 * Normalizes paginated API responses, including endpoints
 * that use totalPages instead of pages or return arrays directly.
 */
export function parsePaginatedResponse<T>(
    response: unknown,
): PaginatedResponse<T> {
    if (
        response &&
        typeof response === "object" &&
        !Array.isArray(response) &&
        "data" in response
    ) {
        const result = response as {
            data?: unknown;
            pagination?: Omit<Pagination, "pages"> & {
                pages?: number;
                totalPages?: number;
            };
        };

        const pagination = result.pagination;

        return {
            data: Array.isArray(result.data) ? (result.data as T[]) : [],
            pagination: pagination
                ? {
                      total: pagination.total,
                      page: pagination.page,
                      limit: pagination.limit,
                      pages:
                          pagination.pages ??
                          pagination.totalPages ??
                          Math.ceil(pagination.total / pagination.limit),
                  }
                : undefined,
        };
    }

    if (Array.isArray(response)) {
        return { data: response as T[] };
    }

    return { data: [] };
}
