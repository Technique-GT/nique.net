import { useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import {
    type Dispatch,
    type KeyboardEvent,
    type SetStateAction,
    useState,
} from "react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";

type ContentAuthorsOptions<T extends { _id: string }> = {
    authors: T[];
    setSelectedAuthors: Dispatch<SetStateAction<T[]>>;
    canManage: boolean;
    isAdmin: boolean;
    getSearchFields: (author: T) => string[];
    mapUserToAuthor: (user: unknown) => T;
    onAuthorSelected?: () => void;
};

/**
 * Manages author searching, selection, removal and creation
 * for content editors.
 *
 * Each editor supplies its author data format and editing permissions.
 * Only admins can create new author accounts.
 */
export function useContentAuthors<T extends { _id: string }>({
    authors,
    setSelectedAuthors,
    canManage,
    isAdmin,
    getSearchFields,
    mapUserToAuthor,
    onAuthorSelected,
}: ContentAuthorsOptions<T>) {
    const queryClient = useQueryClient();

    const [authorSearch, setAuthorSearch] = useState("");
    const [isCreatingAuthor, setIsCreatingAuthor] = useState(false);
    const [createdAuthors, setCreatedAuthors] = useState<T[]>([]);

    const availableAuthors = [
        ...authors,
        ...createdAuthors.filter(
            (created) => !authors.some((author) => author._id === created._id),
        ),
    ];

    const searchTerm = authorSearch.trim().toLowerCase();

    const filteredAuthors = searchTerm
        ? availableAuthors.filter((author) =>
              getSearchFields(author).some((field) =>
                  field.toLowerCase().includes(searchTerm),
              ),
          )
        : [];

    /** Updates the current author search. */
    const handleAuthorSearch = (value: string) => {
        setAuthorSearch(value);
    };

    /** Adds an author without duplicating existing selections. */
    const handleAuthorSelect = (author: T) => {
        if (!canManage || !author._id) return;

        setSelectedAuthors((prev) =>
            prev.some((item) => item._id === author._id)
                ? prev
                : [...prev, author],
        );

        setAuthorSearch("");
        onAuthorSelected?.();
    };

    /** Removes an author while preserving the remaining author order. */
    const handleAuthorRemove = (id: string) => {
        if (!canManage || isCreatingAuthor) return;

        setSelectedAuthors((prev) =>
            prev.filter((author) => author._id !== id),
        );
    };

    /**
     * Selects an exact author match or creates a new author
     * when no matching authors exist.
     */
    const handleAuthorEnter = async (
        event: KeyboardEvent<HTMLInputElement>,
    ) => {
        if (event.key === "Escape") {
            setAuthorSearch("");
            return;
        }

        if (event.key !== "Enter") return;

        event.preventDefault();

        const term = authorSearch.trim();

        if (!term || !canManage || isCreatingAuthor) return;

        const exactMatches = availableAuthors.filter((author) =>
            getSearchFields(author).some(
                (field) => field.trim().toLowerCase() === searchTerm,
            ),
        );

        if (exactMatches.length === 1) {
            handleAuthorSelect(exactMatches[0]);
            return;
        }

        if (exactMatches.length > 1 || filteredAuthors.length > 0) {
            return;
        }

        if (!isAdmin) {
            toast.error("Only admins can create new authors.");
            return;
        }

        try {
            setIsCreatingAuthor(true);

            const createdUser = await apiClient.post("/users", {
                name: term,
                isAdmin: false,
            });

            const createdAuthor = mapUserToAuthor(createdUser);

            if (!createdAuthor._id) {
                toast.error("Failed to create author.");
                return;
            }

            setCreatedAuthors((prev) =>
                prev.some((author) => author._id === createdAuthor._id)
                    ? prev
                    : [...prev, createdAuthor],
            );

            handleAuthorSelect(createdAuthor);

            await queryClient.invalidateQueries({
                queryKey: ["users"],
            });

            toast.success(`Author "${term}" created`);
        } catch (error) {
            toast.error(
                isAxiosError<{ message?: string }>(error)
                    ? error.response?.data?.message ||
                          "Failed to create author."
                    : "Failed to create author.",
            );
        } finally {
            setIsCreatingAuthor(false);
        }
    };

    return {
        authorSearch,
        filteredAuthors,
        showAuthorResults: Boolean(searchTerm),
        isCreatingAuthor,
        handleAuthorSearch,
        handleAuthorSelect,
        handleAuthorRemove,
        handleAuthorEnter,
    };
}
