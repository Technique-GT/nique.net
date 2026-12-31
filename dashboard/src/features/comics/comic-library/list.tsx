import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { ContentLibrary } from "@/features/content/content-library/ContentLibrary";
import { DeleteContentDialog } from "@/features/content/content-library/DeleteContentDialog";
import { useContentLibrary } from "@/features/content/content-library/useContentLibrary";
import {
    type Comic,
    type ComicStatus,
    deleteAdminComic,
    updateAdminComicStatus,
} from "@/services/comics";
import { useAuthStore } from "@/stores/authStore";
import { ComicTable } from "./ComicTable";
import { useComics } from "./useComics";

type ComicListProps = {
    onCreate: () => void;
    onEdit: (comic: Comic) => void;
};

/**
 * Displays the Comics Library using shared content components.
 * Handles comic-specific publishing, deletion and permissions.
 */
export default function ComicList({ onCreate, onEdit }: ComicListProps) {
    const { user: me } = useAuthStore((state) => state.auth);
    const isAdmin = !!me?.isAdmin;
    const queryClient = useQueryClient();

    const [busyComicId, setBusyComicId] = useState<string | null>(null);
    const [comicToDelete, setComicToDelete] = useState<Comic | null>(null);

    const {
        currentPage,
        setCurrentPage,
        pageSize,
        searchTerm,
        setSearchTerm,
        statusFilter,
        setStatusFilter,
        handlePageChange,
        handlePageSizeChange,
    } = useContentLibrary<ComicStatus>("all");

    const comicsQuery = useComics({
        page: currentPage,
        limit: pageSize,
        search: searchTerm.trim() || undefined,
        status: statusFilter,
    });

    const comics = comicsQuery.data?.data ?? [];
    const pagination = comicsQuery.data?.pagination;

    /** Checks whether the current user can edit or delete a comic. */
    const canManageComic = (comic: Comic) =>
        isAdmin || (!!me?.id && me.id === comic.ownerId && !comic.published);

    /** Refreshes cached library and editor data after a mutation. */
    const refreshComics = async () => {
        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: ["admin-comics"],
            }),
            queryClient.invalidateQueries({
                queryKey: ["admin-comic"],
            }),
        ]);
    };

    /** Publishes or unpublishes a comic from the library. */
    const handleQuickPublish = async (comic: Comic) => {
        if (!isAdmin || busyComicId) return;

        setBusyComicId(comic._id);

        try {
            await updateAdminComicStatus(comic._id, !comic.published);

            if (statusFilter !== "all") {
                setCurrentPage(1);
            }

            await refreshComics();

            toast.success(
                comic.published
                    ? "Comic unpublished successfully!"
                    : "Comic published successfully!",
            );
        } catch (error) {
            toast.error(
                isAxiosError<{ message?: string }>(error)
                    ? error.response?.data?.message ||
                          "Failed to update comic status."
                    : "Failed to update comic status.",
            );
        } finally {
            setBusyComicId(null);
        }
    };

    /** Opens the deletion dialog for an authorized comic. */
    const handleDelete = (comic: Comic) => {
        if (!canManageComic(comic) || busyComicId) return;

        setComicToDelete(comic);
    };

    /** Permanently deletes the selected comic after confirmation. */
    const confirmDelete = async () => {
        if (!comicToDelete || busyComicId || !canManageComic(comicToDelete)) {
            return;
        }

        setBusyComicId(comicToDelete._id);

        try {
            await deleteAdminComic(comicToDelete._id);

            setComicToDelete(null);
            setCurrentPage(1);

            await refreshComics();

            toast.success("Comic deleted successfully!");
        } catch (error) {
            toast.error(
                isAxiosError<{ message?: string }>(error)
                    ? error.response?.data?.message || "Failed to delete comic."
                    : "Failed to delete comic.",
            );
        } finally {
            setBusyComicId(null);
        }
    };

    return (
        <>
            <ContentLibrary
                title="Comics Library"
                description="Browse, search, and manage your comics"
                contentName="Comic"
                cardTitle="Comics"
                isAdmin={isAdmin}
                onCreate={onCreate}
                searchTerm={searchTerm}
                onSearchChange={setSearchTerm}
                statusFilter={statusFilter}
                onStatusChange={(value) => {
                    if (
                        value === "all" ||
                        value === "draft" ||
                        value === "published"
                    ) {
                        setStatusFilter(value);
                    }
                }}
                pagination={comicsQuery.isError ? undefined : pagination}
                currentPage={currentPage}
                pageSize={pageSize}
                onPageChange={handlePageChange}
                onPageSizeChange={handlePageSizeChange}
            >
                {comicsQuery.isError ? (
                    <div className="text-center py-12">
                        <p>Failed to load comics.</p>
                        <Button
                            variant="outline"
                            className="mt-4"
                            onClick={() => comicsQuery.refetch()}
                        >
                            Try again
                        </Button>
                    </div>
                ) : (
                    <ComicTable
                        comics={comics}
                        loading={comicsQuery.isPending}
                        isAdmin={isAdmin}
                        currentUserId={me?.id}
                        busyComicId={busyComicId}
                        onQuickPublish={handleQuickPublish}
                        onEdit={onEdit}
                        onDelete={handleDelete}
                    />
                )}
            </ContentLibrary>

            <DeleteContentDialog
                open={comicToDelete !== null}
                onOpenChange={(open) => {
                    if (!open) setComicToDelete(null);
                }}
                contentName="comic"
                title={comicToDelete?.title}
                deleting={
                    comicToDelete !== null && busyComicId === comicToDelete._id
                }
                onConfirm={confirmDelete}
            />
        </>
    );
}
