import { useQuery } from "@tanstack/react-query";
import { type AdminComicsQuery, getAdminComicsPage } from "@/services/comics";

/**
 * Fetches comics using the current library filters.
 * Keeps cached results separate for different staff accounts.
 *
 * @param params - Pagination and filtering options.
 * @param userId - The current staff member's ID.
 * @param isAdmin - Whether the current user is an admin.
 * @returns The comics query and its loading state.
 */
export function useComics(
    params: AdminComicsQuery,
    userId: string | undefined,
    isAdmin: boolean,
) {
    return useQuery({
        queryKey: ["admin-comics", userId, isAdmin, params],
        queryFn: () => getAdminComicsPage(params),
        enabled: Boolean(userId),
    });
}
