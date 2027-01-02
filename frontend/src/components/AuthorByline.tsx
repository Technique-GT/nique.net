import type { ContentAuthor } from "../types/content";
import { getContentAuthorNames } from "../utils/contentPresentation";

interface AuthorBylineProps {
    content: {
        authors: ContentAuthor<{ name: string } | string | null>[];
    };
    category?: string;
}

/**
 * Displays content authors and an optional category.
 * Allows the byline to wrap onto two lines and shows the
 * full list of authors on hover if the text is truncated.
 */
function AuthorByline({ content, category }: AuthorBylineProps) {
    const names = getContentAuthorNames(content);
    const fullNames = names.join(", ");
    const displayNames = names
        .map((name) => name.replace(/\s+/g, "\u00A0"))
        .join(", ");
    const prefix = category ? `${category.toUpperCase()} • ` : "";

    return (
        <span
            className="line-clamp-2 w-full min-w-0 pointer-events-auto"
            title={fullNames}
        >
            {prefix + displayNames}
        </span>
    );
}

export default AuthorByline;
