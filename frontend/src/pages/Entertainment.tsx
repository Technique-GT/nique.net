import { useEffect, useState } from "react";
import ArticleBlock from "../components/ArticleBlock";
import SectionPage, { FeaturedArticleGrid } from "../components/SectionPage";
import SideArticle from "../components/SideArticle";
import SmallArticle from "../components/SmallArticle";
import spotifyService from "../services/spotifyService";
import type { ArticleDocument } from "../types/article";
import { Categories } from "../types/categories";
import {
    filterBySubcategory,
    orderFeaturedArticles,
    sortByPublishedDesc,
    takeUniqueArticles,
} from "../utils/articlePresentation";
import { toSpotifyEmbedUrl } from "../utils/spotify";

/**
 * Selects unique Entertainment articles and renders the section content.
 *
 * @param articles - Entertainment articles eligible for display.
 * @param activePlaylistEmbedUrl - URL of the active Spotify playlist.
 * @returns The main content, sidebar and displayed article IDs.
 */
const renderEntertainmentContent = (
    articles: ArticleDocument[],
    activePlaylistEmbedUrl: string | null,
) => {
    const usedIds = new Set<string>();

    const recentEntertainment = takeUniqueArticles(
        orderFeaturedArticles(articles),
        usedIds,
        5,
    );

    const music = takeUniqueArticles(
        filterBySubcategory(articles, "music"),
        usedIds,
        5,
    );

    const filmtv = takeUniqueArticles(
        filterBySubcategory(articles, "film & tv"),
        usedIds,
        4,
    );

    const artsTheater = takeUniqueArticles(
        filterBySubcategory(articles, "arts & theater"),
        usedIds,
        4,
    );

    const entertainmentArticles = takeUniqueArticles(
        [...articles].sort(sortByPublishedDesc),
        usedIds,
        5,
    );

    return {
        main: (
            <>
                <FeaturedArticleGrid articles={recentEntertainment} />

                <hr className="my-3" />

                {/* Subcategories */}
                <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                    Music
                </h4>

                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                    <div className="lg:col-span-2 sm:col-span-2">
                        {music[0] && (
                            <ArticleBlock article={music[0]} height="400px" />
                        )}
                    </div>

                    <div className="grid gap-4 grid-cols-2 lg:col-span-2">
                        {music.slice(1, 5).map((article) => (
                            <ArticleBlock
                                key={article._id || article.slug}
                                article={article}
                                height="190px"
                            />
                        ))}
                    </div>
                </div>

                <hr className="my-3" />

                <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                    Film & TV
                </h4>

                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                    {filmtv.map((article) => (
                        <ArticleBlock
                            key={article._id || article.slug}
                            article={article}
                            height="230px"
                        />
                    ))}
                </div>

                <hr className="my-3" />

                <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                    Arts & Theater
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 items-start">
                    {artsTheater.length > 0 && (
                        <SmallArticle
                            articles={artsTheater.slice(0, 2)}
                            direction="left"
                        />
                    )}

                    {artsTheater.length > 2 && (
                        <SmallArticle
                            articles={artsTheater.slice(2, 4)}
                            direction="left"
                        />
                    )}
                </div>
            </>
        ),
        sidebar: (
            <>
                {activePlaylistEmbedUrl && (
                    <iframe
                        className="rounded-md w-full h-137.5"
                        src={activePlaylistEmbedUrl}
                        allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
                        loading="lazy"
                        title="Active Spotify playlist"
                    />
                )}

                {entertainmentArticles.length > 0 && (
                    <SideArticle articles={entertainmentArticles} width="28%" />
                )}
            </>
        ),
        excludedArticleIds: [...usedIds],
    };
};

/**
 * Renders the Entertainment section and retrieves its active Spotify playlist.
 *
 * @returns The Entertainment section page.
 */
function Entertainment() {
    const [activePlaylistEmbedUrl, setActivePlaylistEmbedUrl] = useState<
        string | null
    >(null);

    useEffect(() => {
        const controller = new AbortController();

        /**
         * Retrieves the active playlist and converts its URL for embedding.
         */
        const loadActivePlaylist = async () => {
            try {
                const playlist = await spotifyService.fetchActivePlaylist(
                    controller.signal,
                );

                if (controller.signal.aborted) return;

                setActivePlaylistEmbedUrl(
                    playlist ? toSpotifyEmbedUrl(playlist.spotifyUrl) : null,
                );
            } catch {
                if (controller.signal.aborted) return;

                setActivePlaylistEmbedUrl(null);
            }
        };

        loadActivePlaylist();

        return () => {
            controller.abort();
        };
    }, []);

    return (
        <SectionPage
            category={Categories.ENTERTAINMENT}
            missingCategoryMessage="Entertainment category not found."
            mainClassName="w-full"
            renderContent={(articles) =>
                renderEntertainmentContent(articles, activePlaylistEmbedUrl)
            }
        />
    );
}

export default Entertainment;
