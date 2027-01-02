import { apiClient } from "@/lib/api-client";
import {
    type AdminContentQuery,
    type BackendContent,
    type PaginatedResponse,
    parsePaginatedResponse,
} from "./content";

export type AdminArticlesQuery = AdminContentQuery & {
    status?: "published" | "draft" | "in_review" | "changes_requested";
    categoryId?: string;
    subcategoryId?: string;
    isFeatured?: boolean;
    isSticky?: boolean;
    hideDrafts?: boolean;
};

export type BackendArticle = BackendContent & {
    type: "article";
    imageCaption?: string;
    featuredMediaUrl?: string;
    youtubeVideoId?: string | null;
    viewCount?: number;
    categoryId?: { _id: string; name: string; slug: string } | string | null;
    reviewStatus?: "draft" | "in_review" | "changes_requested" | "published";
    reviewedAt?: string;
    reviewedBy?: string;
    reviewNotes?: string;
};

export type { PaginatedResponse, Pagination } from "./content";

export async function getAdminArticlesPage(
    query: AdminArticlesQuery = {},
): Promise<PaginatedResponse<BackendArticle>> {
    const page = query.page ?? 1;
    const limit = query.limit ?? 100;
    const search = query.search;
    const status = query.status;
    const categoryId = query.categoryId;
    const subcategoryId = query.subcategoryId;
    const isFeatured = query.isFeatured;
    const isSticky = query.isSticky;
    const hideDrafts = query.hideDrafts;

    const res = await apiClient.get("/admin/articles", {
        params: {
            page,
            limit,
            ...(search ? { search } : {}),
            ...(status ? { status } : {}),
            ...(categoryId ? { categoryId } : {}),
            ...(subcategoryId ? { subcategoryId } : {}),
            ...(typeof isFeatured === "boolean" ? { isFeatured } : {}),
            ...(typeof isSticky === "boolean" ? { isSticky } : {}),
            ...(hideDrafts ? { hideDrafts } : {}),
        },
    });

    return parsePaginatedResponse<BackendArticle>(res);
}

export async function getAdminArticlesAll(
    params: { limitPerPage?: number; maxPages?: number; search?: string } = {},
): Promise<BackendArticle[]> {
    const limitPerPage = params.limitPerPage ?? 100;
    const maxPages = params.maxPages ?? 10;

    const all: BackendArticle[] = [];

    for (let page = 1; page <= maxPages; page++) {
        const res = await getAdminArticlesPage({
            page,
            limit: limitPerPage,
            search: params.search,
        });
        const items = Array.isArray(res.data) ? res.data : [];
        all.push(...items);

        const pages = res.pagination?.pages;
        if (!pages) {
            // If pagination is missing, assume single page.
            break;
        }

        if (page >= pages) {
            break;
        }
    }

    return all;
}

export type CreateAdminArticlePayload = {
    title: string;
    content: string;
    imageCaption?: string;
    categoryId: string;
    subcategoryId?: string;
    tagIds?: string[];
    authors?: string[];
    featuredMediaUrl?: string;
    youtubeVideoId?: string | null;
    editorState?: unknown;
    published?: boolean;
    reviewStatus?: "draft" | "in_review" | "changes_requested" | "published";
    isFeatured?: boolean;
    isSticky?: boolean;
};

export async function createAdminArticle(
    payload: CreateAdminArticlePayload,
): Promise<BackendArticle> {
    const res = await apiClient.post("/admin/articles", payload);
    return res as unknown as BackendArticle;
}

export type BackendArticleDetail = BackendArticle & {
    content?: string;
    editorState?: unknown;
};

export async function getAdminArticleById(
    id: string,
): Promise<BackendArticleDetail> {
    const res = await apiClient.get(`/admin/articles/${id}`);
    return res as unknown as BackendArticleDetail;
}
