import type mongoose from "mongoose";
import { Schema } from "mongoose";
import Content, { type IContent } from "./Content";

export interface IArticle extends IContent {
    type: "article";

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

/**
 * Fields and settings specific to articles.
 */
const ArticleSchema = new Schema<IArticle>({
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
});

export default Content.discriminator<IArticle>(
    "Article",
    ArticleSchema,
    "article",
);
