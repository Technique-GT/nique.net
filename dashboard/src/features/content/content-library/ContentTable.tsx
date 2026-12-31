import {
    Edit,
    ExternalLink,
    type LucideIcon,
    MoreHorizontal,
    RefreshCw,
    Trash2,
} from "lucide-react";
import type { ReactNode } from "react";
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

/** Fields required to display an item in a content library. */
type ContentTableItem = {
    _id: string;
    title: string;
    createdAt: string;
    publishedAt?: string | null;
};

/** An additional column provided by a specific content type. */
type ContentColumn<T> = {
    heading: string;
    className?: string;
    render: (item: T) => ReactNode;
};

/** A management action available for a content item. */
type ContentAction = {
    label: string;
    menuLabel?: string;
    icon: LucideIcon;
    onClick: () => void;
    disabled?: boolean;
    busy?: boolean;
    active?: boolean;
    activeClassName?: string;
    filled?: boolean;
};

/** Author information displayed in a content library. */
type ContentAuthor = {
    id: string;
    name: string;
};

/** Display values and permissions for an individual content row. */
type ContentRow = {
    authors: ContentAuthor[];
    status: string;
    titleExtras?: ReactNode;
    publicUrl?: string;
    onEdit?: () => void;
    onDelete?: () => void;
    actions: ContentAction[];
    busy?: boolean;
};

type ContentTableProps<T extends ContentTableItem> = {
    items: T[];
    contentName: string;
    loading?: boolean;
    isAdmin: boolean;
    getRow: (item: T) => ContentRow;
    beforeStatusColumns?: ContentColumn<T>[];
    afterDateColumns?: ContentColumn<T>[];
    onCreate?: () => void;
    className?: string;
};

/** Formats content dates consistently across libraries. */
function formatContentDate(value?: string | null) {
    if (!value) return "—";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "—";

    return date.toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

/** Displays a content item's publishing or review status. */
function ContentStatusBadge({ status }: { status: string }) {
    const variants = {
        published: "success",
        draft: "secondary",
        in_review: "info",
        changes_requested: "warning",
    } as const;

    const variant = variants[status as keyof typeof variants] ?? "outline";

    const label = (status || "unknown")
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");

    return <Badge variant={variant}>{label}</Badge>;
}

/** Displays up to two authors with an overflow indicator. */
function ContentAuthors({ authors }: { authors: ContentAuthor[] }) {
    if (authors.length === 0) {
        return (
            <span className="text-muted-foreground text-sm">Not assigned</span>
        );
    }

    return (
        <div className="flex flex-wrap gap-1">
            {authors.slice(0, 2).map((author) => (
                <Badge key={author.id} variant="outline" className="text-xs">
                    {author.name}
                </Badge>
            ))}
            {authors.length > 2 && (
                <Badge variant="outline" className="text-xs">
                    +{authors.length - 2} more
                </Badge>
            )}
        </div>
    );
}

/** Renders an individual management action with a tooltip. */
function QuickAction({
    action,
    isAdmin,
    busy,
}: {
    action: ContentAction;
    isAdmin: boolean;
    busy?: boolean;
}) {
    const Icon = action.icon;

    return (
        <Tooltip>
            <TooltipTrigger asChild>
                <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={action.label}
                    disabled={
                        !isAdmin || busy || action.disabled || action.busy
                    }
                    onClick={action.onClick}
                    className={cn(
                        "h-8 w-8",
                        action.active
                            ? action.activeClassName
                            : "text-gray-500 hover:text-gray-700",
                    )}
                >
                    {action.busy ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                    ) : (
                        <Icon
                            className={cn(
                                "w-3 h-3",
                                action.filled && "fill-current",
                            )}
                        />
                    )}
                </Button>
            </TooltipTrigger>
            <TooltipContent>{action.label}</TooltipContent>
        </Tooltip>
    );
}

/**
 * Displays the common table structure and management controls
 * used by content libraries.
 *
 * Content-specific columns, actions and permissions are supplied
 * by the corresponding library.
 */
export function ContentTable<T extends ContentTableItem>({
    items,
    contentName,
    loading = false,
    isAdmin,
    getRow,
    beforeStatusColumns = [],
    afterDateColumns = [],
    onCreate,
    className,
}: ContentTableProps<T>) {
    if (loading) {
        return (
            <div className="text-center py-12">
                <RefreshCw className="w-8 h-8 animate-spin mx-auto mb-4" />
                <p>Loading {contentName}s...</p>
            </div>
        );
    }

    if (items.length === 0) {
        return (
            <div className="text-center py-12 text-muted-foreground">
                <p>No {contentName}s found matching your criteria</p>
                {onCreate && (
                    <Button
                        variant="outline"
                        className="mt-4"
                        onClick={onCreate}
                    >
                        Create your first {contentName}
                    </Button>
                )}
            </div>
        );
    }

    return (
        <div className="rounded-md border overflow-x-auto">
            <Table className={className}>
                <TableHeader>
                    <TableRow>
                        <TableHead className="min-w-[200px]">Title</TableHead>
                        <TableHead className="hidden md:table-cell">
                            Authors
                        </TableHead>

                        {beforeStatusColumns.map((column) => (
                            <TableHead
                                key={column.heading}
                                className={column.className}
                            >
                                {column.heading}
                            </TableHead>
                        ))}

                        <TableHead>Status</TableHead>
                        <TableHead className="hidden sm:table-cell">
                            Created
                        </TableHead>
                        <TableHead className="hidden sm:table-cell">
                            Published
                        </TableHead>

                        {afterDateColumns.map((column) => (
                            <TableHead
                                key={column.heading}
                                className={column.className}
                            >
                                {column.heading}
                            </TableHead>
                        ))}

                        <TableHead className="text-center hidden sm:table-cell">
                            Quick Actions
                        </TableHead>
                        <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                </TableHeader>

                <TableBody>
                    {items.map((item) => {
                        const row = getRow(item);

                        return (
                            <TableRow
                                key={item._id}
                                className={cn(
                                    row.onEdit &&
                                        "cursor-pointer hover:bg-muted/50",
                                )}
                                onClick={(event) => {
                                    const target = event.target;

                                    if (
                                        target instanceof Element &&
                                        target.closest(
                                            'button, a, [role="menuitem"], [data-radix-collection-item]',
                                        )
                                    ) {
                                        return;
                                    }

                                    row.onEdit?.();
                                }}
                            >
                                <TableCell className="font-medium min-w-50">
                                    <div className="flex items-center gap-2">
                                        <span className="truncate max-w-45 sm:max-w-[250px]">
                                            {item.title}
                                        </span>
                                        {row.titleExtras}
                                    </div>
                                </TableCell>

                                <TableCell className="hidden md:table-cell">
                                    <ContentAuthors authors={row.authors} />
                                </TableCell>

                                {beforeStatusColumns.map((column) => (
                                    <TableCell
                                        key={column.heading}
                                        className={column.className}
                                    >
                                        {column.render(item)}
                                    </TableCell>
                                ))}

                                <TableCell>
                                    <ContentStatusBadge status={row.status} />
                                </TableCell>

                                <TableCell className="hidden sm:table-cell">
                                    {formatContentDate(item.createdAt)}
                                </TableCell>

                                <TableCell className="hidden sm:table-cell">
                                    {formatContentDate(item.publishedAt)}
                                </TableCell>

                                {afterDateColumns.map((column) => (
                                    <TableCell
                                        key={column.heading}
                                        className={column.className}
                                    >
                                        {column.render(item)}
                                    </TableCell>
                                ))}

                                <TableCell className="text-center hidden sm:table-cell">
                                    <div className="flex justify-center gap-1">
                                        {row.actions.map((action) => (
                                            <QuickAction
                                                key={action.label}
                                                action={action}
                                                isAdmin={isAdmin}
                                                busy={row.busy}
                                            />
                                        ))}
                                    </div>
                                </TableCell>

                                <TableCell className="text-right">
                                    <DropdownMenu>
                                        <DropdownMenuTrigger asChild>
                                            <Button
                                                variant="ghost"
                                                size="icon"
                                                aria-label="Content actions"
                                                disabled={row.busy}
                                            >
                                                <MoreHorizontal className="w-4 h-4" />
                                            </Button>
                                        </DropdownMenuTrigger>

                                        <DropdownMenuContent align="end">
                                            <DropdownMenuLabel>
                                                Actions
                                            </DropdownMenuLabel>

                                            <DropdownMenuItem
                                                disabled={!row.publicUrl}
                                                onClick={() => {
                                                    if (row.publicUrl) {
                                                        window.open(
                                                            row.publicUrl,
                                                            "_blank",
                                                            "noopener,noreferrer",
                                                        );
                                                    }
                                                }}
                                            >
                                                <ExternalLink className="w-4 h-4 mr-2" />
                                                View on Technique
                                            </DropdownMenuItem>

                                            <DropdownMenuItem
                                                disabled={!row.onEdit}
                                                onClick={row.onEdit}
                                            >
                                                <Edit className="w-4 h-4 mr-2" />
                                                Edit
                                            </DropdownMenuItem>

                                            {isAdmin && (
                                                <>
                                                    <DropdownMenuSeparator />
                                                    {row.actions.map(
                                                        (action) => {
                                                            const Icon =
                                                                action.icon;

                                                            return (
                                                                <DropdownMenuItem
                                                                    key={
                                                                        action.label
                                                                    }
                                                                    disabled={
                                                                        action.disabled ||
                                                                        action.busy ||
                                                                        row.busy
                                                                    }
                                                                    onClick={
                                                                        action.onClick
                                                                    }
                                                                >
                                                                    {action.busy ? (
                                                                        <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                                                    ) : (
                                                                        <Icon className="w-4 h-4 mr-2" />
                                                                    )}
                                                                    {action.menuLabel ??
                                                                        action.label}
                                                                </DropdownMenuItem>
                                                            );
                                                        },
                                                    )}
                                                </>
                                            )}

                                            <DropdownMenuSeparator />

                                            <DropdownMenuItem
                                                className="text-destructive"
                                                disabled={!row.onDelete}
                                                onClick={row.onDelete}
                                            >
                                                <Trash2 className="w-4 h-4 mr-2" />
                                                Delete
                                            </DropdownMenuItem>
                                        </DropdownMenuContent>
                                    </DropdownMenu>
                                </TableCell>
                            </TableRow>
                        );
                    })}
                </TableBody>
            </Table>
        </div>
    );
}
