import type { Comic } from "../types/comic";

/**
 * Returns the comic's author names in their assigned order.
 */
export function getComicAuthorNames(comic: Comic): string[] {
    return [...comic.authors]
        .sort((a, b) => a.order - b.order)
        .map((author) => author.authorId?.name)
        .filter((name): name is string => Boolean(name));
}
