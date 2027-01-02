import { useQuery } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { useState } from "react";
import { Main } from "@/components/layout/main";
import { PageHeader } from "@/components/layout/page-header";
import { Button } from "@/components/ui/button";
import { useUsers } from "@/hooks/use-queries";
import { getAdminComicById } from "@/services/comics";
import { useAuthStore } from "@/stores/authStore";
import ComicForm from "./ComicForm";

type ComicCreationProps = {
    comicId?: string;
    onCreated: (id: string) => void;
    onDeleted: () => void;
};

/**
 * Loads authors and existing comic data for the comic editor.
 * Supports both new drafts and editing existing comics.
 */
export default function ComicCreation({
    comicId,
    onCreated,
    onDeleted,
}: ComicCreationProps) {
    const { user: me } = useAuthStore((state) => state.auth);
    const isAdmin = !!me?.isAdmin;
    const isEditMode = Boolean(comicId);

    const [lastSavedAt, setLastSavedAt] = useState<Date | null>(null);

    const usersQuery = useUsers({ limit: 1000 });

    const comicQuery = useQuery({
        queryKey: ["admin-comic", me?.id, isAdmin, comicId],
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

    if (usersQuery.isError || comicQuery.isError) {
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
                        onClick={() => {
                            void usersQuery.refetch();

                            if (comicId) {
                                void comicQuery.refetch();
                            }
                        }}
                    >
                        Retry
                    </Button>
                </div>
            </Main>
        );
    }

    if (
        usersQuery.isLoading ||
        comicQuery.isLoading ||
        !me?.id ||
        (isEditMode && !comicQuery.data)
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

    const authors = (usersQuery.data ?? [])
        .filter((user) => user._id !== me.id)
        .map((user) => ({
            _id: user._id,
            name: user.name || "Unknown",
            isAdmin: !!user.isAdmin,
        }));

    authors.unshift({
        _id: me.id,
        name: me.name || "Unknown",
        isAdmin,
    });

    return (
        <Main>
            <PageHeader title={title} description={subtitle} />

            <ComicForm
                key={`${me.id}:${isAdmin}:${comicId || "new"}`}
                authors={authors}
                initialComic={comicQuery.data}
                currentUserId={me.id}
                isAdmin={isAdmin}
                onLastSavedChange={setLastSavedAt}
                onCreated={onCreated}
                onDeleted={onDeleted}
            />
        </Main>
    );
}
