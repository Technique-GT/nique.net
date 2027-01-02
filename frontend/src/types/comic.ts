import type { ContentDocument } from "./content";

/** Public author information returned with comics. */
interface ComicAuthor {
    _id: string;
    name: string;
}

/** Represents a published comic. */
export interface Comic extends ContentDocument<ComicAuthor | null, string> {
    imageUrl: string;
    allowComments?: boolean;
}

/** Paginated response from the public comics API. */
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
