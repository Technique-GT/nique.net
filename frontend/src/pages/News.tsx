import FeaturedStory from "../components/FeaturedStory";
import JustInBlock from "../components/JustIn";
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
 * Selects unique News articles and renders the section-specific content.
 *
 * @param articles - News articles eligible for display.
 * @returns The main content, sidebar and displayed article IDs.
 */
const renderNewsContent = (articles: ArticleDocument[]) => {
    const orderedNews = orderFeaturedArticles(articles);
    const usedIds = new Set<string>();

    const [featured] = takeUniqueArticles(orderedNews, usedIds, 1);

    const fiveDaysInMilliseconds = 5 * 24 * 60 * 60 * 1000;
    const now = Date.now();

    /** Articles published within the last five days, eligible for Just In. */
    const justInCandidates = orderedNews.filter((article) => {
        if (!article.publishedAt) return false;

        const published = new Date(article.publishedAt).getTime();
        const age = now - published;

        return age >= 0 && age <= fiveDaysInMilliseconds;
    });

    const [justIn] = takeUniqueArticles(
        [
            ...justInCandidates.filter((article) => article.isSticky),
            ...justInCandidates.filter((article) => article.isFeatured),
            ...justInCandidates,
        ],
        usedIds,
        1,
    );

    const theInstituteNews = takeUniqueArticles(
        filterBySubcategory(articles, "the institute"),
        usedIds,
        8,
    );

    const cityStateNews = takeUniqueArticles(
        filterBySubcategory(articles, "city & state"),
        usedIds,
        8,
    );

    const scienceResearchNews = takeUniqueArticles(
        filterBySubcategory(articles, "science & research"),
        usedIds,
        6,
    );

    const sideNewsArticles = takeUniqueArticles(orderedNews, usedIds, 5);

    return {
        main: (
            <>
                {/* Main */}
                <div className="flex flex-col gap-4 h-[80vh]">
                    {justIn && <JustInBlock article={justIn} />}
                    {featured && (
                        <FeaturedStory article={featured} priority={true} />
                    )}
                </div>

                <StandardSubcategories
                    first={{
                        title: "The Institute",
                        articles: theInstituteNews,
                    }}
                    second={{
                        title: "City & State",
                        articles: cityStateNews,
                    }}
                    third={{
                        title: "Science & Research",
                        articles: scienceResearchNews,
                    }}
                />
            </>
        ),
        sidebar: (
            <>
                <hr className="lg:mt-15" />

                {sideNewsArticles.length > 0 && (
                    <SideArticle
                        articles={sideNewsArticles}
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
 * Renders the News section using the shared section page.
 *
 * @returns The News section page.
 */
function News() {
    return (
        <SectionPage
            category={Categories.NEWS}
            missingCategoryMessage="News category not found."
            renderContent={renderNewsContent}
        />
    );
}

export default News;
