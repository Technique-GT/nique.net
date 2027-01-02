import { describe, expect, it } from "vitest";
import { parseYouTubeVideoInput } from "../src/features/articles/article-creation/youtube";

describe("parseYouTubeVideoInput", () => {
    it("extracts a video ID from a YouTube URL", () => {
        expect(
            parseYouTubeVideoInput(
                "https://www.youtube.com/watch?v=abc123DEF_0",
            ),
        ).toBe("abc123DEF_0");
    });
});
