import FeaturedStory from "../components/FeaturedStory";
import SectionPage, { StandardSubcategories } from "../components/SectionPage";
import SideArticle from "../components/SideArticle";
import type { ArticleDocument } from "../types/article";
import { Categories } from "../types/categories";
import {
    filterBySubcategory,
    orderFeaturedArticles,
    takeUniqueArticles,
} from "../utils/articlePresentation";

/**
 * Selects unique Life articles and renders the section-specific content.
 *
 * @param articles - Life articles eligible for display.
 * @returns The main content, sidebar and displayed article IDs.
 */
const renderLifeContent = (articles: ArticleDocument[]) => {
    const orderedLife = orderFeaturedArticles(articles);
    const usedIds = new Set<string>();

    const [featured] = takeUniqueArticles(orderedLife, usedIds, 1);

    const events = takeUniqueArticles(
        filterBySubcategory(articles, "events"),
        usedIds,
        8,
    );

    const rsos = takeUniqueArticles(
        filterBySubcategory(articles, "rsos"),
        usedIds,
        8,
    );

    const featuresArticles = takeUniqueArticles(
        filterBySubcategory(articles, "student features"),
        usedIds,
        6,
    );

    const sideLifeArticles = takeUniqueArticles(orderedLife, usedIds, 5);

    return {
        main: (
            <>
                <div className="flex flex-col gap-4 h-[80vh]">
                    {featured && (
                        <FeaturedStory article={featured} priority={true} />
                    )}
                </div>

                <StandardSubcategories
                    first={{
                        title: "Events",
                        articles: events,
                    }}
                    second={{
                        title: "RSOs",
                        articles: rsos,
                    }}
                    third={{
                        title: "Features",
                        articles: featuresArticles,
                    }}
                />
            </>
        ),
        sidebar: (
            <>
                <hr />

                {sideLifeArticles.length > 0 && (
                    <SideArticle
                        articles={sideLifeArticles}
                        width="80px"
                        hasDesc={true}
                    />
                )}
            </>
        ),
        excludedArticleIds: [...usedIds],
    };
};

/**
 * Renders the Life section using the shared section page.
 *
 * @returns The Life section page.
 */
function Life() {
    return (
        <SectionPage
            category={Categories.LIFE}
            missingCategoryMessage="Life category not found."
            renderContent={renderLifeContent}
        />
    );
}

export default Life;
