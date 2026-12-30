import ArticleBlock from "../components/ArticleBlock";
import InstaEmbed from "../components/InstaEmbed";
import SectionPage, { FeaturedArticleGrid } from "../components/SectionPage";
import SideArticle from "../components/SideArticle";
import SmallArticle from "../components/SmallArticle";
import type { ArticleDocument } from "../types/article";
import { Categories } from "../types/categories";
import {
    filterBySubcategory,
    orderFeaturedArticles,
    sortByPublishedDesc,
    takeUniqueArticles,
} from "../utils/articlePresentation";

/**
 * Selects unique Sports articles and renders the section content.
 *
 * @param articles - Sports articles eligible for display.
 * @returns The main content, sidebar and displayed article IDs.
 */
const renderSportsContent = (articles: ArticleDocument[]) => {
    const usedIds = new Set<string>();

    const recentSportsArticles = takeUniqueArticles(
        orderFeaturedArticles(articles),
        usedIds,
        5,
    );

    const techSports = takeUniqueArticles(
        filterBySubcategory(articles, "jackets"),
        usedIds,
        8,
    );

    const atlSports = takeUniqueArticles(
        filterBySubcategory(articles, "atlanta"),
        usedIds,
        6,
    );

    const sideSportsArticles = takeUniqueArticles(
        [...articles].sort(sortByPublishedDesc),
        usedIds,
        5,
    );

    return {
        main: (
            <>
                <FeaturedArticleGrid articles={recentSportsArticles} />

                <hr className="my-3" />

                {/* Subcategories */}
                <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                    Jackets
                </h4>

                <div className="grid grid-cols-1 lg:grid-cols-[48%_auto] gap-4">
                    <div className="w-full">
                        {techSports.length > 0 && (
                            <SmallArticle
                                articles={techSports.slice(0, 4)}
                                direction="left"
                            />
                        )}
                    </div>

                    <div className="grid gap-4 grid-cols-1 sm:grid-cols-2">
                        {techSports.slice(4, 8).map((article) => (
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
                    Atlanta
                </h4>

                <div className="grid gap-4 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3">
                    {atlSports.map((article) => (
                        <ArticleBlock
                            key={article._id || article.slug}
                            article={article}
                            height="180px"
                        />
                    ))}
                </div>
            </>
        ),
        sidebar: (
            <>
                <InstaEmbed username="gt_nique" />

                {sideSportsArticles.length > 0 && (
                    <SideArticle articles={sideSportsArticles} width="28%" />
                )}
            </>
        ),
        excludedArticleIds: [...usedIds],
    };
};

/**
 * Renders the Sports section using the shared section page.
 *
 * @returns The Sports section page.
 */
function Sports() {
    return (
        <SectionPage
            category={Categories.SPORTS}
            missingCategoryMessage="Sports category not found."
            mainClassName="w-full min-h-screen"
            renderContent={renderSportsContent}
        />
    );
}

export default Sports;
