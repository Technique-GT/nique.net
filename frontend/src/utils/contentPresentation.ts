import type { ContentAuthor } from "../types/content";

type AuthorReference = { name: string; _id?: string } | string | null;

/**
 * Retrieves ordered authors and their profile links.
 */
export const getContentAuthorEntries = (content: {
    authors?: ContentAuthor<AuthorReference>[];
}) =>
    [...(content.authors ?? [])]
        .sort((a, b) => a.order - b.order)
        .flatMap(({ authorId }) => {
            const name =
                typeof authorId === "string" ? authorId : authorId?.name;

            if (!name?.trim()) return [];

            return [
                {
                    id:
                        typeof authorId === "object"
                            ? authorId?._id || name
                            : name,
                    name,
                    href: `/author/${encodeURIComponent(name)}`,
                },
            ];
        });

/**
 * Retrieves ordered author names, defaulting to Technique Staff.
 */
export const getContentAuthorNames = (content: {
    authors?: ContentAuthor<AuthorReference>[];
}): string[] => {
    const names = getContentAuthorEntries(content).map((author) => author.name);

    return names.length > 0 ? names : ["Technique Staff"];
};
