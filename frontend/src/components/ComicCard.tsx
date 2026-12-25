import { useState } from "react";
import { Link } from "react-router-dom";
import type { Comic } from "../types/comic";
import { getComicAuthorNames } from "../utils/comicPresentation";
import "./ComicCard.css";

interface ComicCardProps {
    comic: Comic;
}

/**
 * Displays a comic at its original aspect ratio with its title
 * and authors visible on hover or keyboard focus.
 */
export default function ComicCard({ comic }: ComicCardProps) {
    const [imageFailed, setImageFailed] = useState(false);
    const authorNames = getComicAuthorNames(comic);

    return (
        <Link
            to={`/comics/${comic.slug}`}
            className="comic-card block relative overflow-hidden rounded-md"
        >
            {comic.imageUrl && !imageFailed ? (
                <img
                    src={comic.imageUrl}
                    alt={comic.title}
                    loading="lazy"
                    decoding="async"
                    onError={() => setImageFailed(true)}
                    className="block w-full h-auto"
                />
            ) : (
                <div className="min-h-40 bg-gray-100 flex items-center justify-center text-gray-500">
                    Image unavailable
                </div>
            )}

            <div className="comic-card-caption">
                <h3 className="font-bold text-2xl/7 mb-2">{comic.title}</h3>

                {authorNames.length > 0 && (
                    <h6 className="text-sm">{authorNames.join(", ")}</h6>
                )}
            </div>
        </Link>
    );
}
