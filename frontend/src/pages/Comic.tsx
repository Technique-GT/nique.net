import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ComicComments from "../components/ComicComments";
import Navbar from "../components/Navbar";
import Seo from "../components/Seo";
import Spinner from "../components/Spinner";
import comicService from "../services/comicService";
import type { Comic as ComicDocument } from "../types/comic";

/**
 * Displays an individual published comic.
 */
export default function Comic() {
    const { slug } = useParams<{ slug: string }>();
    const [comic, setComic] = useState<ComicDocument | null>(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!slug) {
            setError("Comic not found.");
            setIsLoading(false);
            return;
        }

        const controller = new AbortController();

        /** Retrieves the comic associated with the current URL. */
        const loadComic = async () => {
            setIsLoading(true);
            setError(null);
            setComic(null);

            try {
                const result = await comicService.fetchComicBySlug(
                    slug,
                    controller.signal,
                );

                if (!controller.signal.aborted) {
                    setComic(result);
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError("Unable to load this comic.");
                }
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
                <Seo title="Comics & Puzzles" />
                <Navbar />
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
                <Navbar />
                <div className="text-center py-20">
                    <p className="text-lg">{error || "Comic not found."}</p>
                    <Link
                        to="/comics"
                        className="inline-block mt-4 text-nique-blue hover:underline"
                    >
                        Back to Comics &amp; Puzzles
                    </Link>
                </div>
            </>
        );
    }

    const authors = [...comic.authors]
        .sort((a, b) => a.order - b.order)
        .flatMap((author) => (author.authorId ? [author.authorId] : []));

    const publishedDate = comic.publishedAt
        ? new Date(comic.publishedAt).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
          })
        : null;

    return (
        <>
            <Seo
                title={comic.title}
                description={`A comic from Technique: ${comic.title}`}
                canonicalPath={`/comics/${comic.slug}`}
                image={comic.imageUrl}
                type="article"
            />

            <Navbar />

            <main className="max-w-6xl mx-auto p-6 space-y-6">
                <header className="space-y-2">
                    <h3 className="text-4xl font-bold mt-2 mb-1">
                        {comic.title}
                    </h3>

                    <h4 className="flex flex-wrap mb-2 gap-x-4 text-nique-blue text-lg justify-between">
                        <span>
                            {authors.length > 0
                                ? authors.map((author, index) => (
                                      <span key={author._id} className="inline">
                                          {index > 0 && <span> • </span>}

                                          <Link
                                              to={`/cartoonist/${encodeURIComponent(author.name)}`}
                                              className="hover:underline"
                                          >
                                              {author.name}
                                          </Link>
                                      </span>
                                  ))
                                : "Technique Staff"}

                            {publishedDate && <span> • {publishedDate}</span>}
                        </span>

                        <span>Comics &amp; Puzzles</span>
                    </h4>

                    <hr className="opacity-50" />
                </header>

                <figure className="my-3 w-full mx-auto">
                    <img
                        src={comic.imageUrl}
                        alt={comic.title}
                        className="mx-auto w-auto h-auto max-w-full max-h-[900px] object-contain"
                    />
                </figure>

                <div className="pt-10">
                    <ComicComments
                        key={comic._id}
                        comicId={comic._id}
                        allowComments={comic.allowComments ?? true}
                    />
                </div>
            </main>
        </>
    );
}
