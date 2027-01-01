import { env } from "@nique/shared/publicEnv";
import { Send } from "lucide-react";
import { ContentTable } from "@/features/content/content-library/ContentTable";
import type { Comic } from "@/services/comics";

interface ComicTableProps {
    comics: Comic[];
    loading?: boolean;
    isAdmin: boolean;
    currentUserId?: string;
    busyComicId: string | null;
    onQuickPublish: (comic: Comic) => void;
    onEdit: (comic: Comic) => void;
    onDelete: (comic: Comic) => void;
}

/**
 * Configures the shared content table with comic-specific
 * actions and permissions.
 */
export function ComicTable({
    comics,
    loading,
    isAdmin,
    currentUserId,
    busyComicId,
    onQuickPublish,
    onEdit,
    onDelete,
}: ComicTableProps) {
    return (
        <ContentTable
            items={comics}
            contentName="comic"
            loading={loading}
            isAdmin={isAdmin}
            getRow={(comic) => {
                const isOwner =
                    !!currentUserId && comic.ownerId === currentUserId;

                const canEdit = isAdmin || (isOwner && !comic.published);

                const busy = busyComicId !== null;

                return {
                    authors: comic.authors.map((author) => ({
                        id: author.authorId?._id ?? `unknown-${author.order}`,
                        name: author.authorId?.name || "Unknown",
                    })),
                    status: comic.published ? "published" : "draft",
                    publicUrl:
                        comic.published && comic.slug
                            ? `${env.VITE_PUBLIC_URL.replace(/\/+$/, "")}/comics/${encodeURIComponent(comic.slug)}`
                            : undefined,
                    busy,
                    onEdit: canEdit && !busy ? () => onEdit(comic) : undefined,
                    onDelete:
                        canEdit && !busy ? () => onDelete(comic) : undefined,
                    actions: [
                        {
                            label: comic.published ? "Unpublish" : "Publish",
                            icon: Send,
                            onClick: () => onQuickPublish(comic),
                            busy: busyComicId === comic._id,
                            active: comic.published,
                            activeClassName:
                                "text-green-600 hover:text-green-700 hover:bg-green-50",
                        },
                    ],
                };
            }}
        />
    );
}
