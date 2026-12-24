import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import articleService from "../services/articleService";
import type { ArticleDocument } from "../types/article";
import {
    getArticleCategoryName,
    getArticleLink,
    takeUniqueArticles,
} from "../utils/articlePresentation";

const PAGE_SIZE = 8;

interface InfiniteScrollModuleProps {
    categoryId?: string;
    startPage?: number;
    excludedArticleIds?: string[];
}

/**
 * Infinite scroll component using page-based pagination (aligned with backend /articles/feed).
 */
function InfiniteScrollModule({
    categoryId,
    startPage = 1,
    excludedArticleIds = [],
}: InfiniteScrollModuleProps) {
    const navigate = useNavigate();

    const sentinelRef = useRef<HTMLDivElement | null>(null);
    const [articles, setArticles] = useState<ArticleDocument[]>([]);
    const [page, setPage] = useState(startPage);
    const [totalPages, setTotalPages] = useState(1);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const hasMore = page < totalPages;

    const supportsIntersectionObserver = useMemo(
        () => typeof window !== "undefined" && "IntersectionObserver" in window,
        [],
    );

    // Reset when categoryId changes
    useEffect(() => {
        setArticles([]);
        setPage(startPage);
        setTotalPages(1);
        setError(null);
    }, [categoryId, startPage]);

    // Fetch articles when page changes
    useEffect(() => {
        let isCurrent = true;
        const controller = new AbortController();

        const fetchArticles = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const response = await articleService.fetchArticleFeed(
                    { page, categoryId, limit: PAGE_SIZE },
                    controller.signal,
                );

                if (!isCurrent) return;

                // On first page, replace; on subsequent pages, append
                const nextArticles = response.data || [];
                setArticles((prev) =>
                    page === startPage
                        ? nextArticles
                        : [...prev, ...nextArticles],
                );
                setTotalPages(response.pagination?.pages || 1);
            } catch (fetchError) {
                if (!isCurrent || controller.signal.aborted) return;

                const fallbackMessage =
                    fetchError instanceof Error
                        ? fetchError.message
                        : "Failed to load more articles.";
                setError(fallbackMessage);
            } finally {
                if (isCurrent) {
                    setIsLoading(false);
                }
            }
        };

        fetchArticles();

        return () => {
            isCurrent = false;
            controller.abort();
        };
    }, [page, categoryId, startPage]);

    const requestNextPage = useCallback(() => {
        if (isLoading || !hasMore) return;
        setPage((prev) => prev + 1);
    }, [hasMore, isLoading]);

    // IntersectionObserver to trigger next page
    useEffect(() => {
        if (!supportsIntersectionObserver) return;

        const sentinel = sentinelRef.current;
        if (!sentinel) return;

        const observer = new IntersectionObserver(
            (entries) => {
                const entry = entries[0];
                if (entry?.isIntersecting) {
                    requestNextPage();
                }
            },
            { rootMargin: "400px 0px 0px 0px" },
        );

        observer.observe(sentinel);

        return () => {
            observer.disconnect();
        };
    }, [requestNextPage, supportsIntersectionObserver]);

    const renderArticle = (article: ArticleDocument) => {
        const link = getArticleLink(article);
        const category = getArticleCategoryName(article);
        return (
            <article
                key={article._id || article.slug}
                className="rounded-lg border border-slate-200 bg-white p-3 shadow-sm transition hover:shadow-md cursor-pointer"
                onClick={() => navigate(link)}
            >
                <p className="text-xs uppercase tracking-wide text-slate-400">
                    {(() => {
                        const rawDate =
                            article.publishedAt ??
                            article.createdAt ??
                            Date.now();
                        return new Date(rawDate).toLocaleDateString();
                    })()} &#8226; {category}
                </p>
                <h3 className="mt-1 text-xl font-semibold text-nique-blue">
                    {article.title}
                </h3>
            </article>
        );
    };

    const visibleArticles = takeUniqueArticles(
        articles,
        new Set(excludedArticleIds),
    );

    // Don't render anything if no articles and not loading
    if (visibleArticles.length === 0 && !hasMore && !isLoading && !error) {
        return null;
    }

    return (
        <div className="space-y-6">
            <hr className="my-4" />
            <div className="grid gap-4 md:grid-cols-2">
                {visibleArticles.map(renderArticle)}
            </div>

            {error && (
                <div
                    className="rounded-md border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                    role="alert"
                >
                    {error}
                </div>
            )}

            <div
                ref={sentinelRef}
                aria-hidden="true"
                className="flex w-full justify-center py-4"
            >
                {isLoading ? (
                    <span className="text-sm text-slate-500">
                        Loading more stories…
                    </span>
                ) : hasMore ? (
                    <span className="text-sm text-slate-400">
                        Keep scrolling for more
                    </span>
                ) : visibleArticles.length > 0 ? (
                    <span className="text-sm text-slate-400">
                        You've reached the end
                    </span>
                ) : null}
            </div>

            {!supportsIntersectionObserver && hasMore && (
                <div className="flex justify-center">
                    <button
                        type="button"
                        onClick={requestNextPage}
                        disabled={isLoading}
                        className="rounded-full border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                        {isLoading ? "Loading…" : "Load more"}
                    </button>
                </div>
            )}
        </div>
    );
}

export default InfiniteScrollModule;
