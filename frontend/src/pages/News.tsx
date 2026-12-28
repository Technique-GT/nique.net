import { useEffect, useState } from "react";
import ArticleBlock from "../components/ArticleBlock";
import FeaturedStory from "../components/FeaturedStory";
import InfiniteScrollModule from "../components/InfiniteScrollModule";
// import MockAd from '../assets/mock_advertisement.jpg';
import JustInBlock from "../components/JustIn";
// import VerticalAd from '../components/VerticalAd';
import Navbar from "../components/Navbar";
import SideArticle from "../components/SideArticle";
import SmallArticle from "../components/SmallArticle";
import Spinner from "../components/Spinner";
import articleService from "../services/articleService";
import type { ArticleDocument, Category } from "../types/article";
import { Categories } from "../types/categories";
import {
    getArticleId,
    getArticleTimestamp,
    takeUniqueArticles,
    hasArticleImage,
} from "../utils/articlePresentation";

const processNewsArticles = (articles: ArticleDocument[]) => {
    const allNewsArticles = articles.filter(hasArticleImage);
    const sortByPublishedDesc = (a: ArticleDocument, b: ArticleDocument) =>
        getArticleTimestamp(b) - getArticleTimestamp(a);

    const stickyPosts = allNewsArticles
        .filter((article) => article.isSticky)
        .sort(sortByPublishedDesc);
    const featuredPosts = allNewsArticles
        .filter((article) => article.isFeatured)
        .sort(sortByPublishedDesc);
    const nonStickyPosts = allNewsArticles
        .filter((article) => !article.isSticky)
        .sort(sortByPublishedDesc);
    const orderedNews = [...stickyPosts, ...nonStickyPosts];

    // Set Featured article first before JustIn
    const featured =
        featuredPosts[0] ?? stickyPosts[0] ?? orderedNews[0] ?? null;
    const featuredId = featured ? getArticleId(featured) : null;
    const justIn =
        stickyPosts.find((a) => getArticleId(a) !== featuredId) ??
        featuredPosts.find((a) => getArticleId(a) !== featuredId) ??
        orderedNews.find((a) => getArticleId(a) !== featuredId) ??
        null;
    const recentSelection = [justIn, featured].filter(
        Boolean,
    ) as ArticleDocument[];
    const usedIds = new Set(recentSelection.map(getArticleId));

    const filterBySubcategory = (
        articles: ArticleDocument[],
        subcategory: string,
    ) =>
        articles
            .filter((article) => {
                if (
                    article.subcategoryId &&
                    typeof article.subcategoryId === "object"
                ) {
                    return (
                        article.subcategoryId.name?.toLowerCase() ===
                        subcategory.toLowerCase()
                    );
                }
                return false;
            })
            .sort(sortByPublishedDesc);

    return {
        recentNews: recentSelection,
        theInstituteNews: takeUniqueArticles(
            filterBySubcategory(allNewsArticles, "the institute"),
            usedIds,
            8,
        ),
        cityStateNews: takeUniqueArticles(
            filterBySubcategory(allNewsArticles, "city & state"),
            usedIds,
            8,
        ),
        scienceResearchNews: takeUniqueArticles(
            filterBySubcategory(allNewsArticles, "science & research"),
            usedIds,
            6,
        ),
        sideNewsArticles: takeUniqueArticles(orderedNews, usedIds, 5),
    };
};

function News() {
    const [isLoading, setIsLoading] = useState<boolean>(true);
    const [recentNews, setRecentNews] = useState<ArticleDocument[]>([]);
    const [sideNewsArticles, setSideNewsArticles] = useState<ArticleDocument[]>(
        [],
    );
    const [theInstituteNews, setTheInstituteNews] = useState<ArticleDocument[]>(
        [],
    );
    const [cityStateNews, setCityStateNews] = useState<ArticleDocument[]>([]);
    const [scienceResearchNews, setScienceResearchNews] = useState<
        ArticleDocument[]
    >([]);
    const [error, setError] = useState<string | null>(null);
    const [newsCategoryId, setNewsCategoryId] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        const controller = new AbortController();

        const loadArticles = async () => {
            setIsLoading(true);
            setError(null);

            try {
                const categories = await articleService.fetchCategories(
                    50,
                    controller.signal,
                );

                const newsCategory = categories.find(
                    (category: Category) =>
                        category.name?.toLowerCase() ===
                        Categories.NEWS.toLowerCase(),
                );
                const categoryId =
                    typeof newsCategory?._id === "string"
                        ? newsCategory._id
                        : null;
                setNewsCategoryId(categoryId);

                if (!categoryId) {
                    if (!isMounted) return;
                    setSideNewsArticles([]);
                    setError("News category not found.");
                    return;
                }

                const newsResponse =
                    await articleService.fetchArticlesByCategory(
                        categoryId,
                        { page: 1, limit: 100 },
                        controller.signal,
                    );

                const allNewsArticles = Array.isArray(newsResponse)
                    ? newsResponse
                    : newsResponse.data;

                if (!isMounted) {
                    return;
                }

                const processed = processNewsArticles(allNewsArticles);
                setRecentNews(processed.recentNews);
                setSideNewsArticles(processed.sideNewsArticles);
                setTheInstituteNews(processed.theInstituteNews);
                setCityStateNews(processed.cityStateNews);
                setScienceResearchNews(processed.scienceResearchNews);
            } catch {
                if (!isMounted) {
                    return;
                }
                setError("Unable to load articles. Please try again later.");
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };

        loadArticles();

        return () => {
            isMounted = false;
            controller.abort();
        };
    }, []);

    if (isLoading) {
        return (
            <div className="flex justify-center items-center h-screen">
                <Spinner />
            </div>
        );
    }

    if (error) {
        return (
            <>
                <Navbar />
                <div className="flex justify-center items-center h-screen">
                    <p className="text-center text-lg text-red-600">{error}</p>
                </div>
            </>
        );
    }

    return (
        <>
            <Navbar />
            <div className="max-w-[95%] lg:max-w-[80%] m-auto p-5 grid grid-cols-1 md:grid-cols-[auto_30%] lg:grid-cols-[auto_25%] gap-5">
                <div>
                    {/* Main */}
                    <div className="flex flex-col gap-4 h-[80vh]">
                        {recentNews[0] && (
                            <JustInBlock article={recentNews[0]} />
                        )}
                        {recentNews[1] && (
                            <FeaturedStory
                                article={recentNews[1]}
                                priority={true}
                            />
                        )}
                    </div>

                    <hr className="my-3" />

                    {/* Subcategories */}
                    <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                        The Institute
                    </h4>
                    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="col-span-2">
                            {theInstituteNews[0] && (
                                <ArticleBlock
                                    article={theInstituteNews[0]}
                                    height="460px"
                                />
                            )}
                        </div>
                        <div className="grid col-span-2 gap-4">
                            {theInstituteNews[1] && (
                                <ArticleBlock
                                    article={theInstituteNews[1]}
                                    height="222px"
                                />
                            )}
                            {theInstituteNews[2] && (
                                <ArticleBlock
                                    article={theInstituteNews[2]}
                                    height="222px"
                                />
                            )}
                            <div className="col-span-2">
                                {theInstituteNews[3] && (
                                    <ArticleBlock
                                        article={theInstituteNews[3]}
                                        height="222px"
                                    />
                                )}
                            </div>
                        </div>
                        <div className="col-span-2">
                            {(() => {
                                const articles = theInstituteNews.slice(4, 6);
                                return articles.length ? (
                                    <SmallArticle
                                        articles={articles}
                                        direction="left"
                                    />
                                ) : null;
                            })()}
                        </div>
                        <hr className="block lg:hidden col-span-2" />
                        <div className="col-span-2">
                            {(() => {
                                const articles = theInstituteNews.slice(6, 8);
                                return articles.length ? (
                                    <SmallArticle
                                        articles={articles}
                                        direction="left"
                                    />
                                ) : null;
                            })()}
                        </div>
                    </div>

                    <hr className="my-3" />

                    <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                        City & State
                    </h4>
                    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                        <div className="grid grid-cols-2 gap-4 col-span-2">
                            {cityStateNews.slice(0, 4).map((article) => (
                                <ArticleBlock
                                    key={article._id || article.slug}
                                    article={article}
                                    height="222px"
                                />
                            ))}
                        </div>
                        <div className="grid col-span-2 gap-4">
                            <hr />
                            {(() => {
                                const articles = cityStateNews.slice(4, 8);
                                return articles.length ? (
                                    <SideArticle
                                        articles={articles}
                                        aspectRatio={"aspect-3/2"}
                                    />
                                ) : null;
                            })()}
                        </div>
                    </div>

                    <hr className="my-3" />

                    <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                        Science & Research
                    </h4>
                    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                        {scienceResearchNews.slice(0, 6).map((article) => (
                            <ArticleBlock
                                key={article._id || article.slug}
                                article={article}
                                height="230px"
                            />
                        ))}
                    </div>

                    <InfiniteScrollModule
                        categoryId={newsCategoryId ?? undefined}
                        excludedArticleIds={[
                            ...recentNews,
                            ...theInstituteNews,
                            ...cityStateNews,
                            ...scienceResearchNews,
                            ...sideNewsArticles,
                        ].map(getArticleId)}
                    />
                </div>

                <div className="flex flex-col gap-4">
                    <hr className="lg:mt-15" />
                    {(() => {
                        const articles = sideNewsArticles.slice(0, 5);
                        return articles.length ? (
                            <SideArticle
                                articles={articles}
                                width="80px"
                                hasDesc={true}
                            />
                        ) : null;
                    })()}
                    {/* <VerticalAd ad={MockAd} /> */}
                </div>
            </div>
        </>
    );
}

export default News;
