import { apiClient } from "@/lib/api-client";

export type ComicStatus = "all" | "draft" | "published";

export interface Comic {
    _id: string;
    title: string;
    slug: string;
    authors: {
        authorId: {
            _id: string;
            name: string;
            profilePictureUrl?: string;
        } | null;
        order: number;
    }[];
    ownerId: string;
    imageUrl?: string;
    published: boolean;
    publishedAt: string | null;
    createdAt: string;
    updatedAt: string;
    allowComments: boolean;
}

export interface AdminComicsQuery {
    page: number;
    limit: number;
    search?: string;
    status: ComicStatus;
}

export interface ComicsPage {
    success: boolean;
    data: Comic[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
    };
}

/**
 * Retrieves a paginated list of comics for the dashboard.
 *
 * @param query - Pagination, search and status filters.
 * @returns Comics and their pagination information.
 */
export async function getAdminComicsPage(
    query: AdminComicsQuery,
): Promise<ComicsPage> {
    return apiClient.get<unknown, ComicsPage>("/admin/comics", {
        params: query,
    });
}

export interface ComicPayload {
    title: string;
    authors: string[];
    imageUrl: string;
    allowComments: boolean;
}

/** Creates a new comic draft. */
export async function createAdminComic(payload: ComicPayload): Promise<Comic> {
    return apiClient.post<unknown, Comic>("/admin/comics", payload);
}

/** Retrieves a comic for editing. */
export async function getAdminComicById(id: string): Promise<Comic> {
    return apiClient.get<unknown, Comic>(`/admin/comics/${id}`);
}

/** Saves changes to an existing comic. */
export async function updateAdminComic(
    id: string,
    payload: ComicPayload,
): Promise<Comic> {
    return apiClient.put<unknown, Comic>(`/admin/comics/${id}`, payload);
}

/** Publishes or unpublishes a comic. */
export async function updateAdminComicStatus(
    id: string,
    published: boolean,
): Promise<void> {
    await apiClient.patch(`/admin/comics/${id}/status`, { published });
}

/** Deletes an existing comic. */
export async function deleteAdminComic(id: string): Promise<void> {
    await apiClient.delete(`/admin/comics/${id}`);
}
