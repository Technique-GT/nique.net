import type { ArticleDocument, User } from "../types/article";
import { withMediaSessionRevalidation } from "./mediaUrl";

const stripHtml = (value: string) =>
    value
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

export const getArticleId = (article: ArticleDocument) =>
    article._id || article.slug || "";

/**
 * Selects articles that have not already been displayed on the page.
 * Adds the selected article IDs to the used IDs set to prevent duplicates across different sections of the page.
 *
 * @param articles - The articles to select from.
 * @param usedIds - Set of article IDs that have already been displayed.
 * @param limit - Maximum number of articles to return.
 * @returns An array of unique articles, up to the specified limit.
 */
export const takeUniqueArticles = (
    articles: ArticleDocument[],
    usedIds: Set<string>,
    limit = Infinity,
) => {
    const selected: ArticleDocument[] = [];

    for (const article of articles) {
        if (selected.length >= limit) break;

        const id = getArticleId(article);

        if (!id || usedIds.has(id)) continue;

        usedIds.add(id);
        selected.push(article);
    }

    return selected;
};

export const getArticleLink = (article: ArticleDocument) => {
    const categorySlug =
        article.categoryId && typeof article.categoryId === "object"
            ? article.categoryId.slug
            : "";
    if (categorySlug && article.slug) {
        return `/${categorySlug}/${article.slug}`;
    }
    return `/${getArticleId(article)}`;
};

/**
 * Retrieves all author names for an article in their assigned order.
 * Defaults to "Technique Staff" if no valid author names are found.
 *
 * @param article - The article containing the author information.
 * @returns An ordered array of author names.
 */
export const getArticleAuthorNames = (article: ArticleDocument) => {
    const names = [...(article.authors ?? [])]
        .sort((a, b) => a.order - b.order)
        .flatMap((author) => {
            const authorId = author.authorId;

            if (authorId && typeof authorId === "object") {
                const user = authorId as User;
                if (user.name) return [user.name];
            }

            if (typeof authorId === "string" && authorId.trim()) {
                return [authorId];
            }

            return [];
        });

    return names.length > 0 ? names : ["Technique Staff"];
};

export const getArticleCategoryName = (article: ArticleDocument) =>
    article.categoryId && typeof article.categoryId === "object"
        ? article.categoryId.name
        : "";

export const getArticleDescription = (article: ArticleDocument) => {
    const raw = article.content || "";
    return stripHtml(raw);
};

export const getYoutubeThumbnailUrl = (videoId?: string | null) =>
    videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId)
        ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
        : null;

export const getYoutubeEmbedUrl = (videoId?: string | null) =>
    videoId && /^[A-Za-z0-9_-]{11}$/.test(videoId)
        ? `https://www.youtube-nocookie.com/embed/${videoId}`
        : null;

const getArticleMediaUrl = (article: ArticleDocument) => {
    const media = (
        article as ArticleDocument & {
            featuredMedia?: string | { url?: string } | null;
        }
    ).featuredMedia;

    const url = typeof media === "string" ? media : media?.url;

    return url?.trim() || article.featuredMediaUrl?.trim() || null;
};

export const getArticleImage = (article: ArticleDocument) => {
    const media = getArticleMediaUrl(article);
    if (media) {
        return withMediaSessionRevalidation(media);
    }
    return getYoutubeThumbnailUrl(article.youtubeVideoId);
};

export const hasArticleImage = (article: ArticleDocument) =>
    Boolean(getArticleImage(article));

export const getArticleTimestamp = (article: ArticleDocument) => {
    const raw = article.publishedAt ?? article.createdAt ?? 0;
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};

/**
 * Compares articles by publication date, newest first.
 *
 * @param a - The first article.
 * @param b - The second article.
 * @returns The difference between the article timestamps.
 */
export const sortByPublishedDesc = (a: ArticleDocument, b: ArticleDocument) =>
    getArticleTimestamp(b) - getArticleTimestamp(a);

/**
 * Retrieves articles belonging to a specific subcategory,
 * ordered from newest to oldest.
 *
 * @param articles - The articles to filter.
 * @param subcategory - The desired subcategory name.
 * @returns The matching articles in publication order.
 */
export const filterBySubcategory = (
    articles: ArticleDocument[],
    subcategory: string,
) =>
    articles
        .filter(
            (article) =>
                article.subcategoryId &&
                typeof article.subcategoryId === "object" &&
                article.subcategoryId.name?.toLowerCase() ===
                    subcategory.toLowerCase(),
        )
        .sort(sortByPublishedDesc);

/**
 * Orders articles with the newest featured article first,
 * followed by pinned articles and then regular articles.
 *
 * @param articles - The articles to order.
 * @returns Articles ordered by feature status, pin status and date.
 */
export const orderFeaturedArticles = (articles: ArticleDocument[]) => {
    const stickyPosts = articles
        .filter((article) => article.isSticky)
        .sort(sortByPublishedDesc);

    const featuredPosts = articles
        .filter((article) => article.isFeatured)
        .sort(sortByPublishedDesc);

    const nonStickyPosts = articles
        .filter((article) => !article.isSticky)
        .sort(sortByPublishedDesc);

    const ordered = [...stickyPosts, ...nonStickyPosts];
    const featured = featuredPosts[0];

    if (!featured) return ordered;

    return [
        featured,
        ...ordered.filter(
            (article) => getArticleId(article) !== getArticleId(featured),
        ),
    ];
};
