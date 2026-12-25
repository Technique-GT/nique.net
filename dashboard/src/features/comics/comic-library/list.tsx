import { useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { isAxiosError } from "axios";
import { Plus, RefreshCw, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Main } from "@/components/layout/main";
import { PageHeader } from "@/components/layout/page-header";
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import {
    type Comic,
    type ComicStatus,
    deleteAdminComic,
    updateAdminComicStatus,
} from "@/services/comics";
import { useAuthStore } from "@/stores/authStore";
import { ComicTable } from "./ComicTable";
import { useComics } from "./useComics";

/**
 * Displays the dashboard library for browsing and managing comics.
 *
 * @returns The Comics Library page.
 */
export default function ComicList() {
    const { user: me } = useAuthStore((state) => state.auth);
    const queryClient = useQueryClient();
    const [busyComicId, setBusyComicId] = useState<string | null>(null);
    const [comicToDelete, setComicToDelete] = useState<Comic | null>(null);
    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState<ComicStatus>("all");
    const [currentPage, setCurrentPage] = useState(1);

    const { data, isPending, isError, refetch } = useComics(
        {
            page: currentPage,
            limit: 20,
            search: searchTerm.trim() || undefined,
            status: statusFilter,
        },
        me?.id,
        !!me?.isAdmin,
    );

    const comics = data?.data ?? [];
    const totalPages = Math.max(1, data?.pagination.totalPages ?? 1);

    /** Refreshes library and editor data after a comic changes. */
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

    /** Publishes or unpublishes a comic directly from the library. */
    const handleQuickPublish = async (comic: Comic) => {
        if (!me?.isAdmin || busyComicId) return;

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

    /** Opens the confirmation dialog for an editable comic. */
    const handleDelete = (comic: Comic) => {
        const canDelete =
            me?.isAdmin || (me?.id === comic.ownerId && !comic.published);

        if (!canDelete || busyComicId) return;

        setComicToDelete(comic);
    };

    /** Deletes the selected comic after confirmation. */
    const confirmDelete = async () => {
        if (!comicToDelete || busyComicId) return;

        const canDelete =
            me?.isAdmin ||
            (me?.id === comicToDelete.ownerId && !comicToDelete.published);

        if (!canDelete) return;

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
        <Main>
            <PageHeader
                title="Comics Library"
                description="Browse, search, and manage your comics"
                actions={
                    <Button asChild>
                        <Link to="/comics/new">
                            <Plus className="w-4 h-4 mr-2" />
                            New Comic
                        </Link>
                    </Button>
                }
            />

            <Card>
                <CardHeader>
                    <CardTitle>Comics</CardTitle>
                </CardHeader>

                <CardContent>
                    <div className="flex flex-col gap-4 mb-6">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />

                            <Input
                                placeholder="Search comics by title or author..."
                                aria-label="Search comics"
                                value={searchTerm}
                                onChange={(e) => {
                                    setSearchTerm(e.target.value);
                                    setCurrentPage(1);
                                }}
                                className="pl-10"
                            />
                        </div>

                        <Select
                            value={statusFilter}
                            onValueChange={(value) => {
                                setStatusFilter(value as ComicStatus);
                                setCurrentPage(1);
                            }}
                        >
                            <SelectTrigger className="w-full sm:w-40">
                                <SelectValue placeholder="Filter by status" />
                            </SelectTrigger>

                            <SelectContent>
                                <SelectItem value="all">All Status</SelectItem>
                                <SelectItem value="published">
                                    Published
                                </SelectItem>
                                <SelectItem value="draft">Draft</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>

                    {isPending ? (
                        <div className="text-center py-12">
                            <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
                            <p>Loading comics...</p>
                        </div>
                    ) : isError ? (
                        <div className="text-center py-12">
                            <p>Failed to load comics.</p>
                            <Button
                                variant="outline"
                                className="mt-4"
                                onClick={() => refetch()}
                            >
                                Try again
                            </Button>
                        </div>
                    ) : (
                        <>
                            <ComicTable
                                comics={comics}
                                isAdmin={!!me?.isAdmin}
                                currentUserId={me?.id}
                                busyComicId={busyComicId}
                                onQuickPublish={handleQuickPublish}
                                onDelete={handleDelete}
                            />

                            <div className="flex items-center justify-between mt-4">
                                <p className="text-sm text-muted-foreground">
                                    {data?.pagination.total ?? 0} comics
                                </p>

                                <div className="flex items-center gap-2">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={currentPage <= 1}
                                        onClick={() =>
                                            setCurrentPage((page) => page - 1)
                                        }
                                    >
                                        Previous
                                    </Button>

                                    <span className="text-sm">
                                        {currentPage} of {totalPages}
                                    </span>

                                    <Button
                                        variant="outline"
                                        size="sm"
                                        disabled={currentPage >= totalPages}
                                        onClick={() =>
                                            setCurrentPage((page) => page + 1)
                                        }
                                    >
                                        Next
                                    </Button>
                                </div>
                            </div>
                        </>
                    )}
                </CardContent>
            </Card>
            <AlertDialog
                open={comicToDelete !== null}
                onOpenChange={(open) => {
                    if (!open && !busyComicId) {
                        setComicToDelete(null);
                    }
                }}
            >
                <AlertDialogContent>
                    <AlertDialogHeader>
                        <AlertDialogTitle>Delete Comic</AlertDialogTitle>

                        <AlertDialogDescription>
                            Are you sure you want to delete "
                            {comicToDelete?.title}"? This action cannot be
                            undone.
                        </AlertDialogDescription>
                    </AlertDialogHeader>

                    <AlertDialogFooter>
                        <AlertDialogCancel disabled={busyComicId !== null}>
                            Cancel
                        </AlertDialogCancel>

                        <AlertDialogAction
                            disabled={busyComicId !== null}
                            className="bg-destructive text-white hover:bg-destructive/90"
                            onClick={(event) => {
                                event.preventDefault();
                                void confirmDelete();
                            }}
                        >
                            {busyComicId ? "Deleting..." : "Delete"}
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </Main>
    );
}
