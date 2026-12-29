import { Router } from "express";
import {
    createComic,
    deleteComic,
    getAdminComicById,
    getAdminComics,
    updateComic,
    updateComicStatus,
} from "../controllers/admin.comics.controller";
import { adminMiddleware } from "../middleware/admin.middleware";
import {
    type AuthRequest,
    authMiddleware,
} from "../middleware/auth.middleware";
import {
    validateBody,
    validateParams,
    validateQuery,
} from "../middleware/validate.middleware";
import {
    createComicBodySchema,
    updateComicBodySchema,
    updateComicStatusBodySchema,
} from "../schemas/comic.mutate.schema";
import { listComicsQuerySchema } from "../schemas/comic.query.schema";
import { objectIdString } from "../schemas/objectId.schema";
import { idParamSchema } from "../schemas/params.schema";

const router = Router();

router.use((_req, res, next) => {
    res.setHeader("Cache-Control", "no-store");
    next();
});

// Require authentication for all dashboard comic routes.
router.use(authMiddleware);

router.use((req: AuthRequest, res, next) => {
    if (!objectIdString.safeParse(req.user?.id).success) {
        res.status(401).json({
            success: false,
            message: "Invalid user session",
        });
        return;
    }

    next();
});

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
