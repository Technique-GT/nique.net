import { Types } from "mongoose";

/**
 * Converts a title into a URL-friendly slug.
 */
export const slugify = (value: string) =>
    value
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-");

/**
 * Assigns an order to a list of content authors.
 */
export const buildOrderedAuthors = (ids: Types.ObjectId[]) =>
    ids.map((authorId, order) => ({
        authorId,
        order,
    }));

/**
 * Preserves the existing publication date or assigns a new one.
 * Clears the publication date when content is unpublished.
 */
export const resolvePublishedAt = (
    published: boolean,
    existingPublishedAt?: Date | null,
): Date | null => {
    return published ? (existingPublishedAt ?? new Date()) : null;
};

/**
 * Calculates pagination values for content database queries.
 */
export const getContentPagination = (
    page: unknown,
    limit: unknown,
    defaultLimit = 20,
) => {
    const pageNum = Math.max(Number(page) || 1, 1);
    const limitNum = Math.max(Number(limit) || defaultLimit, 1);

    return {
        pageNum,
        limitNum,
        skip: (pageNum - 1) * limitNum,
    };
};

/**
 * Converts a valid string ID into a MongoDB ObjectId.
 */
export const toObjectId = (
    id: string | string[] | undefined,
): Types.ObjectId | null => {
    if (!id || Array.isArray(id) || !Types.ObjectId.isValid(id)) return null;

    return new Types.ObjectId(id);
};

/**
 * Converts author IDs and ordered author objects into a common format.
 * Preserves explicit ordering when provided and skips invalid IDs.
 */
export const parseContentAuthors = (authors: unknown[]) =>
    authors.flatMap((author, index) => {
        if (typeof author === "string") {
            const authorId = toObjectId(author);

            return authorId ? [{ authorId, order: index }] : [];
        }

        if (
            typeof author !== "object" ||
            author === null ||
            !("authorId" in author) ||
            typeof author.authorId !== "string"
        ) {
            return [];
        }

        const authorId = toObjectId(author.authorId);

        if (!authorId) return [];

        const order =
            "order" in author && typeof author.order === "number"
                ? author.order
                : index;

        return [{ authorId, order }];
    });
