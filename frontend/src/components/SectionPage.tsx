import { type ReactNode, useEffect, useState } from "react";
import articleService from "../services/articleService";
import type { ArticleDocument, Category } from "../types/article";
import { hasArticleImage } from "../utils/articlePresentation";
import ArticleBlock from "./ArticleBlock";
import FeaturedStory from "./FeaturedStory";
import InfiniteScrollModule from "./InfiniteScrollModule";
import Navbar from "./Navbar";
import SideArticle from "./SideArticle";
import SmallArticle from "./SmallArticle";
import Spinner from "./Spinner";

/**
 * Content and displayed article IDs provided by an individual section.
 */
interface SectionContent {
    /** Content displayed in the main column. */
    main: ReactNode;

    /** Content displayed in the sidebar. */
    sidebar: ReactNode;

    /** IDs of displayed articles to exclude from infinite scroll. */
    excludedArticleIds: string[];
}

/**
 * Configuration for a newspaper section page.
 */
interface SectionPageProps {
    /** Category name used to retrieve articles. */
    category: string;

    /** Error message displayed when the category cannot be found. */
    missingCategoryMessage: string;

    /** Determines the content displayed within the section. */
    renderContent: (articles: ArticleDocument[]) => SectionContent;

    /** Optional styling for the main column. */
    mainClassName?: string;
}

/**
 * Renders the shared structure of a newspaper section page.
 *
 * Handles article retrieval, loading and error states, page layout,
 * navigation, and infinite scrolling.
 *
 * @param props - Configuration and content for the section.
 * @returns The rendered section page.
 */
function SectionPage({
    category,
    missingCategoryMessage,
    renderContent,
    mainClassName,
}: SectionPageProps) {
    const [isLoading, setIsLoading] = useState(true);
    const [articles, setArticles] = useState<ArticleDocument[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [categoryId, setCategoryId] = useState<string | null>(null);

    useEffect(() => {
        let isMounted = true;
        const controller = new AbortController();

        /**
         * Retrieves the category and its initial collection of articles.
         */
        const loadArticles = async () => {
            setIsLoading(true);
            setError(null);

            try {
                const categories = await articleService.fetchCategories(
                    50,
                    controller.signal,
                );

                if (!isMounted) return;

                const sectionCategory = categories.find(
                    (item: Category) =>
                        item.name?.toLowerCase() === category.toLowerCase(),
                );

                if (!sectionCategory?._id) {
                    setError(missingCategoryMessage);
                    return;
                }

                setCategoryId(sectionCategory._id);

                const response = await articleService.fetchArticlesByCategory(
                    sectionCategory._id,
                    { page: 1, limit: 100 },
                    controller.signal,
                );

                if (!isMounted) return;

                const allArticles = Array.isArray(response)
                    ? response
                    : response.data;

                setArticles(allArticles.filter(hasArticleImage));
            } catch {
                if (!isMounted) return;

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
    }, [category, missingCategoryMessage]);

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

    const { main, sidebar, excludedArticleIds } = renderContent(articles);

    return (
        <>
            <Navbar />

            <div className="max-w-[95%] lg:max-w-[80%] m-auto p-5 grid grid-cols-1 md:grid-cols-[auto_30%] lg:grid-cols-[auto_25%] gap-5">
                <div className={mainClassName}>
                    {main}

                    <InfiniteScrollModule
                        categoryId={categoryId ?? undefined}
                        excludedArticleIds={excludedArticleIds}
                    />
                </div>

                <div className="flex flex-col gap-4">{sidebar}</div>
            </div>
        </>
    );
}

/**
 * Title and articles belonging to a section's subcategory.
 */
interface SubcategoryContent {
    /** Heading displayed above the articles. */
    title: string;

    /** Unique articles selected for the subcategory. */
    articles: ArticleDocument[];
}

/**
 * Configuration for the subcategory layouts shared by News and Life.
 */
interface StandardSubcategoriesProps {
    /** First subcategory with mixed-size article cards. */
    first: SubcategoryContent;

    /** Second subcategory with article cards and side articles. */
    second: SubcategoryContent;

    /** Third subcategory with a uniform article grid. */
    third: SubcategoryContent;
}

/**
 * Renders the three subcategory layouts shared by News and Life.
 *
 * @param props - Subcategory titles and selected articles.
 * @returns The rendered subcategory layouts.
 */
export function StandardSubcategories({
    first,
    second,
    third,
}: StandardSubcategoriesProps) {
    return (
        <>
            <hr className="my-3" />

            <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                {first.title}
            </h4>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                <div className="col-span-2">
                    {first.articles[0] && (
                        <ArticleBlock
                            article={first.articles[0]}
                            height="460px"
                        />
                    )}
                </div>

                <div className="grid col-span-2 gap-4">
                    {first.articles.slice(1, 3).map((article) => (
                        <ArticleBlock
                            key={article._id || article.slug}
                            article={article}
                            height="222px"
                        />
                    ))}

                    <div className="col-span-2">
                        {first.articles[3] && (
                            <ArticleBlock
                                article={first.articles[3]}
                                height="222px"
                            />
                        )}
                    </div>
                </div>

                <div className="col-span-2">
                    {first.articles.length > 4 && (
                        <SmallArticle
                            articles={first.articles.slice(4, 6)}
                            direction="left"
                        />
                    )}
                </div>

                <hr className="block lg:hidden col-span-2" />

                <div className="col-span-2">
                    {first.articles.length > 6 && (
                        <SmallArticle
                            articles={first.articles.slice(6, 8)}
                            direction="left"
                        />
                    )}
                </div>
            </div>

            <hr className="my-3" />

            <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                {second.title}
            </h4>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-4">
                <div className="grid grid-cols-2 gap-4 col-span-2">
                    {second.articles.slice(0, 4).map((article) => (
                        <ArticleBlock
                            key={article._id || article.slug}
                            article={article}
                            height="222px"
                        />
                    ))}
                </div>

                <div className="grid col-span-2 gap-4">
                    <hr />
                    {second.articles.length > 4 && (
                        <SideArticle
                            articles={second.articles.slice(4, 8)}
                            aspectRatio="aspect-3/2"
                        />
                    )}
                </div>
            </div>

            <hr className="my-3" />

            <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                {third.title}
            </h4>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                {third.articles.slice(0, 6).map((article) => (
                    <ArticleBlock
                        key={article._id || article.slug}
                        article={article}
                        height="230px"
                    />
                ))}
            </div>
        </>
    );
}

/**
 * Articles displayed in the five-story featured layout.
 */
interface FeaturedArticleGridProps {
    /** Ordered articles to display in the grid. */
    articles: ArticleDocument[];
}

/**
 * Renders one large featured story alongside four smaller article cards.
 * Shared by the Entertainment and Sports sections.
 *
 * @param props - Articles selected for the featured layout.
 * @returns The rendered featured article grid.
 */
export function FeaturedArticleGrid({ articles }: FeaturedArticleGridProps) {
    return (
        <div className="grid gap-5 grid-cols-1 lg:grid-cols-[auto_35%] lg:grid-rows-4 w-full h-[80vh]">
            <div className="flex flex-col gap-4 lg:row-span-4">
                {articles[0] && (
                    <FeaturedStory article={articles[0]} height="100%" />
                )}
            </div>

            <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 lg:grid-rows-4 lg:row-span-4 h-full">
                {articles.slice(1, 5).map((article) => (
                    <ArticleBlock
                        key={article._id || article.slug}
                        article={article}
                        height="100%"
                    />
                ))}
            </div>
        </div>
    );
}

export default SectionPage;
