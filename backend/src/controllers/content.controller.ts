import User from "../models/User";
import { safeRegex } from "../utils/security";

/**
 * Builds search filters for content fields and author names.
 */
export const buildContentSearchFilters = async (
    search: unknown,
    fields: string[] = ["title"],
): Promise<Record<string, unknown>[]> => {
    if (typeof search !== "string" || search.trim().length === 0) {
        return [];
    }

    const regex = safeRegex(search.trim());

    const filters: Record<string, unknown>[] = fields.map((field) => ({
        [field]: regex,
    }));

    const matchedUsers = await User.find({ name: regex }).select("_id");

    if (matchedUsers.length > 0) {
        filters.push({
            "authors.authorId": {
                $in: matchedUsers.map((user) => user._id),
            },
        });
    }

    return filters;
};
