import mongoose, { type Document, Schema } from "mongoose";

type AuthorRef = {
    authorId: mongoose.Types.ObjectId;
    order: number;
};

/**
 * Fields shared by all publishable content types.
 */
export interface IContent extends Document {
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
 * Reusable Mongoose fields for content models.
 */
export const contentFields = {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    slug: { type: String, required: true, trim: true },

    authors: { type: [AuthorRefSchema], required: true, default: [] },
    ownerId: { type: Schema.Types.ObjectId, ref: "User", required: true },

    published: { type: Boolean, required: true, default: false },
    publishedAt: { type: Date, required: false, default: null },

    allowComments: { type: Boolean, required: true, default: true },
};
