import { describe, expect, it } from "vitest";
import { toSpotifyEmbedUrl } from "../src/utils/spotify";

describe("toSpotifyEmbedUrl", () => {
    it("converts a playlist URL to an embed URL", () => {
        expect(
            toSpotifyEmbedUrl(
                "https://open.spotify.com/playlist/abc123?si=share",
            ),
        ).toBe("https://open.spotify.com/embed/playlist/abc123?si=share");
    });
});
