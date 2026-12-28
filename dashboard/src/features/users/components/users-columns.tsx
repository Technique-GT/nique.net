import type { ColumnDef } from "@tanstack/react-table";
import LongText from "@/components/long-text";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { cn } from "@/lib/utils";
import type { User } from "../data/schema";
import { DataTableColumnHeader } from "./data-table-column-header";
import { DataTableRowActions } from "./data-table-row-actions";
import type { UsersTableFeatures } from "./users-table-features";

export const columns: ColumnDef<UsersTableFeatures, User>[] = [
    {
        id: "select",
        header: ({ table }) => (
            <Checkbox
                checked={
                    table.getIsAllPageRowsSelected() ||
                    (table.getIsSomePageRowsSelected() && "indeterminate")
                }
                onCheckedChange={(value) =>
                    table.toggleAllPageRowsSelected(!!value)
                }
                aria-label="Select all"
                className="translate-y-[2px]"
            />
        ),
        meta: {
            className: cn(
                "sticky md:table-cell left-0 z-10 rounded-tl",
                "bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted",
            ),
        },
        cell: ({ row }) => (
            <Checkbox
                checked={row.getIsSelected()}
                onCheckedChange={(value) => row.toggleSelected(!!value)}
                aria-label="Select row"
                className="translate-y-[2px]"
            />
        ),
        enableSorting: false,
        enableHiding: false,
    },
    {
        accessorKey: "name",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Name" />
        ),
        cell: ({ row }) => (
            <LongText className="max-w-40">{row.getValue("name")}</LongText>
        ),
        meta: {
            className: cn(
                "drop-shadow-[0_1px_2px_rgb(0_0_0_/_0.1)] dark:drop-shadow-[0_1px_2px_rgb(255_255_255_/_0.1)] lg:drop-shadow-none",
                "bg-background group-hover/row:bg-muted group-data-[state=selected]/row:bg-muted",
                "sticky left-6 md:table-cell",
            ),
        },
        enableHiding: false,
    },
    {
        accessorKey: "email",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Email" />
        ),
        cell: ({ row }) => (
            <LongText className="max-w-48">
                {row.getValue("email") || "—"}
            </LongText>
        ),
        meta: {
            className: "hidden sm:table-cell",
        },
        enableHiding: false,
    },
    {
        accessorFn: (row) => String(row.isAdmin),
        id: "isAdmin",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Admin" />
        ),
        cell: ({ row }) => {
            const isAdmin = row.original.isAdmin;
            return (
                <div className="flex space-x-2">
                    <Badge
                        variant="outline"
                        className={cn(
                            isAdmin
                                ? "border-emerald-200 text-emerald-700"
                                : "border-muted",
                        )}
                    >
                        {isAdmin ? "Admin" : "User"}
                    </Badge>
                </div>
            );
        },
        filterFn: (row, id, value) => {
            return value.includes(String(row.getValue(id)));
        },
        enableHiding: false,
    },
    {
        accessorKey: "socialLinks",
        header: ({ column }) => (
            <DataTableColumnHeader column={column} title="Social Links" />
        ),
        cell: ({ row }) => {
            const links = row.getValue("socialLinks") as Array<{
                platform: string;
                url: string;
            }>;
            return <div>{links?.length ? links.length : "—"}</div>;
        },
        meta: {
            className: "hidden xl:table-cell",
        },
        enableSorting: false,
    },
    {
        id: "actions",
        cell: DataTableRowActions,
    },
];
