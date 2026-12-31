import type { Request, Response } from "express";
import Comic from "../models/Comic";
import { publishedComicsQuerySchema } from "../schemas/content.query.schema";
import { getContentPagination } from "../utils/content";

const publicComicFields =
    "title slug authors imageUrl publishedAt allowComments";

/**
 * Retrieves published comics with pagination and optional author filtering.
 */
export const getPublishedComics = async (
    req: Request,
    res: Response,
): Promise<void> => {
    const { page, limit, authorId } = publishedComicsQuerySchema.parse(
        req.query,
    );

    const { pageNum, limitNum, skip } = getContentPagination(page, limit, 24);

    const filter = {
        published: true,
        ...(authorId ? { "authors.authorId": authorId } : {}),
    };

    const [comics, total] = await Promise.all([
        Comic.find(filter)
            .select(publicComicFields)
            .populate("authors.authorId", "name")
            .sort({ publishedAt: -1, _id: -1 })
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
 * Retrieves an individual published comic by its slug.
 */
export const getComicBySlug = async (
    req: Request<{ slug: string }>,
    res: Response,
): Promise<void> => {
    const comic = await Comic.findOne({
        slug: { $eq: req.params.slug },
        published: true,
    })
        .select(publicComicFields)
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
};
