import { useState } from "react";
import { Link } from "react-router-dom";
import type { Comic } from "../types/comic";
import { withMediaSessionRevalidation } from "../utils/mediaUrl";
import AuthorByline from "./AuthorByline";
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
    const imageUrl = withMediaSessionRevalidation(comic.imageUrl);

    return (
        <Link
            to={`/comics/${comic.slug}`}
            className="comic-card block relative overflow-hidden rounded-md"
        >
            {imageUrl && !imageFailed ? (
                <img
                    src={imageUrl}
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

                <div className="comic-card-authors text-sm w-full">
                    <AuthorByline content={comic} />
                </div>
            </div>
        </Link>
    );
}
