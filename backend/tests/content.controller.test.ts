import { beforeEach, describe, expect, it, vi } from "vitest";
import { buildContentSearchFilters } from "../src/controllers/content.controller";
import User from "../src/models/User";

vi.mock("../src/models/User", () => ({
    default: {
        find: vi.fn(),
    },
}));

describe("buildContentSearchFilters", () => {
    beforeEach(() => {
        vi.resetAllMocks();
    });

    it("returns no filters for an empty search", async () => {
        expect(await buildContentSearchFilters("   ")).toEqual([]);
        expect(User.find).not.toHaveBeenCalled();
    });

    it("searches the specified content fields", async () => {
        const select = vi.fn().mockResolvedValue([]);

        vi.mocked(User.find).mockReturnValue({ select } as never);

        const filters = await buildContentSearchFilters("Tech", [
            "title",
            "excerpt",
        ]);

        expect(filters).toEqual([
            { title: expect.any(RegExp) },
            { excerpt: expect.any(RegExp) },
        ]);
    });

    it("includes matching authors in the search filters", async () => {
        const authorId = "65f0a305095c8b6a0b100001";
        const select = vi.fn().mockResolvedValue([{ _id: authorId }]);

        vi.mocked(User.find).mockReturnValue({ select } as never);

        const filters = await buildContentSearchFilters("Test Author");

        expect(filters).toEqual([
            { title: expect.any(RegExp) },
            {
                "authors.authorId": {
                    $in: [authorId],
                },
            },
        ]);
    });
});
