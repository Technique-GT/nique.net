import mongoose, { Schema } from "mongoose";
import { contentFields, type IContent } from "./Content";

export interface IComic extends IContent {
    imageUrl?: string;
}

const ComicSchema = new Schema<IComic>(
    {
        ...contentFields,

        imageUrl: {
            type: String,
            trim: true,
        },
    },
    {
        timestamps: true,
        optimisticConcurrency: true,
    },
);

ComicSchema.index({ slug: 1 }, { unique: true });
ComicSchema.index({ published: 1, publishedAt: -1 });
ComicSchema.index({ "authors.authorId": 1, published: 1, publishedAt: -1 });
ComicSchema.index({ imageUrl: 1 }, { sparse: true });
ComicSchema.index({ createdAt: -1 });

export default mongoose.model<IComic>("Comic", ComicSchema);
