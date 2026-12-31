import { useQuery } from "@tanstack/react-query";
import { useCallback, useState } from "react";
import type { AdminContentQuery, PaginatedResponse } from "@/services/content";
import { useAuthStore } from "@/stores/authStore";

/**
 * Manages search, status filtering and pagination for content libraries.
 * Resets pagination when the search, status or page size changes.
 */
export function useContentLibrary<TStatus extends string>(
    initialStatus: TStatus,
    initialPageSize = 10,
) {
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(initialPageSize);
    const [searchTerm, updateSearchTerm] = useState("");
    const [statusFilter, updateStatusFilter] = useState<TStatus>(initialStatus);

    const setSearchTerm = useCallback((value: string) => {
        updateSearchTerm(value);
        setCurrentPage(1);
    }, []);

    const setStatusFilter = useCallback((value: TStatus) => {
        updateStatusFilter(value);
        setCurrentPage(1);
    }, []);

    const handlePageSizeChange = (size: number) => {
        setPageSize(size);
        setCurrentPage(1);
    };

    return {
        currentPage,
        setCurrentPage,
        pageSize,
        searchTerm,
        setSearchTerm,
        statusFilter,
        setStatusFilter,
        handlePageChange: setCurrentPage,
        handlePageSizeChange,
    };
}

/**
 * Fetches a paginated content library.
 * Separates cached results by user, admin status and query parameters.
 */
export function useContentPage<TContent, TQuery extends AdminContentQuery>(
    queryKey: string,
    params: TQuery,
    fetchPage: (params: TQuery) => Promise<PaginatedResponse<TContent>>,
    keepPreviousResults = false,
) {
    const { user } = useAuthStore((state) => state.auth);
    const userId = user?.id;
    const isAdmin = !!user?.isAdmin;

    return useQuery({
        queryKey: [queryKey, userId, isAdmin, params],
        queryFn: () => fetchPage(params),
        enabled: Boolean(userId),
        staleTime: 15 * 1000,
        placeholderData: (previousData, previousQuery) =>
            keepPreviousResults &&
            previousQuery?.queryKey[1] === userId &&
            previousQuery?.queryKey[2] === isAdmin
                ? previousData
                : undefined,
    });
}
