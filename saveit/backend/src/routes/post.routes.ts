import { Router } from "express";
import { optionalAuth } from "@/middleware/auth.middleware.js";
import { validate } from "@/middleware/validate.middleware.js";
import { paginationSchema } from "@/utils/schemas.js";
import * as postController from "@/controllers/post.controller.js";

const router = Router();

router.get("/feed", optionalAuth, validate(paginationSchema, "query"), postController.getFeed);

export default router;
