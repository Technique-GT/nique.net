import { useEffect, useRef, useState } from "react";
import comicService from "../services/comicService";
import type { Comic } from "../types/comic";
import ComicCard from "./ComicCard";
import Spinner from "./Spinner";

const PAGE_SIZE = 24;

export type ComicAvailability = "available" | "empty" | "error";

interface ComicGalleryProps {
    authorId?: string;
    autoLoad?: boolean;
    onAvailabilityChange?: (status: ComicAvailability) => void;
}

/**
 * Displays published comics in a responsive masonry gallery.
 * Supports infinite scrolling and optional filtering by author.
 */
export default function ComicGallery({
    authorId,
    autoLoad = true,
    onAvailabilityChange,
}: ComicGalleryProps) {
    const [comics, setComics] = useState<Comic[]>([]);
    const [page, setPage] = useState(1);
    const [loadedPage, setLoadedPage] = useState(0);
    const [totalPages, setTotalPages] = useState(0);
    const [error, setError] = useState<string | null>(null);
    const [retryCount, setRetryCount] = useState(0);

    const loadMoreRef = useRef<HTMLButtonElement>(null);

    const isLoading = !error && loadedPage !== page;
    const hasMore = loadedPage < totalPages;

    // biome-ignore lint/correctness/useExhaustiveDependencies: retryCount triggers a new request when retrying.
    useEffect(() => {
        const controller = new AbortController();

        const loadComics = async () => {
            try {
                const response = await comicService.fetchPublishedComics(
                    page,
                    PAGE_SIZE,
                    authorId,
                    controller.signal,
                );

                if (controller.signal.aborted) return;

                setComics((previous) => {
                    const combined =
                        page === 1
                            ? response.data
                            : [...previous, ...response.data];

                    return Array.from(
                        new Map(
                            combined.map((comic) => [comic._id, comic]),
                        ).values(),
                    );
                });

                setTotalPages(response.pagination.totalPages);
                setLoadedPage(page);
                if (page === 1) {
                    onAvailabilityChange?.(
                        response.data.length > 0 ? "available" : "empty",
                    );
                }
            } catch {
                if (!controller.signal.aborted) {
                    setError("Unable to load comics. Please try again.");

                    if (page === 1) {
                        onAvailabilityChange?.("error");
                    }
                }
            }
        };

        void loadComics();

        return () => controller.abort();
    }, [page, authorId, retryCount, onAvailabilityChange]);

    useEffect(() => {
        const target = loadMoreRef.current;

        if (
            !autoLoad ||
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
                    setPage((current) =>
                        current === loadedPage ? current + 1 : current,
                    );
                }
            },
            { rootMargin: "250px" },
        );

        observer.observe(target);

        return () => observer.disconnect();
    }, [loadedPage, hasMore, isLoading, error, autoLoad]);

    return (
        <div>
            <div className="columns-1 sm:columns-2 lg:columns-3 gap-6">
                {comics.map((comic) => (
                    <div
                        key={comic._id}
                        className="break-inside-avoid inline-block w-full mb-6"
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
                <div className="text-center py-10" role="alert">
                    <p className="text-red-600 mb-4">{error}</p>

                    <button
                        type="button"
                        className="border border-nique-blue text-nique-blue px-4 py-2"
                        onClick={() => {
                            setError(null);
                            setRetryCount((previous) => previous + 1);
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
                        onClick={() =>
                            setPage((current) =>
                                current === loadedPage ? current + 1 : current,
                            )
                        }
                    >
                        Load More
                    </button>
                </div>
            )}
        </div>
    );
}
