import { Link } from "react-router-dom";
import type { getContentAuthorEntries } from "../utils/contentPresentation";

interface ContentHeaderProps {
    title: string;
    authors: ReturnType<typeof getContentAuthorEntries>;
    publishedAt: Date | string | null;
    category?: string;
    tags?: string;
}

/**
 * Displays the title, linked authors, publication date,
 * category and optional tags for a content item.
 */
export default function ContentHeader({
    title,
    authors,
    publishedAt,
    category,
    tags,
}: ContentHeaderProps) {
    const publishedDate = publishedAt
        ? new Date(publishedAt).toLocaleDateString(undefined, {
              year: "numeric",
              month: "long",
              day: "numeric",
          })
        : null;

    return (
        <header className="space-y-2">
            <h3 className="text-4xl font-bold mt-2 mb-1">{title}</h3>

            <div className="flex flex-wrap mb-2 gap-x-4 text-nique-blue text-lg justify-between font-sans-serif">
                <div>
                    {authors.length > 0 ? (
                        authors.map((author, index) => (
                            <span key={author.id} className="inline">
                                {index > 0 && <span> • </span>}
                                <Link
                                    to={author.href}
                                    className="hover:underline"
                                >
                                    {author.name}
                                </Link>
                            </span>
                        ))
                    ) : (
                        <span>Technique Staff</span>
                    )}

                    {publishedDate && <span> • {publishedDate}</span>}
                </div>

                {category && <span>{category}</span>}
            </div>

            {tags && <p className="text-xs text-nique-blue">{tags}</p>}

            <hr className="opacity-50" />
        </header>
    );
}
