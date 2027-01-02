import mongoose, { type Document, Schema } from "mongoose";

type AuthorRef = {
    authorId: mongoose.Types.ObjectId;
    order: number;
};

/**
 * Fields shared by all publishable content types.
 */
export interface IContent extends Document {
    type: "article" | "comic";

    title: string;
    slug: string;

    authors: AuthorRef[];
    ownerId: mongoose.Types.ObjectId;

    published: boolean;
    publishedAt: Date | null;

    allowComments: boolean;

    createdAt: Date;
    updatedAt: Date;
}

const AuthorRefSchema = new Schema<AuthorRef>(
    {
        authorId: { type: Schema.Types.ObjectId, ref: "User", required: true },
        order: { type: Number, required: true },
    },
    { _id: false },
);

/**
 * Base schema for all documents in the content collection.
 */
const ContentSchema = new Schema<IContent>(
    {
        title: { type: String, required: true, trim: true, maxlength: 200 },
        slug: { type: String, required: true, trim: true },

        authors: { type: [AuthorRefSchema], required: true, default: [] },
        ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },

        published: { type: Boolean, required: true, default: false },
        publishedAt: { type: Date, required: false, default: null },

        allowComments: { type: Boolean, required: true, default: true },
    },
    {
        collection: "content",
        discriminatorKey: "type",
        timestamps: true,
        optimisticConcurrency: true,
    },
);

// Preserve existing collection indexes.
ContentSchema.index({ slug: 1 }, { unique: true });
ContentSchema.index({ published: 1, publishedAt: -1 });
ContentSchema.index({ "authors.authorId": 1, published: 1, publishedAt: -1 });
ContentSchema.index({ categoryId: 1, published: 1, publishedAt: -1 });
ContentSchema.index({ isFeatured: 1, published: 1, publishedAt: -1 });
ContentSchema.index({ featuredMediaUrl: 1 }, { sparse: true });
ContentSchema.index({ createdAt: -1, publishedAt: -1 });
ContentSchema.index({ imageUrl: 1 }, { sparse: true });

export default mongoose.model<IContent>("Content", ContentSchema);
