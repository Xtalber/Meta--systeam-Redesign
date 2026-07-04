import type { NextFunction, Request, Response } from "express";
import type { ZodTypeAny } from "zod";
import { HttpError } from "@/utils/http-error.js";

type Source = "body" | "params" | "query";

// Validates and replaces req[source] with the parsed (and type-coerced) data.
export function validate(schema: ZodTypeAny, source: Source = "body") {
  return (req: Request, _res: Response, next: NextFunction) => {
    const result = schema.safeParse(req[source]);
    if (!result.success) {
      return next(HttpError.badRequest("Validation failed", result.error.flatten()));
    }
    (req as any)[source] = result.data;
    next();
  };
}
