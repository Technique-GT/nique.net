import { Router } from "express";
import {
    createComic,
    deleteComic,
    getAdminComicById,
    getAdminComics,
    updateComic,
    updateComicStatus,
} from "../controllers/admin.comic.controller";
import { adminMiddleware } from "../middleware/admin.middleware";
import { authMiddleware } from "../middleware/auth.middleware";
import {
    validateBody,
    validateParams,
    validateQuery,
} from "../middleware/validate.middleware";
import {
    createComicBodySchema,
    updateComicBodySchema,
    updateComicStatusBodySchema,
} from "../schemas/content.mutate.schema";
import { listComicsQuerySchema } from "../schemas/content.query.schema";
import { idParamSchema } from "../schemas/params.schema";

const router = Router();

router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
});

// Require authentication for all dashboard comic routes.
router.use(authMiddleware);

router.get("/", validateQuery(listComicsQuerySchema), getAdminComics);

router.post("/", validateBody(createComicBodySchema), createComic);

router.get("/:id", validateParams(idParamSchema), getAdminComicById);

router.put(
    "/:id",
    validateParams(idParamSchema),
    validateBody(updateComicBodySchema),
    updateComic,
);

router.patch(
    "/:id/status",
    adminMiddleware,
    validateParams(idParamSchema),
    validateBody(updateComicStatusBodySchema),
    updateComicStatus,
);

router.delete("/:id", validateParams(idParamSchema), deleteComic);

export default router;
