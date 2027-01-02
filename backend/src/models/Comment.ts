import mongoose, { type Document, Schema } from "mongoose";

/**
 * A comment or reply associated with any publishable content type.
 */
interface IComment extends Document {
    contentId: mongoose.Types.ObjectId;
    parentCommentId?: mongoose.Types.ObjectId;
    content: string;
    username: string;
    thumbsUp: number;
    thumbsDown: number;
    approved: boolean;
    createdAt: Date;
    updatedAt: Date;
}

const CommentSchema = new Schema<IComment>(
    {
        contentId: {
            type: Schema.Types.ObjectId,
            ref: "Content",
            required: true,
            index: true,
        },
        parentCommentId: {
            type: Schema.Types.ObjectId,
            ref: "Comment",
            required: false,
        },
        content: {
            type: String,
            required: true,
            trim: true,
            maxlength: 1000,
        },
        username: {
            type: String,
            required: true,
            trim: true,
        },
        thumbsUp: {
            type: Number,
            required: true,
            default: 0,
        },
        thumbsDown: {
            type: Number,
            required: true,
            default: 0,
        },
        approved: {
            type: Boolean,
            required: true,
            default: false,
        },
    },
    {
        timestamps: true,
    },
);

CommentSchema.index({ contentId: 1, createdAt: 1 });

export default mongoose.model<IComment>("Comment", CommentSchema);
