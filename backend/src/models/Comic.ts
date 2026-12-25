import mongoose, { type Document, Schema } from "mongoose";

type AuthorRef = {
    authorId: mongoose.Types.ObjectId;
    order: number;
};

export interface IComic extends Document {
    title: string;
    slug: string;

    authors: AuthorRef[];
    ownerId: mongoose.Types.ObjectId;

    imageUrl?: string;

    published: boolean;
    publishedAt: Date | null;

    createdAt: Date;
    updatedAt: Date;

    allowComments: boolean;
}

const AuthorRefSchema = new Schema<AuthorRef>(
    {
        authorId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        order: {
            type: Number,
            required: true,
        },
    },
    { _id: false },
);

const ComicSchema = new Schema<IComic>(
    {
        title: {
            type: String,
            required: true,
            trim: true,
            maxlength: 200,
        },
        slug: {
            type: String,
            required: true,
            trim: true,
        },

        authors: {
            type: [AuthorRefSchema],
            required: true,
            default: [],
        },
        ownerId: {
            type: Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },

        imageUrl: {
            type: String,
            trim: true,
        },

        published: {
            type: Boolean,
            required: true,
            default: false,
        },
        publishedAt: {
            type: Date,
            default: null,
        },
        allowComments: {
            type: Boolean,
            default: true,
        },
    },
    {
        timestamps: true,
        optimisticConcurrency: true,
    },
);

ComicSchema.index({ slug: 1 }, { unique: true });
ComicSchema.index({ published: 1, publishedAt: -1 });
ComicSchema.index({
    "authors.authorId": 1,
    published: 1,
    publishedAt: -1,
});
ComicSchema.index({ imageUrl: 1 }, { sparse: true });
ComicSchema.index({ createdAt: -1 });

export default mongoose.model<IComic>("Comic", ComicSchema);
