import { useEffect, useRef, useState } from "react";
import ComicCard from "../components/ComicCard";
import Navbar from "../components/Navbar";
import Spinner from "../components/Spinner";
import comicService from "../services/comicService";
import type { Comic } from "../types/comic";

const PAGE_SIZE = 24;

/**
 * Displays published comics in a responsive masonry-style gallery.
 * Additional comics are loaded as the reader scrolls.
 */
export default function Comics() {
    const [comics, setComics] = useState<Comic[]>([]);
    const [page, setPage] = useState(1);
    const [loadedPage, setLoadedPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [retryCount, setRetryCount] = useState(0);

    const loadMoreRef = useRef<HTMLButtonElement>(null);

    const isLoading = !error && loadedPage !== page;
    const hasMore = loadedPage < totalPages;

    // biome-ignore lint/correctness/useExhaustiveDependencies: retryCount intentionally triggers a new fetch when retrying.
    useEffect(() => {
        const controller = new AbortController();

        /** Retrieves the next page of published comics. */
        const loadComics = async () => {
            try {
                const response = await comicService.fetchPublishedComics(
                    page,
                    PAGE_SIZE,
                    undefined,
                    controller.signal,
                );

                if (controller.signal.aborted) return;

                setComics((prev) => {
                    const combined =
                        page === 1
                            ? response.data
                            : [...prev, ...response.data];

                    return Array.from(
                        new Map(
                            combined.map((comic) => [comic._id, comic]),
                        ).values(),
                    );
                });

                setTotalPages(response.pagination.totalPages);
                setLoadedPage(page);
            } catch {
                if (controller.signal.aborted) return;

                setError("Unable to load comics. Please try again.");
            }
        };

        void loadComics();

        return () => controller.abort();
    }, [page, retryCount]);

    useEffect(() => {
        const target = loadMoreRef.current;

        if (
            !target ||
            !hasMore ||
            isLoading ||
            error ||
            typeof IntersectionObserver === "undefined"
        ) {
            return;
        }

        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    observer.disconnect();
                    setPage(page + 1);
                }
            },
            {
                rootMargin: "250px",
            },
        );

        observer.observe(target);

        return () => observer.disconnect();
    }, [page, hasMore, isLoading, error]);

    return (
        <>
            <Navbar />

            <main className="max-w-[95%] md:max-w-[80%] m-auto p-5 min-h-screen">
                <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                    Comics &amp; Puzzles
                </h4>

                <div className="columns-1 sm:columns-2 lg:columns-3 gap-5 mt-5">
                    {comics.map((comic) => (
                        <div
                            key={comic._id}
                            className="break-inside-avoid inline-block w-full mb-5"
                        >
                            <ComicCard comic={comic} />
                        </div>
                    ))}
                </div>

                {isLoading && (
                    <div className="flex justify-center items-center py-12">
                        <Spinner />
                    </div>
                )}

                {error && (
                    <div className="text-center py-10">
                        <p className="text-red-600 mb-4">{error}</p>

                        <button
                            type="button"
                            className="border border-nique-blue text-nique-blue px-4 py-2"
                            onClick={() => {
                                setError(null);
                                setRetryCount((prev) => prev + 1);
                            }}
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {!isLoading && !error && comics.length === 0 && (
                    <p className="text-center text-gray-500 py-12">
                        No comics have been published yet.
                    </p>
                )}

                {!isLoading && !error && hasMore && (
                    <div className="flex justify-center py-6">
                        <button
                            ref={loadMoreRef}
                            type="button"
                            className="border border-nique-blue text-nique-blue px-4 py-2"
                            onClick={() => setPage(page + 1)}
                        >
                            Load More
                        </button>
                    </div>
                )}
            </main>
        </>
    );
}
