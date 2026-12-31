import { env } from "@nique/shared/publicEnv";
import { Pin, Send, Star } from "lucide-react";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { ContentTable } from "@/features/content/content-library/ContentTable";
import type { Article, PopulatedAuthor } from "./article";

interface ArticleTableProps {
    articles: Article[];
    filteredArticles: Article[];
    loading: boolean;
    getAuthorName: (author: PopulatedAuthor) => string;
    publishingArticle: string | null;
    featuringArticle: string | null;
    stickingArticle: string | null;
    onQuickPublish: (article: Article) => void;
    onQuickFeature: (article: Article) => void;
    onQuickSticky: (article: Article) => void;
    onEdit: (article: Article) => void;
    onDelete: (article: Article) => void;
    onNewArticle: () => void;
    isAdmin: boolean;
    currentUserId: string | null;
}

/** Displays indicators for featured and pinned articles. */
function ArticleIndicators({ article }: { article: Article }) {
    return (
        <>
            {article.isFeatured && (
                <Tooltip>
                    <TooltipTrigger>
                        <Star className="w-4 h-4 text-yellow-500 fill-yellow-500 shrink-0" />
                    </TooltipTrigger>
                    <TooltipContent>Featured</TooltipContent>
                </Tooltip>
            )}
            {article.isSticky && (
                <Tooltip>
                    <TooltipTrigger>
                        <Pin className="w-4 h-4 text-blue-500 fill-blue-500 shrink-0" />
                    </TooltipTrigger>
                    <TooltipContent>Pinned</TooltipContent>
                </Tooltip>
            )}
        </>
    );
}

/**
 * Configures the shared content table with article-specific columns,
 * actions and permissions.
 */
export function ArticleTable({
    articles,
    filteredArticles,
    loading,
    getAuthorName,
    publishingArticle,
    featuringArticle,
    stickingArticle,
    onQuickPublish,
    onQuickFeature,
    onQuickSticky,
    onEdit,
    onDelete,
    onNewArticle,
    isAdmin,
    currentUserId,
}: ArticleTableProps) {
    return (
        <ContentTable
            items={filteredArticles}
            contentName="article"
            loading={loading}
            isAdmin={isAdmin}
            className="min-w-[800px]"
            onCreate={articles.length === 0 ? onNewArticle : undefined}
            beforeStatusColumns={[
                {
                    heading: "Category",
                    className: "hidden lg:table-cell",
                    render: (article) =>
                        article.category?.name || "Not Set",
                },
                {
                    heading: "Subcategory",
                    className: "hidden lg:table-cell",
                    render: (article) =>
                        article.subcategory?.name || "Not Set",
                },
            ]}
            afterDateColumns={[
                {
                    heading: "Views",
                    className: "hidden lg:table-cell",
                    render: (article) => article.views,
                },
            ]}
            getRow={(article) => {
                const isOwner =
                    !!currentUserId &&
                    article.ownerId === currentUserId;

                const isAuthor =
                    !!currentUserId &&
                    article.authors.some(
                        (author) => author._id === currentUserId,
                    );

                const canEdit = isAdmin || isOwner || isAuthor;
                const published = article.status === "published";

                return {
                    authors: article.authors
                    .filter((author) => author._id)
                    .map((author) => ({
                        id: author._id,
                        name: getAuthorName(author),
                    })),
                    status: article.reviewStatus || article.status,
                    titleExtras: (
                        <ArticleIndicators article={article} />
                    ),
                    publicUrl:
                        published && article.slug
                            ? `${env.VITE_PUBLIC_URL.replace(/\/+$/, "")}/articles/${encodeURIComponent(article.slug)}`
                            : undefined,
                    onEdit: canEdit
                        ? () => onEdit(article)
                        : undefined,
                    onDelete: canEdit
                        ? () => onDelete(article)
                        : undefined,
                    actions: [
                        {
                            label: published
                                ? "Unpublish"
                                : "Publish",
                            icon: Send,
                            onClick: () => onQuickPublish(article),
                            busy: publishingArticle === article._id,
                            active: published,
                            activeClassName:
                                "text-green-600 hover:text-green-700 hover:bg-green-50",
                        },
                        {
                            label: article.isFeatured
                                ? "Unfeature"
                                : "Feature",
                            icon: Star,
                            onClick: () => onQuickFeature(article),
                            busy: featuringArticle === article._id,
                            disabled: !published,
                            active: article.isFeatured,
                            filled: article.isFeatured,
                            activeClassName:
                                "text-yellow-600 hover:text-yellow-700 hover:bg-yellow-50",
                        },
                        {
                            label: article.isSticky
                                ? "Unpin"
                                : "Pin to top",
                            icon: Pin,
                            onClick: () => onQuickSticky(article),
                            busy: stickingArticle === article._id,
                            disabled: !published,
                            active: article.isSticky,
                            filled: article.isSticky,
                            activeClassName:
                                "text-blue-600 hover:text-blue-700 hover:bg-blue-50",
                        },
                    ],
                };
            }}
        />
    );
}