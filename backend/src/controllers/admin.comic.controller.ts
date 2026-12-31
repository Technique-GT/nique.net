import type { Response } from "express";
import mongoose from "mongoose";
import type { AuthRequest } from "../middleware/auth.middleware";
import Comic, { type IComic } from "../models/Comic";
import User from "../models/User";
import { listComicsQuerySchema } from "../schemas/content.query.schema";
import {
    buildOrderedAuthors,
    getContentPagination,
    parseContentAuthors,
    resolvePublishedAt,
    slugify,
    toObjectId,
} from "../utils/content";
import { canPublishContent } from "../utils/permissions";
import { buildContentSearchFilters } from "./content.controller";

type ComicIdRequest = AuthRequest & {
    params: { id: string };
};

type ComicUser = {
    id: string;
    isAdmin: boolean;
};

const authorFields = "name profilePictureUrl";

/**
 * Generates a unique slug while preserving existing comic URLs on edits.
 */
const createComicSlug = (title: string, id: string) => {
    const base = slugify(title)
        .slice(0, 100)
        .replace(/^-+|-+$/g, "");

    return `${base || "comic"}-${id}`;
};

/**
 * Validates the authenticated user before accessing comics.
 */
const getComicUser = (req: AuthRequest, res: Response): ComicUser | null => {
    const user = req.user;

    if (
        !user ||
        typeof user === "string" ||
        typeof user.id !== "string" ||
        !toObjectId(user.id)
    ) {
        res.status(401).json({
            success: false,
            message: "Invalid user session",
        });
        return null;
    }

    return {
        id: user.id,
        isAdmin: user.isAdmin === true,
    };
};

/**
 * Restricts non-admin users to comics they own.
 */
const comicScope = (user: ComicUser) =>
    user.isAdmin ? {} : { ownerId: user.id };

/**
 * Validates and converts a comic ID.
 */
const getComicId = (req: ComicIdRequest, res: Response) => {
    const id =
        typeof req.params.id === "string" ? toObjectId(req.params.id) : null;

    if (!id) {
        res.status(400).json({
            success: false,
            message: "Invalid comic id",
        });
    }

    return id;
};

/**
 * Validates comic authors, removes duplicates and normalizes
 * their ordering.
 */
const buildAuthors = async (authors: unknown[]) => {
    const parsedAuthors = parseContentAuthors(authors);

    if (parsedAuthors.length !== authors.length) return null;

    const orderedIds = parsedAuthors
        .sort((a, b) => a.order - b.order)
        .map((author) => author.authorId.toHexString());

    const uniqueIds = [...new Set(orderedIds)];

    const count = await User.countDocuments({
        _id: { $in: uniqueIds },
    });

    if (count !== uniqueIds.length) return null;

    return buildOrderedAuthors(
        uniqueIds.map((id) => new mongoose.Types.ObjectId(id)),
    );
};

/**
 * Determines whether a comic meets publication requirements.
 */
const isReadyToPublish = (comic: IComic) =>
    Boolean(comic.imageUrl?.trim()) && comic.authors.length > 0;

/**
 * Saves a comic and handles conflicting edits.
 */
const saveComic = async (comic: IComic, res: Response) => {
    try {
        await comic.save();
        return true;
    } catch (error) {
        if (error instanceof mongoose.Error.VersionError) {
            res.status(409).json({
                success: false,
                message: "Comic was modified. Reload and try again.",
            });
            return false;
        }

        throw error;
    }
};

/**
 * Lists comics available to the current dashboard user.
 */
export const getAdminComics = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    const user = getComicUser(req, res);
    if (!user) return;

    const { page, limit, search, status, authorId } =
        listComicsQuerySchema.parse(req.query);

    const { pageNum, limitNum, skip } = getContentPagination(page, limit);

    const searchFilters = await buildContentSearchFilters(search);

    const filter = {
        ...comicScope(user),
        ...(status !== "all" ? { published: status === "published" } : {}),
        ...(authorId ? { "authors.authorId": authorId } : {}),
        ...(searchFilters.length > 0 ? { $or: searchFilters } : {}),
    };

    const [comics, total] = await Promise.all([
        Comic.find(filter)
            .populate("authors.authorId", authorFields)
            .sort({ createdAt: -1, _id: -1 })
            .skip(skip)
            .limit(limitNum)
            .lean(),
        Comic.countDocuments(filter),
    ]);

    res.json({
        success: true,
        data: comics,
        pagination: {
            page: pageNum,
            limit: limitNum,
            total,
            totalPages: Math.ceil(total / limitNum),
        },
    });
};

/**
 * Retrieves a comic for editing.
 */
export const getAdminComicById = async (
    req: ComicIdRequest,
    res: Response,
): Promise<void> => {
    const user = getComicUser(req, res);
    if (!user) return;

    const id = getComicId(req, res);
    if (!id) return;

    const comic = await Comic.findOne({
        _id: { $eq: id },
        ...comicScope(user),
    }).populate("authors.authorId", authorFields);

    if (!comic) {
        res.status(404).json({
            success: false,
            message: "Comic not found",
        });
        return;
    }

    res.json({
        success: true,
        data: comic,
    });
};

/**
 * Creates an unpublished comic owned by the current user.
 */
export const createComic = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    const user = getComicUser(req, res);
    if (!user) return;

    const { title, imageUrl, allowComments } = req.body;

    const authors = await buildAuthors(req.body.authors ?? [user.id]);

    if (!authors) {
        res.status(400).json({
            success: false,
            message: "Invalid comic authors",
        });
        return;
    }

    const id = new mongoose.Types.ObjectId();

    const comic = await Comic.create({
        _id: id,
        title,
        slug: createComicSlug(title, id.toHexString()),
        authors,
        ownerId: user.id,
        imageUrl,
        published: false,
        publishedAt: null,
        allowComments: allowComments ?? true,
    });

    await comic.populate("authors.authorId", authorFields);

    res.status(201).json({
        success: true,
        data: comic,
    });
};

/**
 * Updates a comic without changing its URL slug.
 */
export const updateComic = async (
    req: ComicIdRequest,
    res: Response,
): Promise<void> => {
    const user = getComicUser(req, res);
    if (!user) return;

    const id = getComicId(req, res);
    if (!id) return;

    const comic = await Comic.findOne({
        _id: { $eq: id },
        ...comicScope(user),
    });

    if (!comic) {
        res.status(404).json({
            success: false,
            message: "Comic not found",
        });
        return;
    }

    if (comic.published && !user.isAdmin) {
        res.status(403).json({
            success: false,
            message: "Only admins can edit published comics",
        });
        return;
    }

    const { title, authors, imageUrl, allowComments } = req.body;

    if (title !== undefined) comic.title = title;
    if (imageUrl !== undefined) comic.imageUrl = imageUrl;
    if (allowComments !== undefined) {
        comic.allowComments = allowComments;
    }

    if (authors !== undefined) {
        const updatedAuthors = await buildAuthors(authors);

        if (!updatedAuthors) {
            res.status(400).json({
                success: false,
                message: "Invalid comic authors",
            });
            return;
        }

        comic.authors = updatedAuthors;
    }

    if (comic.published && !isReadyToPublish(comic)) {
        res.status(400).json({
            success: false,
            message: "Published comics require an image and an author",
        });
        return;
    }

    if (!(await saveComic(comic, res))) return;

    await comic.populate("authors.authorId", authorFields);

    res.json({
        success: true,
        data: comic,
    });
};

/**
 * Publishes or unpublishes a comic.
 */
export const updateComicStatus = async (
    req: ComicIdRequest,
    res: Response,
): Promise<void> => {
    const user = getComicUser(req, res);
    if (!user) return;

    if (!canPublishContent(user)) {
        res.status(403).json({
            success: false,
            message: "Only admins can publish or unpublish comics",
        });
        return;
    }

    const id = getComicId(req, res);
    if (!id) return;

    const comic = await Comic.findOne({
        _id: { $eq: id },
    });

    if (!comic) {
        res.status(404).json({
            success: false,
            message: "Comic not found",
        });
        return;
    }

    const { published } = req.body;

    if (published && !isReadyToPublish(comic)) {
        res.status(400).json({
            success: false,
            message: "A comic needs an image and an author before publishing",
        });
        return;
    }

    comic.published = published;
    comic.publishedAt = resolvePublishedAt(published, comic.publishedAt);

    if (!(await saveComic(comic, res))) return;

    res.json({
        success: true,
        data: comic,
    });
};

/**
 * Deletes a comic if permitted by the user's role and ownership.
 */
export const deleteComic = async (
    req: ComicIdRequest,
    res: Response,
): Promise<void> => {
    const user = getComicUser(req, res);
    if (!user) return;

    const id = getComicId(req, res);
    if (!id) return;

    const comic = await Comic.findOneAndDelete({
        _id: { $eq: id },
        ...comicScope(user),
        ...(user.isAdmin ? {} : { published: false }),
    });

    if (!comic) {
        res.status(404).json({
            success: false,
            message: "Comic not found or cannot be deleted",
        });
        return;
    }

    res.json({
        success: true,
        message: "Comic deleted successfully",
    });
};
