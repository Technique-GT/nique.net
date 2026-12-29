interface ComicAuthor {
    authorId: {
        _id: string;
        name: string;
    } | null;
    order: number;
}

export interface Comic {
    _id: string;
    title: string;
    slug: string;
    authors: ComicAuthor[];
    imageUrl: string;
    publishedAt: string | null;
    allowComments?: boolean;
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
