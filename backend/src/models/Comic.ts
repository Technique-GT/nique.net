import { Schema } from "mongoose";
import Content, { type IContent } from "./Content";

export interface IComic extends IContent {
    type: "comic";
    imageUrl?: string;
}

/**
 * Fields specific to comics.
 */
const ComicSchema = new Schema<IComic>({
    imageUrl: {
        type: String,
        trim: true,
    },
});

export default Content.discriminator<IComic>("Comic", ComicSchema, "comic");
