import { isAxiosError } from "axios";
import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ContentComments from "../components/ContentComments";
import ContentHeader from "../components/ContentHeader";
import Navbar from "../components/Navbar";
import Seo from "../components/Seo";
import Spinner from "../components/Spinner";
import comicService from "../services/comicService";
import type { Comic as ComicDocument } from "../types/comic";
import { getContentAuthorEntries } from "../utils/contentPresentation";
import { withMediaSessionRevalidation } from "../utils/mediaUrl";

/**
 * Retrieves and displays an individual published comic.
 */
function ComicDetail({ slug }: { slug: string }) {
    const [comic, setComic] = useState<ComicDocument | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [imageFailed, setImageFailed] = useState(false);

    useEffect(() => {
        const controller = new AbortController();

        window.scrollTo(0, 0);

        const loadComic = async () => {
            try {
                const result = await comicService.fetchComicBySlug(
                    slug,
                    controller.signal,
                );

                if (!controller.signal.aborted) {
                    setComic(result);
                }
            } catch (error) {
                if (controller.signal.aborted) return;

                setError(
                    isAxiosError(error) && error.response?.status === 404
                        ? "Comic not found."
                        : "Unable to load this comic.",
                );
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        void loadComic();

        return () => controller.abort();
    }, [slug]);

    if (isLoading) {
        return (
            <>
                <Seo title="Comics" />
                <div className="flex justify-center items-center min-h-screen">
                    <Spinner />
                </div>
            </>
        );
    }

    if (error || !comic) {
        return (
            <>
                <Seo title="Comic unavailable" noindex />

                <div className="text-center py-20">
                    <p className="text-lg text-nique-blue">
                        {error || "Comic not found."}
                    </p>

                    <Link
                        to="/comics"
                        className="inline-block mt-4 text-nique-blue hover:underline"
                    >
                        Back to Comics
                    </Link>
                </div>
            </>
        );
    }

    const imageUrl = withMediaSessionRevalidation(comic.imageUrl);

    return (
        <>
            <Seo
                title={comic.title}
                description={`A comic from Technique: ${comic.title}`}
                canonicalPath={`/comics/${comic.slug}`}
                image={comic.imageUrl}
                type="article"
            />

            <main className="max-w-6xl mx-auto p-6 space-y-6">
                <ContentHeader
                    title={comic.title}
                    authors={getContentAuthorEntries(comic)}
                    publishedAt={comic.publishedAt}
                    category="Comics"
                />

                <figure className="my-3 w-full mx-auto">
                    {imageUrl && !imageFailed ? (
                        <img
                            src={imageUrl}
                            alt={comic.title}
                            className="mx-auto w-auto h-auto max-w-full max-h-[900px] object-contain"
                            onError={() => setImageFailed(true)}
                        />
                    ) : (
                        <p className="text-center text-gray-500 py-12">
                            Image unavailable.
                        </p>
                    )}
                </figure>
                <ContentComments
                    key={comic._id}
                    contentId={comic._id}
                    allowComments={comic.allowComments !== false}
                />
            </main>
        </>
    );
}

/**
 * Opens a comic using its URL slug.
 * Resets the detail state when navigating between comics.
 */
export default function Comic() {
    const { slug } = useParams<{ slug: string }>();

    return (
        <>
            <Navbar />
            <ComicDetail key={slug} slug={slug ?? ""} />
        </>
    );
}
