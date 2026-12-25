import type { NextFunction, Request, Response } from "express";
import Comic from "../models/Comic";
import { publishedComicsQuerySchema } from "../schemas/comic.query.schema";

/**
 * Retrieves a paginated list of published comics, newest first.
 * Can optionally filter comics by their author.
 *
 * @param req - Request containing pagination and author filters.
 * @param res - Response containing comics and pagination information.
 * @param next - Express error handler callback.
 */
export const getPublishedComics = async (
    req: Request,
    res: Response,
    next: NextFunction,
): Promise<void> => {
    try {
        const { page, limit, authorId } = publishedComicsQuerySchema.parse(
            req.query,
        );

        const filter = {
            published: true,
            ...(authorId ? { "authors.authorId": authorId } : {}),
        };

        const [comics, total] = await Promise.all([
            Comic.find(filter)
                .select("title slug authors imageUrl publishedAt allowComments")
                .populate("authors.authorId", "name")
                .sort({ publishedAt: -1, _id: -1 })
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
    } catch (error) {
        next(error);
    }
};

/**
 * Retrieves a single published comic using its URL slug.
 *
 * @param req - Request containing the comic slug.
 * @param res - Response containing the comic.
 * @param next - Express error handler callback.
 */
export const getComicBySlug = async (
    req: Request<{ slug: string }>,
    res: Response,
    next: NextFunction,
): Promise<void> => {
    try {
        const comic = await Comic.findOne({
            slug: { $eq: req.params.slug },
            published: true,
        })
            .select("title slug authors imageUrl publishedAt allowComments")
            .populate("authors.authorId", "name")
            .lean();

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
    } catch (error) {
        next(error);
    }
};
