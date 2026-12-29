import type { Response } from "express";
import mongoose from "mongoose";
import sharp from "sharp";
import { v4 as uuidv4 } from "uuid";
import type { AuthRequest } from "../middleware/auth.middleware";
import Article from "../models/Article";
import Comic from "../models/Comic";
import MediaAsset from "../models/MediaAsset";
import { CloudflareCacheService } from "../services/cloudflare-cache.service";
import { env } from "../utils/env";
import { processImageVariants } from "../utils/image-processing";
import { deleteFromR2, listR2Objects, uploadToR2 } from "../utils/r2";

const ALLOWED_TYPES = new Set([
    "image/jpeg",
    "image/png",
    "image/gif",
    "image/webp",
    "image/svg+xml",
]);

const MAX_SIZE = 10 * 1024 * 1024;
const MAX_LIST_LIMIT = 100;
const DEFAULT_LIST_LIMIT = 24;
const SYNC_BATCH_SIZE = 1000;
const SYNC_COOLDOWN_MS = 2 * 60 * 1000;
const DEFAULT_USAGE_LIMIT = 10;
const MAX_USAGE_LIMIT = 50;

const IMAGE_EXTENSIONS = new Set([
    ".jpg",
    ".jpeg",
    ".png",
    ".gif",
    ".webp",
    ".svg",
    ".avif",
]);

let syncPromise: Promise<void> | null = null;
let lastSyncAt = 0;

type SortBy = "date" | "size";
type SortDir = "asc" | "desc";

type MediaCursor = {
    sortBy: SortBy;
    sortDir: SortDir;
    q: string;
    lastSortValue: string | number;
    lastId: string;
};

type UsagePagination = {
    total: number;
    comicCount: number;
    page: number;
    pages: number;
    limit: number;
};

function isImageKey(key: string): boolean {
    const lower = key.toLowerCase();
    return Array.from(IMAGE_EXTENSIONS).some((ext) => lower.endsWith(ext));
}

function buildMediaUrl(key: string): string {
    return `${(env.R2_PUBLIC_URL || "").replace(/\/$/, "")}/${key}`;
}

function getBaseFileName(key: string): string {
    return key.split("/").pop() || key;
}

function normalizeQuery(query: unknown): string {
    if (typeof query !== "string") return "";
    return query.trim().toLowerCase();
}

function parsePositiveInt(input: unknown, fallback: number): number {
    const parsed = Number(input);
    if (Number.isNaN(parsed)) return fallback;
    return Math.max(Math.floor(parsed), 1);
}

function parseObjectId(id: unknown): mongoose.Types.ObjectId | null {
    if (typeof id !== "string" || !mongoose.Types.ObjectId.isValid(id))
        return null;
    return new mongoose.Types.ObjectId(id);
}

function escapeRegex(value: string): string {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizePurgeUrl(rawUrl: string): string {
    try {
        const parsed = new URL(rawUrl);
        const normalizedPath = parsed.pathname
            .split("/")
            .map((segment, index) => {
                if (index === 0 || segment.length === 0) return segment;
                try {
                    return encodeURIComponent(decodeURIComponent(segment));
                } catch {
                    return encodeURIComponent(segment);
                }
            })
            .join("/");

        parsed.pathname = normalizedPath;
        return parsed.toString();
    } catch {
        return rawUrl;
    }
}

function encodeCursor(cursor: MediaCursor): string {
    return Buffer.from(JSON.stringify(cursor)).toString("base64url");
}

function decodeCursor(raw?: string): {
    sortBy: SortBy;
    sortDir: SortDir;
    q: string;
    lastSortValue: string | number;
    lastId: mongoose.Types.ObjectId;
} | null {
    if (!raw) return null;

    try {
        const parsed = JSON.parse(
            Buffer.from(raw, "base64url").toString("utf8"),
        ) as MediaCursor;
        if (parsed.sortBy !== "date" && parsed.sortBy !== "size") return null;
        if (parsed.sortDir !== "asc" && parsed.sortDir !== "desc") return null;
        if (typeof parsed.q !== "string") return null;
        if (!mongoose.Types.ObjectId.isValid(parsed.lastId)) return null;
        if (parsed.sortBy === "date") {
            const date = new Date(String(parsed.lastSortValue));
            if (Number.isNaN(date.getTime())) return null;
        }
        if (
            parsed.sortBy === "size" &&
            typeof parsed.lastSortValue !== "number"
        )
            return null;

        return {
            sortBy: parsed.sortBy,
            sortDir: parsed.sortDir,
            q: parsed.q,
            lastSortValue: parsed.lastSortValue,
            lastId: new mongoose.Types.ObjectId(parsed.lastId),
        };
    } catch {
        return null;
    }
}

async function syncMediaIndexFromR2(): Promise<void> {
    let cursor: string | undefined;

    do {
        const page = await listR2Objects({
            limit: SYNC_BATCH_SIZE,
            ...(cursor ? { cursor } : {}),
        });

        // explicitly ignore the '/variants/' folder
        const imageObjects = page.items.filter(
            (item) => isImageKey(item.key) && !item.key.includes("/variants/"),
        );

        if (imageObjects.length > 0) {
            const now = new Date();
            await MediaAsset.bulkWrite(
                imageObjects.map((item) => {
                    const setPayload: Record<string, unknown> = {
                        key: item.key,
                        fileName: getBaseFileName(item.key),
                        fileNameLower: getBaseFileName(item.key).toLowerCase(),
                        url: buildMediaUrl(item.key),
                        size: item.size,
                        uploadedAt: item.lastModified ?? now,
                    };
                    if (item.etag !== undefined) setPayload.etag = item.etag;
                    if (item.lastModified !== undefined) {
                        setPayload.lastModified = item.lastModified;
                    }

                    return {
                        updateOne: {
                            filter: { key: item.key },
                            update: {
                                $set: setPayload,
                            },
                            upsert: true,
                        },
                    };
                }),
                { ordered: false },
            );
        }

        cursor = page.nextCursor ?? undefined;
    } while (cursor);
}

async function ensureMediaIndexFresh(force = false): Promise<void> {
    const isFresh = Date.now() - lastSyncAt < SYNC_COOLDOWN_MS;
    if (!force && isFresh) return;

    if (!syncPromise) {
        syncPromise = syncMediaIndexFromR2()
            .then(() => {
                lastSyncAt = Date.now();
            })
            .catch((error) => {
                console.error("Media index sync failed:", error);
            })
            .finally(() => {
                syncPromise = null;
            });
    }

    if (force) {
        await syncPromise;
    }
}

/** Retrieves articles and comics that reference a media asset. */
async function getMediaUsageByUrl(params: {
    mediaUrl: string;
    variantUrls?: string[];
    page: number;
    limit: number;
}) {
    const { mediaUrl, variantUrls = [], page, limit } = params;
    const skip = (page - 1) * limit;

    const articleFilter = {
        featuredMediaUrl: mediaUrl,
    };

    const comicFilter = {
        imageUrl: {
            $in: [mediaUrl, ...variantUrls].map(
                (url) => new RegExp(`^${escapeRegex(url)}(?:[?#].*)?$`),
            ),
        },
    };

    const [articleCount, comicCount] = await Promise.all([
        Article.countDocuments(articleFilter),
        Comic.countDocuments(comicFilter),
    ]);

    const articleLimit = Math.min(limit, Math.max(0, articleCount - skip));

    const comicLimit = limit - articleLimit;
    const comicSkip = Math.max(0, skip - articleCount);

    const [articles, comics] = await Promise.all([
        articleLimit > 0
            ? Article.find(articleFilter)
                  .select("_id title slug published updatedAt reviewStatus")
                  .sort({ updatedAt: -1, _id: -1 })
                  .skip(skip)
                  .limit(articleLimit)
                  .lean()
            : Promise.resolve([]),

        comicLimit > 0
            ? Comic.find(comicFilter)
                  .select("_id title slug published updatedAt")
                  .sort({ updatedAt: -1, _id: -1 })
                  .skip(comicSkip)
                  .limit(comicLimit)
                  .lean()
            : Promise.resolve([]),
    ]);

    const total = articleCount + comicCount;

    const pagination: UsagePagination = {
        total,
        comicCount,
        page,
        pages: Math.ceil(total / limit),
        limit,
    };

    return {
        items: [
            ...articles.map((article) => ({
                _id: String(article._id),
                type: "article" as const,
                title: article.title,
                slug: article.slug,
                published: !!article.published,
                updatedAt: article.updatedAt,
                reviewStatus: article.reviewStatus,
            })),

            ...comics.map((comic) => ({
                _id: String(comic._id),
                type: "comic" as const,
                title: comic.title,
                slug: comic.slug,
                published: !!comic.published,
                updatedAt: comic.updatedAt,
            })),
        ],
        pagination,
    };
}

export const uploadMedia = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const file = req.file;

        if (!file) {
            res.status(400).json({
                success: false,
                message: "No file provided",
            });
            return;
        }

        if (!ALLOWED_TYPES.has(file.mimetype)) {
            res.status(400).json({
                success: false,
                message:
                    "Invalid file type. Allowed: JPEG, PNG, GIF, WebP, SVG.",
            });
            return;
        }

        if (file.size > MAX_SIZE) {
            res.status(400).json({
                success: false,
                message: "File too large. Maximum size is 10 MB.",
            });
            return;
        }

        const now = new Date();
        const year = now.getFullYear();
        const month = String(now.getMonth() + 1).padStart(2, "0");
        const uniqueId = uuidv4();

        const sanitizedName = file.originalname
            .replace(/[^a-zA-Z0-9._-]/g, "_")
            .replace(/_{2,}/g, "_")
            .toLowerCase();

        let masterBuffer = file.buffer;
        const masterContentType = file.mimetype;

        try {
            const transformer = sharp(file.buffer)
                .withMetadata()
                .resize(2000, 2000, {
                    fit: "inside",
                    withoutEnlargement: true,
                });

            if (file.mimetype === "image/jpeg") {
                masterBuffer = await transformer
                    .jpeg({ quality: 85, progressive: true })
                    .toBuffer();
            } else if (file.mimetype === "image/png") {
                masterBuffer = await transformer
                    .png({ quality: 85 })
                    .toBuffer();
            } else if (file.mimetype === "image/webp") {
                masterBuffer = await transformer
                    .webp({ quality: 85 })
                    .toBuffer();
            } else if (file.mimetype === "image/avif") {
                masterBuffer = await transformer
                    .avif({ quality: 65 })
                    .toBuffer();
            } else {
                masterBuffer = await transformer.toBuffer();
            }
        } catch (compressError) {
            console.error(
                "Master image compression failed, falling back to raw buffer:",
                compressError,
            );
        }

        const masterKey = `${year}/${month}/${uniqueId}/master_${sanitizedName}`;
        const masterUrl = await uploadToR2(
            masterBuffer,
            masterKey,
            masterContentType,
        );

        const processedVariants = await processImageVariants(file.buffer);
        const uploadedVariants = [];

        // using sequential looping because `Promise.all` would attempt to upload
        // all 9 images to Cloudflare at the same time
        for (const variant of processedVariants) {
            const variantKey = `${year}/${month}/${uniqueId}/variants/${variant.width}w.${variant.format}`;
            const variantUrl = await uploadToR2(
                variant.buffer,
                variantKey,
                variant.mimeType,
            );

            uploadedVariants.push({
                width: variant.width,
                format: variant.format,
                key: variantKey,
                url: variantUrl,
                size: variant.size,
            });
        }

        const nowForMeta = new Date();

        await MediaAsset.updateOne(
            { key: masterKey },
            {
                $set: {
                    key: masterKey,
                    fileName: file.originalname,
                    fileNameLower: file.originalname.toLowerCase(),
                    url: masterUrl,
                    contentType: masterContentType,
                    size: masterBuffer.length,
                    variants: uploadedVariants,
                    uploadedAt: nowForMeta,
                    lastModified: nowForMeta,
                },
            },
            { upsert: true },
        );

        res.json({
            success: true,
            data: {
                url: masterUrl,
                key: masterKey,
                variants: uploadedVariants,
            },
        });
    } catch (error: any) {
        console.error("Media upload failed:", error);
        res.status(500).json({ success: false, message: "Upload failed" });
    }
};

export const listMediaImages = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const limitRaw = Number(req.query.limit);
        const limit = Math.min(
            Math.max(Number.isNaN(limitRaw) ? DEFAULT_LIST_LIMIT : limitRaw, 1),
            MAX_LIST_LIMIT,
        );
        const cursorRaw =
            typeof req.query.cursor === "string" ? req.query.cursor : undefined;
        const forceSync = req.query.refresh === "true";
        const q = normalizeQuery(req.query.q);
        const sortByRaw =
            typeof req.query.sortBy === "string" ? req.query.sortBy : "date";
        const sortDirRaw =
            typeof req.query.sortDir === "string" ? req.query.sortDir : "desc";
        const sortBy: SortBy = sortByRaw === "size" ? "size" : "date";
        const sortDir: SortDir = sortDirRaw === "asc" ? "asc" : "desc";
        const cursor = decodeCursor(cursorRaw);

        if (cursorRaw && !cursor) {
            res.status(400).json({ success: false, message: "Invalid cursor" });
            return;
        }
        if (
            cursor &&
            (cursor.sortBy !== sortBy ||
                cursor.sortDir !== sortDir ||
                cursor.q !== q)
        ) {
            res.status(400).json({
                success: false,
                message: "Cursor does not match current search/sort",
            });
            return;
        }

        await ensureMediaIndexFresh(forceSync);

        const sortField = sortBy === "size" ? "size" : "uploadedAt";
        const sortDirection = sortDir === "asc" ? 1 : -1;
        const sort = {
            [sortField]: sortDirection,
            _id: sortDirection,
        } as Record<string, 1 | -1>;

        const filterClauses: Record<string, unknown>[] = [];
        if (q) {
            filterClauses.push({
                fileNameLower: { $regex: escapeRegex(q) },
            });
        }

        if (cursor) {
            const comparison = sortDir === "asc" ? "$gt" : "$lt";
            if (sortBy === "date") {
                const cursorDate = new Date(String(cursor.lastSortValue));
                filterClauses.push({
                    $or: [
                        { uploadedAt: { [comparison]: cursorDate } },
                        {
                            uploadedAt: cursorDate,
                            _id: { [comparison]: cursor.lastId },
                        },
                    ],
                });
            } else {
                const cursorSize = Number(cursor.lastSortValue);
                filterClauses.push({
                    $or: [
                        { size: { [comparison]: cursorSize } },
                        {
                            size: cursorSize,
                            _id: { [comparison]: cursor.lastId },
                        },
                    ],
                });
            }
        }

        let filter: Record<string, unknown> = {};
        if (filterClauses.length === 1) {
            filter = filterClauses[0] as Record<string, unknown>;
        } else if (filterClauses.length > 1) {
            filter = { $and: filterClauses };
        }

        const rows = await MediaAsset.find(filter)
            .sort(sort)
            .limit(limit + 1)
            .lean();

        const hasMore = rows.length > limit;
        const page = hasMore ? rows.slice(0, limit) : rows;
        const last = page[page.length - 1];
        const nextCursor =
            hasMore && last
                ? encodeCursor({
                      sortBy,
                      sortDir,
                      q,
                      lastSortValue:
                          sortBy === "date"
                              ? new Date(last.uploadedAt).toISOString()
                              : last.size,
                      lastId: String(last._id),
                  })
                : null;

        const data = page.map((item) => ({
            _id: String(item._id),
            key: item.key,
            fileName: item.fileName,
            url: item.url,
            contentType: item.contentType,
            size: item.size,
            etag: item.etag,
            uploadedAt: item.uploadedAt,
            lastModified: item.lastModified ?? item.uploadedAt,
            variants: item.variants || [],
        }));

        res.json({
            success: true,
            data,
            pagination: {
                limit,
                hasMore,
                nextCursor,
            },
        });
    } catch (error: any) {
        console.error("Failed to list media images:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load images",
        });
    }
};

export const getMediaImageUsage = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const mediaId = parseObjectId(req.params.id);
        if (!mediaId) {
            res.status(400).json({
                success: false,
                message: "Invalid media id",
            });
            return;
        }

        const media = await MediaAsset.findById(mediaId).lean();
        if (!media) {
            res.status(404).json({
                success: false,
                message: "Media not found",
            });
            return;
        }

        const page = parsePositiveInt(req.query.page, 1);
        const limit = Math.min(
            parsePositiveInt(req.query.limit, DEFAULT_USAGE_LIMIT),
            MAX_USAGE_LIMIT,
        );
        const usage = await getMediaUsageByUrl({
            mediaUrl: media.url,
            variantUrls: media.variants?.map((variant) => variant.url),
            page,
            limit,
        });

        res.json({
            success: true,
            data: usage.items,
            pagination: usage.pagination,
        });
    } catch (error: any) {
        console.error("Failed to fetch media usage:", error);
        res.status(500).json({
            success: false,
            message: "Failed to load media usage",
        });
    }
};

export const deleteMediaImage = async (
    req: AuthRequest,
    res: Response,
): Promise<void> => {
    try {
        const mediaId = parseObjectId(req.params.id);
        if (!mediaId) {
            res.status(400).json({
                success: false,
                message: "Invalid media id",
            });
            return;
        }

        const media = await MediaAsset.findById(mediaId).lean();
        if (!media) {
            res.status(404).json({
                success: false,
                message: "Media not found",
            });
            return;
        }

        const confirmInUse =
            req.query.confirmInUse === "true" || req.query.confirmInUse === "1";
        const usage = await getMediaUsageByUrl({
            mediaUrl: media.url,
            variantUrls: media.variants?.map((variant) => variant.url),
            page: 1,
            limit: DEFAULT_USAGE_LIMIT,
        });

        if (usage.pagination.comicCount > 0) {
            res.status(409).json({
                success: false,
                message: "Image is currently used by existing comics",
                data: usage.items,
                pagination: usage.pagination,
            });
            return;
        }

        if (usage.pagination.total > 0 && !confirmInUse) {
            res.status(409).json({
                success: false,
                message: "Image is currently used by existing articles",
                data: usage.items,
                pagination: usage.pagination,
            });
            return;
        }

        // delete the master image
        await deleteFromR2(media.key);

        // go over the variants array and tell Cloudflare R2 to delete those too
        if (media.variants && media.variants.length > 0) {
            await Promise.all(
                media.variants.map((variant) => deleteFromR2(variant.key)),
            );
        }

        await MediaAsset.deleteOne({ _id: mediaId });
        try {
            // ping the Cloudflare API to purge the master URL and all variant URLs from the cache
            const urlsToPurge = [
                normalizePurgeUrl(media.url),
                ...(media.variants
                    ? media.variants.map((v) => normalizePurgeUrl(v.url))
                    : []),
            ];
            await CloudflareCacheService.purgeUrls(urlsToPurge);
        } catch (purgeError) {
            console.error(
                "Cloudflare media purge failed after delete:",
                purgeError,
            );
        }

        res.json({
            success: true,
            data: {
                _id: String(media._id),
                key: media.key,
                url: media.url,
                usageCount: usage.pagination.total,
            },
        });
    } catch (error: any) {
        console.error("Failed to delete media image:", error);
        res.status(500).json({
            success: false,
            message: "Failed to delete image",
        });
    }
};
