import type { NextFunction, Request, Response } from "express";
import { verifyToken } from "@/services/auth.service.js";
import { HttpError } from "@/utils/http-error.js";

declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express {
    interface Request {
      userId?: string;
      userEmail?: string;
    }
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header?.startsWith("Bearer ")) {
    return next(HttpError.unauthorized("Missing bearer token"));
  }
  const token = header.slice("Bearer ".length);
  const payload = verifyToken(token);
  req.userId = payload.sub;
  req.userEmail = payload.email;
  next();
}

// Attaches user info if a valid token is present, but never rejects the request.
export function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (header?.startsWith("Bearer ")) {
    try {
      const payload = verifyToken(header.slice("Bearer ".length));
      req.userId = payload.sub;
      req.userEmail = payload.email;
    } catch {
      // ignore invalid token for optional auth — treat as logged-out
    }
  }
  next();
}
