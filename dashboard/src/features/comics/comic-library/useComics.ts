import { useContentPage } from "@/features/content/content-library/useContentLibrary";
import { type AdminComicsQuery, getAdminComicsPage } from "@/services/comics";

/** Fetches comics matching the current library filters. */
export function useComics(params: AdminComicsQuery) {
    return useContentPage("admin-comics", params, getAdminComicsPage);
}
