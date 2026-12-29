import type { ArticleDocument } from "../types/article";
import { getArticleAuthorNames } from "../utils/articlePresentation";

interface AuthorBylineProps {
    article: ArticleDocument;
    category?: string;
}

/**
 * Displays an article's authors and optionally its category.
 * Allows the byline to wrap onto two lines and shows the full
 * list of authors on hover if the text is truncated.
 *
 * @param props.article - The article containing the authors.
 * @param props.category - Optional category displayed before the authors.
 * @returns The formatted article byline.
 */
function AuthorByline({ article, category }: AuthorBylineProps) {
    const names = getArticleAuthorNames(article);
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
