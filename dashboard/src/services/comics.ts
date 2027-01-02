import { apiClient } from "@/lib/api-client";
import {
    type AdminContentQuery,
    type BackendContent,
    type PaginatedResponse,
    parsePaginatedResponse,
} from "./content";

export type ComicStatus = "all" | "draft" | "published";

/** A comic returned by the dashboard's list and detail endpoints. */
export type Comic = BackendContent & {
    type: "comic";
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
    allowComments: boolean;
};

/** Query parameters specific to the comic library. */
export type AdminComicsQuery = AdminContentQuery & {
    status?: ComicStatus;
    authorId?: string;
};

/** Editable fields submitted by the comic form. */
export type ComicPayload = {
    title: string;
    authors: {
        authorId: string;
        order: number;
    }[];
    imageUrl: string;
    allowComments: boolean;
};

/**
 * Retrieves a paginated list of comics matching the supplied filters.
 * Pagination is normalized to match other content libraries.
 */
export async function getAdminComicsPage(
    query: AdminComicsQuery = {},
): Promise<PaginatedResponse<Comic>> {
    const res = await apiClient.get("/admin/comics", {
        params: query,
    });

    return parsePaginatedResponse<Comic>(res);
}

/** Creates a new unpublished comic. */
export async function createAdminComic(
    payload: ComicPayload,
): Promise<BackendContent> {
    return apiClient.post<unknown, BackendContent>("/admin/comics", payload);
}

/** Retrieves a comic and its populated authors for editing. */
export async function getAdminComicById(id: string): Promise<Comic> {
    return apiClient.get<unknown, Comic>(`/admin/comics/${id}`);
}

/** Saves changes to an existing comic. */
export async function updateAdminComic(
    id: string,
    payload: Partial<ComicPayload>,
): Promise<BackendContent> {
    return apiClient.put<unknown, BackendContent>(
        `/admin/comics/${id}`,
        payload,
    );
}

/** Publishes or unpublishes a comic. */
export async function updateAdminComicStatus(
    id: string,
    published: boolean,
): Promise<void> {
    await apiClient.patch(`/admin/comics/${id}/status`, {
        published,
    });
}

/** Deletes an existing comic. */
export async function deleteAdminComic(id: string): Promise<void> {
    await apiClient.delete(`/admin/comics/${id}`);
}
