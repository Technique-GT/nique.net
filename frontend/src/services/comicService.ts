import type { Comic, ComicsPage } from "../types/comic";
import apiClient, { unwrap } from "./apiClient";

/**
 * Fetches a paginated collection of published comics.
 */
const fetchPublishedComics = async (
    page = 1,
    limit = 24,
    authorId?: string,
    signal?: AbortSignal,
): Promise<ComicsPage> => {
    const response = await apiClient.get("/comics/published", {
        params: {
            page,
            limit,
            ...(authorId ? { authorId } : {}),
        },
        signal,
    });

    return response.data;
};

/**
 * Fetches an individual published comic by its URL slug.
 */
const fetchComicBySlug = async (
    slug: string,
    signal?: AbortSignal,
): Promise<Comic> => {
    const response = await apiClient.get(
        `/comics/slug/${encodeURIComponent(slug)}`,
        { signal },
    );

    return unwrap(response.data);
};

export default {
    fetchPublishedComics,
    fetchComicBySlug,
};
