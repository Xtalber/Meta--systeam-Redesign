import type { Request, Response } from "express";
import { asyncHandler } from "@/utils/http-error.js";
import * as saveService from "@/services/save.service.js";

// ---- Saved ----
export const saveToSaved = asyncHandler(async (req: Request, res: Response) => {
  const { postId } = req.body;
  const item = await saveService.savePostToSaved(req.userId!, postId);
  res.status(201).json({ item });
});

export const deleteSaved = asyncHandler(async (req: Request, res: Response) => {
  await saveService.removeFromSaved(req.userId!, req.params.postId);
  res.status(204).send();
});

export const getSaved = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize } = req.query as unknown as { page: number; pageSize: number };
  const result = await saveService.listSaved(req.userId!, page, pageSize);
  res.json(result);
});

// ---- Collections ----
export const createCollection = asyncHandler(async (req: Request, res: Response) => {
  const collection = await saveService.createCollection(req.userId!, req.body.name);
  res.status(201).json({ collection });
});

export const renameCollection = asyncHandler(async (req: Request, res: Response) => {
  const collection = await saveService.renameCollection(req.userId!, req.params.id, req.body.name);
  res.json({ collection });
});

export const deleteCollection = asyncHandler(async (req: Request, res: Response) => {
  await saveService.deleteCollection(req.userId!, req.params.id);
  res.status(204).send();
});

export const listCollections = asyncHandler(async (req: Request, res: Response) => {
  const { q } = req.query as { q?: string };
  const collections = await saveService.listCollections(req.userId!, q);
  res.json({ collections });
});

export const getCollection = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize } = req.query as unknown as { page: number; pageSize: number };
  const result = await saveService.getCollection(req.userId!, req.params.id, page, pageSize);
  res.json(result);
});

// ---- Collection items ----
export const addCollectionItem = asyncHandler(async (req: Request, res: Response) => {
  const item = await saveService.addPostToCollection(req.userId!, req.params.id, req.body.postId);
  res.status(201).json({ item });
});

export const deleteCollectionItem = asyncHandler(async (req: Request, res: Response) => {
  await saveService.removeFromCollection(req.userId!, req.params.id, req.params.postId);
  res.status(204).send();
});

// ---- Moves ----
export const moveToCollection = asyncHandler(async (req: Request, res: Response) => {
  const { postId, collectionId } = req.body;
  const item = await saveService.moveToCollection(req.userId!, postId, collectionId);
  res.json({ item });
});

export const moveToSaved = asyncHandler(async (req: Request, res: Response) => {
  const { postId } = req.body;
  const item = await saveService.moveToSaved(req.userId!, postId);
  res.json({ item });
});
