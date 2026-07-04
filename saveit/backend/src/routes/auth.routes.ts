import { Router } from "express";
import { validate } from "@/middleware/validate.middleware.js";
import { requireAuth } from "@/middleware/auth.middleware.js";
import { signUpSchema, loginSchema } from "@/utils/schemas.js";
import * as authController from "@/controllers/auth.controller.js";

const router = Router();

router.post("/signup", validate(signUpSchema), authController.signUp);
router.post("/login", validate(loginSchema), authController.login);
router.post("/logout", requireAuth, authController.logout);
router.get("/me", requireAuth, authController.me);

export default router;
