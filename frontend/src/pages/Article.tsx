import DOMPurify from "dompurify";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import ArticleBlock from "../components/ArticleBlock";
import ContentComments from "../components/ContentComments";
import ContentHeader from "../components/ContentHeader";
import Navbar from "../components/Navbar";
import Seo from "../components/Seo";
import Spinner from "../components/Spinner";
import articleService from "../services/articleService";
import type { ArticleDocument } from "../types/article";
import {
    getArticleDescription,
    getArticleLink,
    getYoutubeEmbedUrl,
    getYoutubeThumbnailUrl,
} from "../utils/articlePresentation";
import { getContentAuthorEntries } from "../utils/contentPresentation";
import { withMediaSessionRevalidation } from "../utils/mediaUrl";

export default function Article() {
    const { id, slug, category } = useParams();
    const navigate = useNavigate();
    const normalizedId = useMemo(() => {
        if (slug) return undefined; // prefer slug if available
        if (!id) return undefined;
        return /^[a-f0-9]{24}:\d+$/i.test(id) ? id.split(":")[0] : id;
    }, [id, slug]);

    const [isLoading, setIsLoading] = useState(true);
    const [article, setArticle] = useState<ArticleDocument | null>(null);
    const [relatedArticles, setRelatedArticles] = useState<ArticleDocument[]>(
        [],
    );
    const lastTrackedArticleId = useRef<string | null>(null);

    useEffect(() => {
        if (!normalizedId && !slug) return;

        const controller = new AbortController();
        const load = async () => {
            try {
                setIsLoading(true);
                setArticle(null);
                setRelatedArticles([]);
                let fetchedArticle: ArticleDocument;

                if (slug) {
                    fetchedArticle = await articleService.fetchArticleBySlug(
                        slug,
                        controller.signal,
                    );
                } else if (normalizedId) {
                    fetchedArticle = await articleService.fetchArticleById(
                        normalizedId,
                        controller.signal,
                    );
                } else {
                    return;
                }

                // Canonicalize the URL when an article moves categories. The backend
                // resolves article detail by slug, so the path segment itself is not authoritative.
                if (slug) {
                    const canonicalLink = getArticleLink(fetchedArticle);
                    const fetchedCategorySlug =
                        fetchedArticle.categoryId &&
                        typeof fetchedArticle.categoryId === "object"
                            ? fetchedArticle.categoryId.slug
                            : undefined;

                    if (
                        canonicalLink &&
                        fetchedCategorySlug &&
                        category !== fetchedCategorySlug
                    ) {
                        navigate(canonicalLink, { replace: true });
                    }
                }

                setArticle(fetchedArticle);

                // backend uses categoryId (populated object), not categories[]
                const categoryId = fetchedArticle.categoryId?._id;

                if (categoryId) {
                    try {
                        const relatedArticlesResult =
                            await articleService.fetchArticlesByCategory(
                                categoryId,
                                4,
                                controller.signal,
                            );
                        const relatedArticles = Array.isArray(
                            relatedArticlesResult,
                        )
                            ? relatedArticlesResult
                            : relatedArticlesResult.data;

                        const fetchedArticleId = fetchedArticle._id || "";

                        const filteredRelated = relatedArticles.filter(
                            (item) => item._id !== fetchedArticleId,
                        );
                        setRelatedArticles(filteredRelated);
                    } catch (relatedErr) {
                        console.warn(
                            "Unable to load related articles",
                            relatedErr,
                        );
                        setRelatedArticles([]);
                    }
                } else {
                    setRelatedArticles([]);
                }
            } catch (err) {
                if (
                    (err as { name?: string; code?: string })?.name ===
                        "CanceledError" ||
                    (err as { code?: string })?.code === "ERR_CANCELED"
                ) {
                    return;
                }
                console.error("Failed to load article", err);
                setArticle(null);
                setRelatedArticles([]);
            } finally {
                if (!controller.signal.aborted) {
                    setIsLoading(false);
                }
            }
        };

        load();

        return () => controller.abort();
    }, [category, navigate, normalizedId, slug]);

    // biome-ignore lint/correctness/useExhaustiveDependencies: Scroll to top when navigating to a different article.
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [normalizedId, slug]);

    useEffect(() => {
        const articleId = article?._id;
        if (!articleId) return;
        if (lastTrackedArticleId.current === articleId) return;

        const sessionKey = `viewed:${articleId}`;
        if (
            typeof window !== "undefined" &&
            window.sessionStorage.getItem(sessionKey)
        ) {
            lastTrackedArticleId.current = articleId;
            return;
        }

        lastTrackedArticleId.current = articleId;

        articleService
            .recordArticleView(articleId)
            .then(() => {
                if (typeof window !== "undefined") {
                    window.sessionStorage.setItem(sessionKey, "1");
                }
            })
            .catch((error) => {
                console.warn("Failed to record article view", error);
                lastTrackedArticleId.current = null;
            });
    }, [article?._id]);

    const articleContent =
        typeof article?.content === "string" ? article.content : null;

    const sanitizedContent = useMemo(() => {
        if (!articleContent) return "";
        return DOMPurify.sanitize(articleContent);
    }, [articleContent]);

    const featuredMediaNonce = useMemo(
        () =>
            `${article?._id ?? "no-article"}-${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
        [article?._id],
    );

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Spinner />
            </div>
        );
    }

    if (!article) {
        return (
            <>
                <Navbar />
                <div className="flex justify-center items-center h-screen">
                    <p className="text-lg text-nique-blue">
                        Article not found.
                    </p>
                </div>
            </>
        );
    }

    const authorEntries = getContentAuthorEntries(article);
    const authorNames = authorEntries.map((author) => author.name);

    // backend uses tagIds, not tags
    const tagsDisplay = article.tagIds
        ?.map((tag) => tag.name)
        .filter(Boolean)
        .join(" • ");
    const featuredVideo = getYoutubeEmbedUrl(article.youtubeVideoId);
    const featuredMedia =
        !featuredVideo &&
        article.featuredMediaUrl &&
        typeof article.featuredMediaUrl === "string"
            ? withMediaSessionRevalidation(
                  article.featuredMediaUrl,
                  featuredMediaNonce,
              )
            : null;
    const articleDescription = getArticleDescription(article).slice(0, 160);
    const canonicalPath = getArticleLink(article);
    const articleImage =
        article.featuredMediaUrl && typeof article.featuredMediaUrl === "string"
            ? article.featuredMediaUrl
            : (getYoutubeThumbnailUrl(article.youtubeVideoId) ?? undefined);
    const toIsoOrUndefined = (value: Date | string | null | undefined) => {
        if (!value) return undefined;
        const date = new Date(value);
        if (Number.isNaN(date.getTime())) return undefined;
        return date.toISOString();
    };
    const publishedTimeIso = toIsoOrUndefined(article.publishedAt);
    const modifiedTimeIso = toIsoOrUndefined(article.updatedAt);
    const articleJsonLd = {
        "@context": "https://schema.org",
        "@type": "NewsArticle",
        headline: article.title,
        description: articleDescription,
        image: articleImage ? [articleImage] : undefined,
        datePublished: publishedTimeIso,
        dateModified: modifiedTimeIso,
        mainEntityOfPage: canonicalPath,
        author: authorNames.length
            ? authorNames.map((name) => ({ "@type": "Person", name }))
            : [{ "@type": "Organization", name: "Technique" }],
        publisher: {
            "@type": "Organization",
            name: "Technique",
            url: "https://nique.net",
        },
    };

    return (
        <>
            <Seo
                title={article.title}
                description={articleDescription}
                canonicalPath={canonicalPath}
                image={articleImage}
                type="article"
                structuredData={articleJsonLd}
            />
            <Navbar />
            <div className="max-w-6xl mx-auto p-6 space-y-6">
                {/* Title */}
                <ContentHeader
                    title={article.title}
                    authors={authorEntries}
                    publishedAt={article.publishedAt}
                    category={article.categoryId?.name}
                    tags={tagsDisplay}
                />

                {/* YouTube videos take precedence over the optional card image. */}
                {(featuredVideo || featuredMedia) && (
                    <figure className="my-3 max-w-3xl w-full mx-auto text-sm">
                        {featuredVideo ? (
                            <div className="aspect-video w-full overflow-hidden rounded-md">
                                <iframe
                                    className="h-full w-full"
                                    src={featuredVideo}
                                    title={`${article.title} - YouTube video`}
                                    loading="lazy"
                                    referrerPolicy="strict-origin-when-cross-origin"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                                    allowFullScreen
                                />
                            </div>
                        ) : (
                            (() => {
                                const rawUrl = article.featuredMediaUrl;
                                if (!rawUrl || typeof rawUrl !== "string")
                                    return null;

                                const variants = [400, 800, 1600].flatMap(
                                    (width) => [
                                        {
                                            width,
                                            format: "avif",
                                            url: rawUrl.replace(
                                                /master_[^/]+/,
                                                `variants/${width}w.avif`,
                                            ),
                                        },
                                        {
                                            width,
                                            format: "webp",
                                            url: rawUrl.replace(
                                                /master_[^/]+/,
                                                `variants/${width}w.webp`,
                                            ),
                                        },
                                    ],
                                );

                                const validatedMasterUrl =
                                    withMediaSessionRevalidation(
                                        rawUrl,
                                        featuredMediaNonce,
                                    );

                                return (
                                    <picture>
                                        <source
                                            srcSet={variants
                                                .filter(
                                                    (v) => v.format === "avif",
                                                )
                                                .map(
                                                    (v) =>
                                                        `${withMediaSessionRevalidation(v.url, featuredMediaNonce)} ${v.width}w`,
                                                )
                                                .join(", ")}
                                            type="image/avif"
                                        />
                                        <source
                                            srcSet={variants
                                                .filter(
                                                    (v) => v.format === "webp",
                                                )
                                                .map(
                                                    (v) =>
                                                        `${withMediaSessionRevalidation(v.url, featuredMediaNonce)} ${v.width}w`,
                                                )
                                                .join(", ")}
                                            type="image/webp"
                                        />
                                        <img
                                            className="w-full aspect-3/2 object-cover rounded-md"
                                            src={validatedMasterUrl}
                                            loading="lazy"
                                            alt={article.title}
                                        />
                                    </picture>
                                );
                            })()
                        )}
                        {!featuredVideo && article.imageCaption && (
                            <figcaption className="w-full text-xs text-nique-blue mt-2">
                                {article.imageCaption}
                            </figcaption>
                        )}
                    </figure>
                )}

                {/* Article Content */}
                <section className="prose prose-lg max-w-3xl mx-auto text-nique-blue article-body">
                    {sanitizedContent ? (
                        <article
                            // biome-ignore lint/security/noDangerouslySetInnerHtml: Article HTML is sanitized using DOMPurify before rendering.
                            dangerouslySetInnerHTML={{
                                __html: sanitizedContent,
                            }}
                        />
                    ) : null}
                </section>

                {/* Comments */}
                <ContentComments
                    key={article._id}
                    contentId={article._id}
                    allowComments={Boolean(article.allowComments)}
                />

                {/* Related Articles - fetches 4 published articles from the same category */}
                {relatedArticles.length > 0 && (
                    <section className="space-y-4">
                        <h2 className="text-2xl font-bold text-nique-blue">
                            Related Articles
                        </h2>
                        <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                            {relatedArticles.map((related) => (
                                <ArticleBlock
                                    key={related._id || related.slug}
                                    article={related}
                                    height="230px"
                                />
                            ))}
                        </div>
                    </section>
                )}
            </div>
        </>
    );
}
