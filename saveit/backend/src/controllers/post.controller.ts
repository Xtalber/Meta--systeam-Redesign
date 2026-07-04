import type { Request, Response } from "express";
import { asyncHandler } from "@/utils/http-error.js";
import * as postService from "@/services/post.service.js";

export const getFeed = asyncHandler(async (req: Request, res: Response) => {
  const { page, pageSize } = req.query as unknown as { page: number; pageSize: number };
  const result = await postService.getFeed(req.userId, page, pageSize);
  res.json(result);
});
