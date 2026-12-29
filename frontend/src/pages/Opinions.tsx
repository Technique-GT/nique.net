import ArticleBlock from "../components/ArticleBlock";
import FeaturedStory from "../components/FeaturedStory";
import SectionPage from "../components/SectionPage";
import SmallArticle from "../components/SmallArticle";
import type { ArticleDocument } from "../types/article";
import { Categories } from "../types/categories";
import {
    filterBySubcategory,
    orderFeaturedArticles,
    takeUniqueArticles,
} from "../utils/articlePresentation";

/**
 * Selects unique Opinions articles and renders the section content.
 *
 * @param articles - Opinions articles eligible for display.
 * @returns The main content, sidebar and displayed article IDs.
 */
const renderOpinionsContent = (articles: ArticleDocument[]) => {
    const usedIds = new Set<string>();

    const [featured] = takeUniqueArticles(
        orderFeaturedArticles(articles),
        usedIds,
        1,
    );

    const opEdArticles = takeUniqueArticles(
        filterBySubcategory(articles, "op ed"),
        usedIds,
        8,
    );

    const consensusArticles = takeUniqueArticles(
        filterBySubcategory(articles, "consensus"),
        usedIds,
        4,
    );

    const lettersArticles = takeUniqueArticles(
        filterBySubcategory(articles, "letters to the editor"),
        usedIds,
        10,
    );

    return {
        main: (
            <>
                <div className="grid gap-5 grid-cols-1 w-full h-[80vh]">
                    <div className="flex flex-col gap-4 order-first row-span-4">
                        {featured && (
                            <FeaturedStory article={featured} priority={true} />
                        )}
                    </div>
                </div>

                <hr className="my-3" />

                {/* Subcategories */}
                <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                    Op Ed
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                    {opEdArticles.map((article) => (
                        <ArticleBlock
                            key={article._id || article.slug}
                            article={article}
                            height="230px"
                        />
                    ))}
                </div>

                <hr className="my-3" />

                <h4 className="font-bold mb-2 text-2xl text-nique-blue">
                    Consensus
                </h4>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {consensusArticles.length > 0 && (
                        <SmallArticle
                            articles={consensusArticles.slice(0, 2)}
                            direction="left"
                        />
                    )}

                    {consensusArticles.length > 2 && (
                        <SmallArticle
                            articles={consensusArticles.slice(2, 4)}
                            direction="left"
                        />
                    )}
                </div>
            </>
        ),
        sidebar: (
            <>
                <h4 className="font-bold text-2xl text-nique-blue">
                    Letters to the Editor
                </h4>

                <hr />

                {lettersArticles.length > 0 && (
                    <SmallArticle
                        articles={lettersArticles}
                        direction="right"
                    />
                )}
            </>
        ),
        excludedArticleIds: [...usedIds],
    };
};

/**
 * Renders the Opinions section using the shared section page.
 *
 * @returns The Opinions section page.
 */
function Opinions() {
    return (
        <SectionPage
            category={Categories.OPINION}
            missingCategoryMessage="Opinion category not found."
            mainClassName="w-full min-h-screen"
            renderContent={renderOpinionsContent}
        />
    );
}

export default Opinions;
