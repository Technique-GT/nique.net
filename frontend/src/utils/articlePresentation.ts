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

export const getArticleAuthorName = (article: ArticleDocument) => {
    const primary = article.authors?.[0];
    if (!primary) return "Technique Staff";
    const authorId = primary.authorId;
    if (authorId && typeof authorId === "object") {
        const user = authorId as User;
        if (user.name) return user.name;
    }
    if (typeof authorId === "string" && authorId.trim()) {
        return authorId;
    }
    return "Technique Staff";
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

export const getArticleImage = (article: ArticleDocument) => {
    const media = article.featuredMediaUrl;
    if (media && typeof media === "string") {
        return withMediaSessionRevalidation(media);
    }
    return getYoutubeThumbnailUrl(article.youtubeVideoId);
};

export const getArticleTimestamp = (article: ArticleDocument) => {
    const raw = article.publishedAt ?? article.createdAt ?? 0;
    const date = new Date(raw);
    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
};
