import { useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { ContentLibrary } from "@/features/content/content-library/ContentLibrary";
import { DeleteContentDialog } from "@/features/content/content-library/DeleteContentDialog";
import { queryKeys } from "@/hooks/use-queries";
import { apiClient } from "@/lib/api-client";
import { getAdminArticleById } from "@/services/articles";
import { useAuthStore } from "@/stores/authStore";
import { ArticleTable } from "./ArticleTable";
import type { Article } from "./article";
import { useArticles } from "./useArticles";

type ArticleMutationResponse = {
    _id?: string;
    success?: boolean;
    message?: string;
};

type DeleteArticleResponse = {
    success?: boolean;
    message?: string;
};

export default function ArticleList() {
    const navigate = useNavigate();
    const queryClient = useQueryClient();
    const { user: me } = useAuthStore((state) => state.auth);
    const isAdmin = !!me?.isAdmin;
    const currentUserId = me?.id || null;

    // Use custom hook for article state management
    const {
        articles,
        filteredArticles,
        loading,
        searchTerm,
        setSearchTerm,
        statusFilter,
        handleStatusFilterChange,
        categoryFilter,
        setCategoryFilter,
        subcategoryFilter,
        setSubcategoryFilter,
        showFeatured,
        setShowFeatured,
        showSticky,
        setShowSticky,
        hideDrafts,
        setHideDrafts,
        message,
        setMessage,
        availableCategories,
        availableSubcategories,
        fetchArticles,
        getAuthorName,
        pagination,
        currentPage,
        handlePageChange,
        pageSize,
        handlePageSizeChange,
    } = useArticles();

    // Dialog states
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [currentArticle, setCurrentArticle] = useState<Article | null>(null);
    const [deletingArticle, setDeletingArticle] = useState(false);

    // Quick action states
    const [publishingArticle, setPublishingArticle] = useState<string | null>(
        null,
    );
    const [featuringArticle, setFeaturingArticle] = useState<string | null>(
        null,
    );
    const [stickingArticle, setStickingArticle] = useState<string | null>(null);

    // Quick action handlers
    const handleQuickPublish = async (article: Article) => {
        if (!isAdmin) {
            toast.error("Only admins can publish/unpublish");
            return;
        }

        setPublishingArticle(article._id);
        try {
            const newIsPublished = !article.isPublished;

            const result = await apiClient.patch<
                unknown,
                ArticleMutationResponse
            >(`/admin/articles/${article._id}/status`, {
                status: newIsPublished ? "published" : "draft",
                isFeatured: newIsPublished ? article.isFeatured : false,
                isSticky: newIsPublished ? article.isSticky : false,
            });

            // result is { success: true, message: ... } because it has no data?
            // Actually updateArticleStatus return { success: true, message: ..., data: article }?
            // Check backend: updateArticleStatus returns { success: true, message, data }
            // So apiClient returns data (article object).
            // So checking result.success will fail.

            // Wait, let's just check if it returns an object or success.
            // If unwrapped, it's the article object.
            // If it failed, it threw error or returned something else.

            if (result && (result._id || result.success)) {
                setMessage({
                    type: "success",
                    text: `Article ${newIsPublished ? "published" : "unpublished"} successfully!`,
                });
                fetchArticles();
            } else {
                setMessage({
                    type: "error",
                    text: result?.message || "Failed to update article status",
                });
            }
        } catch (_error) {
            setMessage({
                type: "error",
                text:
                    "Network error. Please try again. " +
                    (_error as Error).message,
            });
        } finally {
            setPublishingArticle(null);
        }
    };

    const handleQuickFeature = async (article: Article) => {
        if (!isAdmin) {
            toast.error("Only admins can feature/unfeature");
            return;
        }

        if (article.status !== "published") {
            setMessage({
                type: "error",
                text: "Only published articles can be featured",
            });
            return;
        }

        setFeaturingArticle(article._id);
        try {
            const result = await apiClient.patch<
                unknown,
                ArticleMutationResponse
            >(`/admin/articles/${article._id}/featured`);

            // toggleFeatured returns { success: true, message, data: article }
            if (result && (result._id || result.success)) {
                setMessage({
                    type: "success",
                    text: `Article ${!article.isFeatured ? "featured" : "unfeatured"} successfully!`,
                });
                fetchArticles();
            } else {
                setMessage({
                    type: "error",
                    text: result?.message || "Failed to update featured status",
                });
            }
        } catch (_error) {
            setMessage({
                type: "error",
                text: "Network error. Please try again.",
            });
        } finally {
            setFeaturingArticle(null);
        }
    };

    const handleQuickSticky = async (article: Article) => {
        if (!isAdmin) {
            toast.error("Only admins can pin/unpin");
            return;
        }

        if (article.status !== "published") {
            setMessage({
                type: "error",
                text: "Only published articles can be pinned",
            });
            return;
        }

        setStickingArticle(article._id);
        try {
            const result = await apiClient.patch<
                unknown,
                ArticleMutationResponse
            >(`/admin/articles/${article._id}/sticky`);

            // toggleSticky returns { success: true, message, data: article }
            if (result && (result._id || result.success)) {
                setMessage({
                    type: "success",
                    text: `Article ${!article.isSticky ? "pinned" : "unpinned"} successfully!`,
                });
                fetchArticles();
            } else {
                setMessage({
                    type: "error",
                    text: result?.message || "Failed to update sticky status",
                });
            }
        } catch (_error) {
            setMessage({
                type: "error",
                text: "Network error. Please try again.",
            });
        } finally {
            setStickingArticle(null);
        }
    };

    // Edit handlers - PREFETCH DATA THEN NAVIGATE TO EDIT PAGE
    const handleEdit = async (article: Article) => {
        // Prefetch the article data before navigating to avoid loading flicker
        await queryClient.prefetchQuery({
            queryKey: queryKeys.adminArticle(article._id),
            queryFn: () => getAdminArticleById(article._id),
        });

        navigate({
            to: "/articles/$articleId/edit",
            params: { articleId: article._id },
        });
    };

    // Delete handlers
    const handleDelete = (article: Article) => {
        setCurrentArticle(article);
        setDeleteDialogOpen(true);
    };

    const confirmDelete = async () => {
        if (!currentArticle || deletingArticle) return;

        setDeletingArticle(true);

        try {
            const result = await apiClient.delete<
                unknown,
                DeleteArticleResponse
            >(`/admin/articles/${currentArticle._id}`);

            // deleteArticle returns { success: true, message: ... }
            if (result?.success) {
                setMessage({
                    type: "success",
                    text: "Article deleted successfully!",
                });
                fetchArticles();
                setDeleteDialogOpen(false);
                setCurrentArticle(null);
            } else {
                setMessage({
                    type: "error",
                    text: result?.message || "Failed to delete article",
                });
            }
        } catch (_error) {
            setMessage({
                type: "error",
                text: "Network error. Please try again.",
            });
        } finally {
            setDeletingArticle(false);
        }
    };

    // Navigation
    const handleNewArticle = async () => {
        navigate({ to: "/articles/new" });
    };

    useEffect(() => {
        if (!message) return;

        if (message.type === "success") {
            toast.success(message.text);
        } else {
            toast.error(message.text);
        }

        setMessage(null);
    }, [message, setMessage]);

    return (
        <>
            <ContentLibrary
                title="Article Library"
                description="Browse, search, and manage your content collection"
                contentName="Article"
                cardTitle="Articles"
                isAdmin={isAdmin}
                onCreate={handleNewArticle}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                statusFilter={statusFilter}
                onStatusChange={handleStatusFilterChange}
                additionalStatuses={[
                    {
                        value: "in_review",
                        label: "In Review",
                    },
                    {
                        value: "changes_requested",
                        label: "Changes Requested",
                    },
                ]}
                additionalFilters={
                    <>
                        {/* Category Filter */}
                        <Select
                            value={categoryFilter}
                            onValueChange={setCategoryFilter}
                        >
                            <SelectTrigger className="w-full sm:w-40">
                                <SelectValue placeholder="Filter by category" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    All Categories
                                </SelectItem>
                                {availableCategories.map((category) => (
                                    <SelectItem
                                        key={category._id}
                                        value={category._id}
                                    >
                                        {category.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Subcategory Filter */}
                        <Select
                            value={subcategoryFilter}
                            onValueChange={setSubcategoryFilter}
                        >
                            <SelectTrigger className="w-full sm:w-40">
                                <SelectValue placeholder="Filter by subcategory" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="all">
                                    All Subcategories
                                </SelectItem>
                                {availableSubcategories.map((subcategory) => (
                                    <SelectItem
                                        key={subcategory._id}
                                        value={subcategory._id}
                                    >
                                        {subcategory.name}
                                    </SelectItem>
                                ))}
                            </SelectContent>
                        </Select>

                        {/* Featured Filter */}
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="show-featured"
                                checked={showFeatured}
                                onCheckedChange={(checked) =>
                                    setShowFeatured(Boolean(checked))
                                }
                            />
                            <Label htmlFor="show-featured">Featured</Label>
                        </div>

                        {/* Sticky Filter */}
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="show-sticky"
                                checked={showSticky}
                                onCheckedChange={(checked) =>
                                    setShowSticky(Boolean(checked))
                                }
                            />
                            <Label htmlFor="show-sticky">Sticky</Label>
                        </div>

                        {/* Draft Filter */}
                        <div className="flex items-center space-x-2">
                            <Checkbox
                                id="hide-drafts"
                                checked={hideDrafts}
                                onCheckedChange={(checked) =>
                                    setHideDrafts(Boolean(checked))
                                }
                            />
                            <Label htmlFor="hide-drafts">Hide Drafts</Label>
                        </div>
                    </>
                }
                pagination={pagination}
                currentPage={currentPage}
                pageSize={pageSize}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
            >
                <ArticleTable
                    articles={articles}
                    filteredArticles={filteredArticles}
                    loading={loading}
                    getAuthorName={getAuthorName}
                    publishingArticle={publishingArticle}
                    featuringArticle={featuringArticle}
                    stickingArticle={stickingArticle}
                    onQuickPublish={handleQuickPublish}
                    onQuickFeature={handleQuickFeature}
                    onQuickSticky={handleQuickSticky}
                    onEdit={handleEdit}
                    onDelete={handleDelete}
                    onNewArticle={handleNewArticle}
                    isAdmin={isAdmin}
                    currentUserId={currentUserId}
                />
            </ContentLibrary>

            <DeleteContentDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                contentName="article"
                title={currentArticle?.title}
                deleting={deletingArticle}
                onConfirm={confirmDelete}
            />
        </>
    );
}
