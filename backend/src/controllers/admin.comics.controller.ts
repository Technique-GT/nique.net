import type { Response } from "express";
import mongoose from "mongoose";
import type { AuthRequest } from "../middleware/auth.middleware";
import Comic, { type IComic } from "../models/Comic";
import Comment from "../models/Comment";
import CommentReaction from "../models/CommentReaction";
import User from "../models/User";
import { listComicsQuerySchema } from "../schemas/comic.query.schema";

type ComicIdRequest = AuthRequest & {
    params: { id: string };
};

/** Generates a unique, URL-friendly slug for a comic. */
const createComicSlug = (title: string, id: string) => {
    const base = title
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9\s-]/g, "")
        .replace(/\s+/g, "-")
        .replace(/-+/g, "-")
        .slice(0, 100)
        .replace(/^-+|-+$/g, "");

    return `${base || "comic"}-${id}`;
};

/** Restricts non-admin users to comics they own. */
const comicScope = (req: AuthRequest) =>
    req.user.isAdmin ? {} : { ownerId: req.user.id };

/** Validates author IDs and preserves their assigned order. */
const buildAuthors = async (ids: string[]) => {
    const uniqueIds = [...new Set(ids.map((id) => id.toLowerCase()))];

    const count = await User.countDocuments({
        _id: { $in: uniqueIds },
    });

    if (count !== uniqueIds.length) return null;

    return uniqueIds.map((id, order) => ({
        authorId: new mongoose.Types.ObjectId(id),
        order,
    }));
};

/** Checks whether a comic has everything required for publication. */
const isReadyToPublish = (comic: IComic) =>
    Boolean(comic.imageUrl?.trim()) && comic.authors.length > 0;

/** Saves changes and handles conflicting edits. */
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

/** Lists comics for the dashboard with search and pagination. */
export const getAdminComics = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    const { page, limit, search, status, authorId } =
        listComicsQuerySchema.parse(req.query);

    const searchFilter = search
        ? new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i")
        : null;

    const matchingUsers = searchFilter
        ? await User.find({ name: searchFilter }).select("_id").lean()
        : [];

    const filter = {
        ...comicScope(req),
        ...(status !== "all" ? { published: status === "published" } : {}),
        ...(authorId ? { "authors.authorId": authorId } : {}),
        ...(searchFilter
            ? {
                  $or: [
                      { title: searchFilter },
                      {
                          "authors.authorId": {
                              $in: matchingUsers.map((user) => user._id),
                          },
                      },
                  ],
              }
            : {}),
    };

    const [comics, total] = await Promise.all([
        Comic.find(filter)
            .populate("authors.authorId", "name profilePictureUrl")
            .sort({ createdAt: -1, _id: -1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .lean(),
        Comic.countDocuments(filter),
    ]);

    res.json({
        success: true,
        data: comics,
        pagination: {
            page,
            limit,
            total,
            totalPages: Math.ceil(total / limit),
        },
    });
};

/** Retrieves an existing comic for editing. */
export const getAdminComicById = async (
    req: ComicIdRequest,
    res: Response,
): Promise<void> => {
    if (
        typeof req.params.id !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(req.params.id)
    ) {
        res.status(400).json({
            success: false,
            message: "Invalid comic id",
        });
        return;
    }

    const comicId = new mongoose.Types.ObjectId(req.params.id);

    const comic = await Comic.findOne({
        _id: { $eq: comicId },
        ...comicScope(req),
    }).populate("authors.authorId", "name profilePictureUrl");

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

/** Creates a new unpublished comic owned by the current user. */
export const createComic = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    const { title, imageUrl, allowComments } = req.body;

    const authors = await buildAuthors(req.body.authors ?? [req.user.id]);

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
        ownerId: req.user.id,
        imageUrl,
        published: false,
        publishedAt: null,
        allowComments: allowComments ?? true,
    });

    await comic.populate("authors.authorId", "name profilePictureUrl");

    res.status(201).json({
        success: true,
        data: comic,
    });
};

/** Updates a comic without changing its existing URL slug. */
export const updateComic = async (
    req: ComicIdRequest,
    res: Response,
): Promise<void> => {
    if (
        typeof req.params.id !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(req.params.id)
    ) {
        res.status(400).json({
            success: false,
            message: "Invalid comic id",
        });
        return;
    }

    const comicId = new mongoose.Types.ObjectId(req.params.id);

    const comic = await Comic.findOne({
        _id: { $eq: comicId },
        ...comicScope(req),
    });

    if (!comic) {
        res.status(404).json({
            success: false,
            message: "Comic not found",
        });
        return;
    }

    if (comic.published && !req.user.isAdmin) {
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

    await comic.populate("authors.authorId", "name profilePictureUrl");

    res.json({
        success: true,
        data: comic,
    });
};

/** Publishes or unpublishes a comic. Restricted to admins by the route. */
export const updateComicStatus = async (
    req: ComicIdRequest,
    res: Response,
): Promise<void> => {
    if (
        typeof req.params.id !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(req.params.id)
    ) {
        res.status(400).json({
            success: false,
            message: "Invalid comic id",
        });
        return;
    }

    const comicId = new mongoose.Types.ObjectId(req.params.id);

    const comic = await Comic.findOne({
        _id: { $eq: comicId },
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
    comic.publishedAt = published ? (comic.publishedAt ?? new Date()) : null;

    if (!(await saveComic(comic, res))) return;

    res.json({
        success: true,
        data: comic,
    });
};

/** Deletes a comic and its associated comments and reactions. */
export const deleteComic = async (
    req: ComicIdRequest,
    res: Response,
): Promise<void> => {
    if (
        typeof req.params.id !== "string" ||
        !/^[a-fA-F0-9]{24}$/.test(req.params.id)
    ) {
        res.status(400).json({
            success: false,
            message: "Invalid comic id",
        });
        return;
    }

    const comicId = new mongoose.Types.ObjectId(req.params.id);
    const comic = await Comic.findOneAndDelete({
        _id: { $eq: comicId },
        ...comicScope(req),
        ...(req.user.isAdmin ? {} : { published: false }),
    });

    if (!comic) {
        res.status(404).json({
            success: false,
            message: "Comic not found or cannot be deleted",
        });
        return;
    }

    // Find all comments and replies belonging to the comic.
    const comments = await Comment.find({
        comicId: comic._id,
    })
        .select("_id")
        .lean();

    const commentIds = comments.map((comment) => comment._id);

    // Remove reactions before deleting the associated comments.
    if (commentIds.length > 0) {
        await CommentReaction.deleteMany({
            commentId: { $in: commentIds },
        });
    }

    await Comment.deleteMany({
        comicId: comic._id,
    });

    res.json({
        success: true,
        message: "Comic deleted successfully",
    });
};
