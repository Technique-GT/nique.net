import mongoose, { Schema } from "mongoose";
import { contentFields, type IContent } from "./Content";

export interface IArticle extends IContent {
    content: string;

    categoryId: mongoose.Types.ObjectId;
    subcategoryId?: mongoose.Types.ObjectId;
    tagIds: mongoose.Types.ObjectId[];

    featuredMediaUrl?: string;
    youtubeVideoId?: string | null;
    imageCaption?: string;

    isFeatured: boolean;
    isSticky: boolean;

    editorState?: any;
    reviewStatus: "draft" | "in_review" | "changes_requested" | "published";
    reviewedAt?: Date;
    reviewedBy?: mongoose.Types.ObjectId;
    reviewNotes?: string;

    viewCount: number;
}

const ArticleSchema = new Schema<IArticle>(
    {
        ...contentFields,

        content: { type: String, required: true },

        categoryId: {
            type: Schema.Types.ObjectId,
            ref: "Category",
            required: false,
        },
        subcategoryId: {
            type: Schema.Types.ObjectId,
            ref: "SubCategory",
            required: false,
        },
        tagIds: {
            type: [Schema.Types.ObjectId],
            ref: "Tag",
            required: true,
            default: [],
        },

        featuredMediaUrl: { type: String, required: false, trim: true },
        youtubeVideoId: { type: String, required: false, trim: true },
        imageCaption: { type: String, required: false },

        isFeatured: { type: Boolean, required: true, default: false },
        isSticky: { type: Boolean, required: true, default: false },

        editorState: { type: Schema.Types.Mixed, required: false },
        reviewStatus: {
            type: String,
            enum: ["draft", "in_review", "changes_requested", "published"],
            required: true,
            default: "draft",
        },
        reviewedAt: { type: Date, required: false },
        reviewedBy: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: false,
        },
        reviewNotes: { type: String, required: false },

        viewCount: { type: Number, required: true, default: 0 },
    },
    {
        timestamps: true,
    },
);

// Canonical indexes (kept in sync with audit script expectations)
ArticleSchema.index({ slug: 1 }, { unique: true });
ArticleSchema.index({ published: 1, publishedAt: -1 });
ArticleSchema.index({ "authors.authorId": 1, published: 1, publishedAt: -1 });
ArticleSchema.index({ categoryId: 1, published: 1, publishedAt: -1 });
ArticleSchema.index({ isFeatured: 1, published: 1, publishedAt: -1 });
ArticleSchema.index({ featuredMediaUrl: 1 }, { sparse: true });
ArticleSchema.index({ createdAt: -1, publishedAt: -1 });

export default mongoose.model<IArticle>("Article", ArticleSchema);
