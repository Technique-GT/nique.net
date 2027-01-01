/**
 * Represents an author associated with a content item.
 */
export interface ContentAuthor<TAuthor> {
    authorId: TAuthor;
    order: number;
}

/**
 * Common fields shared by public-facing content types.
 */
export interface ContentDocument<TAuthor, TDate = Date | string> {
    _id: string;
    title: string;
    slug: string;
    authors: ContentAuthor<TAuthor>[];
    publishedAt: TDate | null;
}
