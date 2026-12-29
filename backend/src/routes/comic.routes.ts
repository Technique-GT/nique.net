import { Router } from "express";

import {
    getComicBySlug,
    getPublishedComics,
} from "../controllers/comic.controller";
import {
    validateParams,
    validateQuery,
} from "../middleware/validate.middleware";
import { publishedComicsQuerySchema } from "../schemas/comic.query.schema";
import { slugParamSchema } from "../schemas/params.schema";

const router = Router();

// Public routes (read-only, published comics only)

router.get(
    "/published",
    validateQuery(publishedComicsQuerySchema),
    getPublishedComics,
);

router.get("/slug/:slug", validateParams(slugParamSchema), getComicBySlug);

export default router;
