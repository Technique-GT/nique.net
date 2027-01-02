import { Plus, Search } from "lucide-react";
import type { ReactNode } from "react";
import { Main } from "@/components/layout/main";
import { PageHeader } from "@/components/layout/page-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PaginationControls } from "@/components/ui/pagination-controls";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import type { Pagination } from "@/services/content";

type StatusOption = {
    value: string;
    label: string;
};

type ContentLibraryProps = {
    title: string;
    description: string;
    contentName: string;
    cardTitle: string;
    isAdmin: boolean;
    onCreate: () => void;
    searchTerm: string;
    onSearchChange: (value: string) => void;
    statusFilter: string;
    onStatusChange: (value: string) => void;
    additionalStatuses?: StatusOption[];
    additionalFilters?: ReactNode;
    pagination?: Pagination | null;
    currentPage: number;
    pageSize: number;
    onPageChange: (page: number) => void;
    onPageSizeChange: (size: number) => void;
    children: ReactNode;
};

const defaultStatuses: StatusOption[] = [
    { value: "all", label: "All Status" },
    { value: "published", label: "Published" },
    { value: "draft", label: "Draft" },
];

/**
 * Provides the shared layout, search, filtering and pagination
 * controls for content libraries.
 *
 * Additional filters and table content are supplied by each library.
 */
export function ContentLibrary({
    title,
    description,
    contentName,
    cardTitle,
    isAdmin,
    onCreate,
    searchTerm,
    onSearchChange,
    statusFilter,
    onStatusChange,
    additionalStatuses = [],
    additionalFilters,
    pagination,
    currentPage,
    pageSize,
    onPageChange,
    onPageSizeChange,
    children,
}: ContentLibraryProps) {
    return (
        <Main>
            <PageHeader
                title={title}
                description={description}
                badge={
                    !isAdmin ? (
                        <Badge variant="destructive" className="text-xs">
                            Limited edit access
                        </Badge>
                    ) : null
                }
                actions={
                    <Button onClick={onCreate}>
                        <Plus className="w-4 h-4 mr-2" />
                        New {contentName}
                    </Button>
                }
            />

            <Card>
                <CardHeader>
                    <CardTitle>{cardTitle}</CardTitle>
                </CardHeader>

                <CardContent>
                    <div className="flex flex-col gap-4 mb-6">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            <Input
                                placeholder={`Search ${cardTitle.toLowerCase()} by title or author...`}
                                aria-label={`Search ${cardTitle.toLowerCase()}`}
                                value={searchTerm}
                                onChange={(event) =>
                                    onSearchChange(event.target.value)
                                }
                                className="pl-10"
                            />
                        </div>

                        <div className="flex flex-wrap gap-2 sm:gap-4">
                            <Select
                                value={statusFilter}
                                onValueChange={onStatusChange}
                            >
                                <SelectTrigger className="w-full sm:w-40">
                                    <SelectValue placeholder="Filter by status" />
                                </SelectTrigger>

                                <SelectContent>
                                    {[
                                        ...defaultStatuses,
                                        ...additionalStatuses,
                                    ].map((status) => (
                                        <SelectItem
                                            key={status.value}
                                            value={status.value}
                                        >
                                            {status.label}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>

                            {additionalFilters}
                        </div>
                    </div>

                    {children}

                    {pagination && pagination.pages > 0 && (
                        <div className="mt-4">
                            <PaginationControls
                                currentPage={currentPage}
                                totalPages={pagination.pages}
                                pageSize={pageSize}
                                totalRows={pagination.total}
                                onPageChange={onPageChange}
                                onPageSizeChange={onPageSizeChange}
                            />
                        </div>
                    )}
                </CardContent>
            </Card>
        </Main>
    );
}
