import { Router } from "express";
import { requireAuth } from "@/middleware/auth.middleware.js";
import { validate } from "@/middleware/validate.middleware.js";
import * as saveController from "@/controllers/save.controller.js";
import {
  savePostSchema,
  createCollectionSchema,
  renameCollectionSchema,
  addCollectionItemSchema,
  moveToCollectionSchema,
  moveToSavedSchema,
  idParamSchema,
  postIdParamSchema,
  paginationSchema,
  searchCollectionsSchema,
} from "@/utils/schemas.js";

const router = Router();
router.use(requireAuth);

// ---- Saved (general) ----
router.get("/saved", validate(paginationSchema, "query"), saveController.getSaved);
router.post("/saved", validate(savePostSchema), saveController.saveToSaved);
router.delete("/saved/:postId", saveController.deleteSaved);

// ---- Collections ----
router.get("/collections", validate(searchCollectionsSchema, "query"), saveController.listCollections);
router.post("/collections", validate(createCollectionSchema), saveController.createCollection);
router.get("/collections/:id", validate(idParamSchema, "params"), validate(paginationSchema, "query"), saveController.getCollection);
router.patch("/collections/:id", validate(idParamSchema, "params"), validate(renameCollectionSchema), saveController.renameCollection);
router.delete("/collections/:id", validate(idParamSchema, "params"), saveController.deleteCollection);

// ---- Collection items ----
router.post("/collections/:id/items", validate(idParamSchema, "params"), validate(addCollectionItemSchema), saveController.addCollectionItem);
router.delete("/collections/:id/items/:postId", validate(postIdParamSchema, "params"), saveController.deleteCollectionItem);

// ---- Cross-bucket moves ----
router.post("/move-to-collection", validate(moveToCollectionSchema), saveController.moveToCollection);
router.post("/move-to-saved", validate(moveToSavedSchema), saveController.moveToSaved);

export default router;
