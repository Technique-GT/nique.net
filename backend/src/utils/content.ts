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
