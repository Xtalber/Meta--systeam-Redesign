import { z } from "zod";

export const signUpSchema = z.object({
  email: z.string().email(),
  username: z.string().min(3).max(30).regex(/^[a-zA-Z0-9_.]+$/, "Letters, numbers, _ and . only"),
  password: z.string().min(8),
  displayName: z.string().min(1).max(60),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const idParamSchema = z.object({ id: z.string().uuid() });
export const postIdParamSchema = z.object({ id: z.string().uuid(), postId: z.string().uuid() });

export const createCollectionSchema = z.object({ name: z.string().min(1).max(60) });
export const renameCollectionSchema = z.object({ name: z.string().min(1).max(60) });

export const addCollectionItemSchema = z.object({ postId: z.string().uuid() });
export const savePostSchema = z.object({ postId: z.string().uuid() });

export const moveToCollectionSchema = z.object({
  postId: z.string().uuid(),
  collectionId: z.string().uuid(),
});
export const moveToSavedSchema = z.object({ postId: z.string().uuid() });

export const paginationSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(20),
});

export const searchCollectionsSchema = z.object({ q: z.string().optional() });
