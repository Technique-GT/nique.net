import {
    Check,
    ChevronDown,
    ChevronUp,
    MessageSquare,
    RefreshCw,
    Search,
    Trash2,
    X,
} from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { toast } from "sonner";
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
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    useCommentStats,
    useComments,
    useDeleteComment,
    useUpdateCommentStatus,
} from "@/hooks/use-queries";

/**
 * Displays comment statistics and a paginated moderation table
 * with search, filtering, approval, and deletion controls.
 *
 * @returns The comment management page.
 */
export default function CommentsManagement() {
    const [searchTerm, setSearchTerm] = useState("");
    const [debouncedSearch, setDebouncedSearch] = useState("");
    const [statusFilter, setStatusFilter] = useState<string>("all");
    const [page, setPage] = useState(1);
    const [pageSize, setPageSize] = useState(50);
    const [expandedComments, setExpandedComments] = useState<Set<string>>(
        new Set(),
    );

    useEffect(() => {
        const timeout = window.setTimeout(() => {
            setDebouncedSearch(searchTerm.trim());
            setPage(1);
        }, 300);

        return () => window.clearTimeout(timeout);
    }, [searchTerm]);

    // TanStack Query hooks
    const {
        data: commentsData,
        isLoading,
        isPlaceholderData,
        refetch,
    } = useComments({
        page,
        limit: pageSize,
        search: debouncedSearch || undefined,
        ...(statusFilter === "approved" ? { approved: true } : {}),
        ...(statusFilter === "pending" ? { approved: false } : {}),
    });
    const { data: stats, refetch: refetchStats } = useCommentStats();
    const updateCommentStatusMutation = useUpdateCommentStatus();
    const deleteCommentMutation = useDeleteComment();

    const comments = commentsData?.data ?? [];
    const totalPages = commentsData?.pagination?.pages ?? 0;
    const totalComments = commentsData?.pagination?.total ?? 0;

    // Return to the last available page when comments are removed.
    useEffect(() => {
        if (!isPlaceholderData && commentsData?.pagination) {
            const lastPage = Math.max(1, totalPages);

            if (page > lastPage) {
                setPage(lastPage);
            }
        }
    }, [page, totalPages, isPlaceholderData, commentsData?.pagination]);

    /**
     * Updates the number of comments displayed per page
     * and resets pagination to the first page.
     *
     * @param size - Number of comments per page.
     */
    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setPage(1);
    };

    /**
     * Updates the approval status of a comment.
     *
     * @param id - ID of the comment to update.
     * @param approved - Whether the comment should be approved.
     */
    const handleApprove = async (id: string, approved: boolean) => {
        try {
            await updateCommentStatusMutation.mutateAsync({ id, approved });
            toast.success(approved ? "Comment approved" : "Comment unapproved");
        } catch (_error) {
            toast.error("Failed to update comment status");
        }
    };

    /**
     * Confirms and deletes a comment and its nested replies.
     *
     * @param id - ID of the comment to delete.
     */
    const handleDelete = async (id: string) => {
        if (
            !confirm(
                "Are you sure you want to delete this comment and all of its replies?",
            )
        ) {
            return;
        }
        try {
            await deleteCommentMutation.mutateAsync(id);
            toast.success("Comment deleted");
        } catch (_error) {
            toast.error("Failed to delete comment");
        }
    };

    /**
     * Expands or collapses a comment row.
     *
     * @param id - ID of the comment to toggle.
     */
    const toggleExpandedComment = (id: string) => {
        setExpandedComments((prev) => {
            const next = new Set(prev);
            if (next.has(id)) {
                next.delete(id);
            } else {
                next.add(id);
            }
            return next;
        });
    };

    /**
     * Formats a comment's timestamp for display in the moderation table.
     *
     * @param dateString - Comment timestamp.
     * @returns The formatted date.
     */
    const formatDate = (dateString: string) => {
        return new Date(dateString).toLocaleDateString("en-US", {
            year: "numeric",
            month: "short",
            day: "numeric",
        });
    };

    return (
        <Main>
            <PageHeader
                title="Comments"
                description="Moderate and manage user comments"
                actions={
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                            void refetch();
                            void refetchStats();
                        }}
                        disabled={isLoading}
                    >
                        <RefreshCw
                            className={`w-4 h-4 mr-2 ${isLoading ? "animate-spin" : ""}`}
                        />
                        Refresh
                    </Button>
                }
            />

            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Total Comments
                        </CardTitle>
                        <MessageSquare className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
                            {stats?.totalComments ?? 0}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Approved
                        </CardTitle>
                        <Check className="h-4 w-4 text-green-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-green-600">
                            {stats?.approvedComments ?? 0}
                        </div>
                    </CardContent>
                </Card>

                <Card>
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">
                            Pending
                        </CardTitle>
                        <RefreshCw className="h-4 w-4 text-yellow-600" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold text-yellow-600">
                            {stats?.pendingComments ?? 0}
                        </div>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Manage Comments</CardTitle>
                </CardHeader>
                <CardContent>
                    <div className="space-y-4">
                        <div className="flex flex-col sm:flex-row gap-4">
                            <div className="flex-1 relative">
                                <Input
                                    value={searchTerm}
                                    maxLength={200}
                                    onChange={(e) =>
                                        setSearchTerm(e.target.value)
                                    }
                                    placeholder="Search comments, users, or titles..."
                                    className="pl-10"
                                />
                                <Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                            </div>

                            <Select
                                value={statusFilter}
                                onValueChange={(value) => {
                                    setStatusFilter(value);
                                    setPage(1);
                                }}
                            >
                                <SelectTrigger className="w-full sm:w-40">
                                    <SelectValue placeholder="Filter by status" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">
                                        All Status
                                    </SelectItem>
                                    <SelectItem value="approved">
                                        Approved
                                    </SelectItem>
                                    <SelectItem value="pending">
                                        Pending
                                    </SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="rounded-md border overflow-x-auto">
                            <Table className="w-full table-fixed min-w-[640px] sm:min-w-[760px] lg:min-w-0">
                                <TableHeader>
                                    <TableRow>
                                        <TableHead className="w-10 sm:w-12 px-2" />
                                        <TableHead className="w-[24%] sm:w-[18%]">
                                            User
                                        </TableHead>
                                        <TableHead className="w-[44%] sm:w-[34%] md:w-[30%]">
                                            Comment
                                        </TableHead>
                                        <TableHead className="hidden sm:table-cell sm:w-[24%] lg:w-[28%]">
                                            Content
                                        </TableHead>
                                        <TableHead className="w-[14%] sm:w-[12%]">
                                            Status
                                        </TableHead>
                                        <TableHead className="hidden md:table-cell md:w-[12%] lg:w-[10%]">
                                            Date
                                        </TableHead>
                                        <TableHead className="w-[84px] sm:w-[96px] text-right">
                                            Actions
                                        </TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {comments.map((comment) => {
                                        const isExpanded = expandedComments.has(
                                            comment._id,
                                        );
                                        const associatedContent =
                                            typeof comment.contentId ===
                                            "object"
                                                ? comment.contentId
                                                : null;
                                        return (
                                            <Fragment key={comment._id}>
                                                <TableRow>
                                                    <TableCell className="w-12 px-1 py-2">
                                                        <div className="flex items-center justify-between gap-2 ml-2">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() =>
                                                                    toggleExpandedComment(
                                                                        comment._id,
                                                                    )
                                                                }
                                                                aria-expanded={
                                                                    isExpanded
                                                                }
                                                            >
                                                                {isExpanded ? (
                                                                    <ChevronUp className="h-4 w-4" />
                                                                ) : (
                                                                    <ChevronDown className="h-4 w-4" />
                                                                )}
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="font-medium max-w-0">
                                                        <span
                                                            className={`block ${isExpanded ? "whitespace-pre-wrap break-words" : "truncate"}`}
                                                        >
                                                            {comment.username}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="font-medium max-w-0">
                                                        <span
                                                            className={`block ${
                                                                isExpanded
                                                                    ? "whitespace-pre-wrap break-words"
                                                                    : "truncate"
                                                            }`}
                                                        >
                                                            {comment.content}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell className="text-xs hidden sm:table-cell max-w-0">
                                                        <span
                                                            className={`block w-full ${
                                                                isExpanded
                                                                    ? "whitespace-pre-wrap break-words"
                                                                    : "truncate"
                                                            }`}
                                                        >
                                                            {associatedContent?.type ===
                                                            "comic"
                                                                ? "Comic: "
                                                                : ""}
                                                            {associatedContent?.title ||
                                                                "Unknown content"}
                                                        </span>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge
                                                            variant={
                                                                comment.approved
                                                                    ? "default"
                                                                    : "secondary"
                                                            }
                                                        >
                                                            {comment.approved
                                                                ? "Approved"
                                                                : "Pending"}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="hidden md:table-cell">
                                                        {formatDate(
                                                            comment.createdAt,
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex justify-end gap-2">
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() =>
                                                                    handleApprove(
                                                                        comment._id,
                                                                        !comment.approved,
                                                                    )
                                                                }
                                                                title={
                                                                    comment.approved
                                                                        ? "Unapprove"
                                                                        : "Approve"
                                                                }
                                                                disabled={
                                                                    updateCommentStatusMutation.isPending
                                                                }
                                                            >
                                                                {comment.approved ? (
                                                                    <X className="w-4 h-4 text-orange-500" />
                                                                ) : (
                                                                    <Check className="w-4 h-4 text-green-500" />
                                                                )}
                                                            </Button>
                                                            <Button
                                                                variant="ghost"
                                                                size="icon"
                                                                onClick={() =>
                                                                    handleDelete(
                                                                        comment._id,
                                                                    )
                                                                }
                                                                className="text-destructive"
                                                                disabled={
                                                                    isPlaceholderData ||
                                                                    deleteCommentMutation.isPending
                                                                }
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            </Fragment>
                                        );
                                    })}
                                    {comments.length === 0 && (
                                        <TableRow>
                                            <TableCell
                                                colSpan={7}
                                                className="text-center py-8 text-muted-foreground"
                                            >
                                                {isLoading
                                                    ? "Loading comments..."
                                                    : "No comments found."}
                                            </TableCell>
                                        </TableRow>
                                    )}
                                </TableBody>
                            </Table>
                        </div>
                        {commentsData?.pagination && (
                            <PaginationControls
                                currentPage={page}
                                totalPages={Math.max(1, totalPages)}
                                pageSize={pageSize}
                                totalRows={totalComments}
                                onPageChange={setPage}
                                onPageSizeChange={handlePageSizeChange}
                            />
                        )}
                    </div>
                </CardContent>
            </Card>
        </Main>
    );
}
