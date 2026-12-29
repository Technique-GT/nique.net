import { useQuery } from "@tanstack/react-query";
import { useParams } from "@tanstack/react-router";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { Main } from "@/components/layout/main";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { useUsers } from "@/hooks/use-queries";
import { getAdminComicById } from "@/services/comics";
import { useAuthStore } from "@/stores/authStore";
import ComicForm from "./ComicForm";

/**
 * Loads staff and comic data for the comic creation or editing page.
 */
export default function ComicCreation() {
    const { comicId } = useParams({ strict: false }) as {
        comicId?: string;
    };

    const { user: me } = useAuthStore((state) => state.auth);
    const isEditMode = Boolean(comicId);

    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

    const {
        data: usersData,
        isLoading: usersLoading,
        isError: usersError,
    } = useUsers({ limit: 1000 });

    const {
        data: initialComic,
        isLoading: comicLoading,
        isError: comicError,
    } = useQuery({
        queryKey: ["admin-comic", me?.id, comicId],
        queryFn: () => getAdminComicById(comicId || ""),
        enabled: Boolean(comicId && me?.id),
    });

    const title = isEditMode ? "Edit Comic" : "Create New Comic";

    const subtitle = !isEditMode
        ? "Draft or publish a new comic"
        : lastSavedAt
          ? `Saved ${formatDistanceToNow(lastSavedAt, {
                addSuffix: true,
            })}`
          : "";

    if (usersError || comicError) {
        return (
            <Main>
                <PageHeader
                    title={title}
                    description="Failed to load form data"
                />

                <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-md">
                    <p>Unable to load comic information.</p>

                    <Button
                        variant="outline"
                        className="mt-2"
                        onClick={() => window.location.reload()}
                    >
                        Retry
                    </Button>
                </div>
            </Main>
        );
    }

    if (
        usersLoading ||
        comicLoading ||
        !me?.id ||
        (isEditMode && !initialComic)
    ) {
        return (
            <Main>
                <PageHeader title={title} description="Loading form data..." />

                <div className="border rounded-lg p-6">
                    <div className="flex items-center justify-center h-32">
                        <div className="text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-2" />

                            <p className="text-muted-foreground">
                                Loading form data...
                            </p>
                        </div>
                    </div>
                </div>
            </Main>
        );
    }

    const authors = (usersData ?? [])
        .filter((user) => user._id !== me.id)
        .map((user) => ({
            _id: user._id,
            name: user.name || "Unknown",
            isAdmin: !!user.isAdmin,
        }));

    authors.unshift({
        _id: me.id,
        name: me.name || "Unknown",
        isAdmin: !!me.isAdmin,
    });

    return (
        <Main>
            <PageHeader title={title} description={subtitle} />

            <ComicForm
                key={`${me.id}:${comicId || "new"}`}
                authors={authors}
                initialComic={initialComic}
                currentUserId={me.id}
                isAdmin={!!me.isAdmin}
                onLastSavedChange={setLastSavedAt}
            />
        </Main>
    );
}
