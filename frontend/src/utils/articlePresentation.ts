import type { ArticleDocument, User } from "../types/article";
import { withMediaSessionRevalidation } from "./mediaUrl";

const stripHtml = (value: string) =>
    value
        .replace(/<[^>]*>/g, " ")
        .replace(/\s+/g, " ")
        .trim();

export const getArticleId = (article: ArticleDocument) =>
    article._id || article.slug || "";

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
