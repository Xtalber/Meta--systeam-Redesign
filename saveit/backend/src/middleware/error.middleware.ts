import type { NextFunction, Request, Response } from "express";
import { Prisma } from "@prisma/client";
import { HttpError } from "@/utils/http-error.js";

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: { message: `Route not found: ${req.method} ${req.path}` } });
}

// Single place that turns any thrown error into a consistent JSON shape.
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: { message: err.message, details: err.details } });
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      return res.status(409).json({ error: { message: "A record with this value already exists.", fields: err.meta?.target } });
    }
    if (err.code === "P2025") {
      return res.status(404).json({ error: { message: "Record not found." } });
    }
  }

  console.error("[unhandled error]", err);
  return res.status(500).json({ error: { message: "Internal server error" } });
}
