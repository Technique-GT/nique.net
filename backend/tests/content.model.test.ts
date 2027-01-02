import { describe, expect, it } from "vitest";
import Article from "../src/models/Article";
import Comic from "../src/models/Comic";
import Content from "../src/models/Content";

describe("Content models", () => {
    it("uses the same collection for articles and comics", () => {
        expect(Content.collection.name).toBe("content");
        expect(Article.collection.name).toBe("content");
        expect(Comic.collection.name).toBe("content");
    });

    it("automatically assigns the correct content type", () => {
        expect(new Article().type).toBe("article");
        expect(new Comic().type).toBe("comic");
    });

    it("filters queries by content type", () => {
        expect(Article.find().getFilter()).toMatchObject({
            type: "article",
        });

        expect(Comic.find().getFilter()).toMatchObject({
            type: "comic",
        });
    });
});
