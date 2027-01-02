import { Types } from "mongoose";
import Content from "../../src/models/Content";

/**
 * Creates a temporary published article for comment endpoint tests
 * and removes it when the test finishes.
 */
export async function withPublishedArticle(
    run: (articleId: string) => Promise<void>,
): Promise<void> {
    const articleId = new Types.ObjectId();
    const now = new Date();

    await Content.collection.insertOne({
        _id: articleId,
        type: "article",
        title: "Comment Test Article",
        slug: `comment-test-${articleId}`,
        ownerId: new Types.ObjectId(),
        authors: [],
        published: true,
        publishedAt: now,
        allowComments: true,
        createdAt: now,
        updatedAt: now,
    });

    try {
        await run(String(articleId));
    } finally {
        await Content.collection.deleteOne({ _id: articleId });
    }
}
