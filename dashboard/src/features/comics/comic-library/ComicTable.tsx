import { Link, useNavigate } from "@tanstack/react-router";
import {
    Edit,
    ExternalLink,
    MoreHorizontal,
    RefreshCw,
    Send,
    Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Tooltip,
    TooltipContent,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import type { Comic } from "@/services/comics";

interface ComicTableProps {
    comics: Comic[];
    isAdmin: boolean;
    currentUserId?: string;
    busyComicId: string | null;
    onQuickPublish: (comic: Comic) => void;
    onDelete: (comic: Comic) => void;
}

/** Formats a comic's date for display in the library. */
function formatComicDate(date?: string | null) {
    if (!date) return "—";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "—";

    return parsed.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
    });
}

/** Opens a published comic on the public Technique website. */
function handleViewOnTechnique(comic: Comic) {
    if (!comic.published || !comic.slug) return;

    const rawUrl =
        import.meta.env.VITE_FRONTEND_URL ||
        (import.meta.env.PROD ? "https://nique.net" : "http://localhost:5173");

    const baseUrl = rawUrl.replace(/\/+$/, "");

    window.open(
        `${baseUrl}/comics/${encodeURIComponent(comic.slug)}`,
        "_blank",
        "noopener,noreferrer",
    );
}

/** Displays comics and their management controls. */
export function ComicTable({
    comics,
    isAdmin,
    currentUserId,
    busyComicId,
    onQuickPublish,
    onDelete,
}: ComicTableProps) {
    const navigate = useNavigate();

    if (comics.length === 0) {
        return (
            <div className="text-center py-12 text-muted-foreground">
                No comics found matching your criteria
            </div>
        );
    }

    return (
        <div className="rounded-md border overflow-x-auto">
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead className="min-w-[200px]">Title</TableHead>
                        <TableHead>Authors</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="hidden sm:table-cell">
                            Created
                        </TableHead>
                        <TableHead className="hidden sm:table-cell">
                            Published
                        </TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>

                <TableBody>
                    {comics.map((comic) => {
                        const canEdit =
                            isAdmin ||
                            (comic.ownerId === currentUserId &&
                                !comic.published);

                        const isBusy = busyComicId !== null;
                        const isCurrentComicBusy = busyComicId === comic._id;

                        const publishLabel = comic.published
                            ? "Unpublish"
                            : "Publish";

                        return (
                            <TableRow key={comic._id}>
                                <TableCell className="font-medium">
                                    {canEdit ? (
                                        <Link
                                            to="/comics/$comicId/edit"
                                            params={{
                                                comicId: comic._id,
                                            }}
                                            className="hover:underline"
                                        >
                                            {comic.title}
                                        </Link>
                                    ) : (
                                        comic.title
                                    )}
                                </TableCell>

                                <TableCell>
                                    <div className="flex flex-wrap gap-1">
                                        {comic.authors.length > 0 ? (
                                            comic.authors.map((author) => (
                                                <Badge
                                                    key={author.order}
                                                    variant="outline"
                                                    className="text-xs"
                                                >
                                                    {author.authorId?.name ||
                                                        "Unknown"}
                                                </Badge>
                                            ))
                                        ) : (
                                            <span className="text-muted-foreground text-sm">
                                                Not assigned
                                            </span>
                                        )}
                                    </div>
                                </TableCell>

                                <TableCell>
                                    <Badge
                                        variant={
                                            comic.published
                                                ? "success"
                                                : "secondary"
                                        }
                                    >
                                        {comic.published
                                            ? "Published"
                                            : "Draft"}
                                    </Badge>
                                </TableCell>

                                <TableCell className="hidden sm:table-cell">
                                    {formatComicDate(comic.createdAt)}
                                </TableCell>

                                <TableCell className="hidden sm:table-cell">
                                    {formatComicDate(comic.publishedAt)}
                                </TableCell>

                                <TableCell>
                                    <div className="flex items-center justify-end gap-1">
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    onClick={() =>
                                                        onQuickPublish(comic)
                                                    }
                                                    disabled={
                                                        !isAdmin || isBusy
                                                    }
                                                    aria-label={publishLabel}
                                                    className={cn(
                                                        "h-8 w-8",
                                                        comic.published
                                                            ? "text-green-600 hover:text-green-700 hover:bg-green-50"
                                                            : "text-gray-500 hover:text-gray-700",
                                                    )}
                                                >
                                                    {isCurrentComicBusy ? (
                                                        <RefreshCw className="w-4 h-4 animate-spin" />
                                                    ) : (
                                                        <Send className="w-4 h-4" />
                                                    )}
                                                </Button>
                                            </TooltipTrigger>

                                            <TooltipContent>
                                                {publishLabel}
                                            </TooltipContent>
                                        </Tooltip>

                                        <DropdownMenu>
                                            <DropdownMenuTrigger asChild>
                                                <Button
                                                    type="button"
                                                    variant="ghost"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    disabled={isBusy}
                                                    aria-label="Comic actions"
                                                >
                                                    <MoreHorizontal className="w-4 h-4" />
                                                </Button>
                                            </DropdownMenuTrigger>

                                            <DropdownMenuContent align="end">
                                                <DropdownMenuLabel>
                                                    Actions
                                                </DropdownMenuLabel>

                                                <DropdownMenuItem
                                                    disabled={
                                                        !comic.published ||
                                                        !comic.slug
                                                    }
                                                    onClick={() =>
                                                        handleViewOnTechnique(
                                                            comic,
                                                        )
                                                    }
                                                >
                                                    <ExternalLink className="w-4 h-4 mr-2" />
                                                    View on Technique
                                                </DropdownMenuItem>

                                                <DropdownMenuItem
                                                    disabled={!canEdit}
                                                    onClick={() =>
                                                        navigate({
                                                            to: "/comics/$comicId/edit",
                                                            params: {
                                                                comicId:
                                                                    comic._id,
                                                            },
                                                        })
                                                    }
                                                >
                                                    <Edit className="w-4 h-4 mr-2" />
                                                    Edit
                                                </DropdownMenuItem>

                                                {isAdmin && (
                                                    <>
                                                        <DropdownMenuSeparator />

                                                        <DropdownMenuItem
                                                            onClick={() =>
                                                                onQuickPublish(
                                                                    comic,
                                                                )
                                                            }
                                                        >
                                                            <Send className="w-4 h-4 mr-2" />
                                                            {publishLabel}
                                                        </DropdownMenuItem>
                                                    </>
                                                )}

                                                <DropdownMenuSeparator />

                                                <DropdownMenuItem
                                                    disabled={!canEdit}
                                                    onClick={() =>
                                                        onDelete(comic)
                                                    }
                                                    className="text-destructive focus:text-destructive"
                                                >
                                                    <Trash2 className="w-4 h-4 mr-2" />
                                                    Delete
                                                </DropdownMenuItem>
                                            </DropdownMenuContent>
                                        </DropdownMenu>
                                    </div>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}
