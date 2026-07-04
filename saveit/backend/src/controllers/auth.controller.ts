import type { Request, Response } from "express";
import { asyncHandler } from "@/utils/http-error.js";
import * as authService from "@/services/auth.service.js";

function toPublicUser(user: { id: string; email: string; username: string; displayName: string; avatarUrl: string | null; bio: string | null }) {
  const { id, email, username, displayName, avatarUrl, bio } = user;
  return { id, email, username, displayName, avatarUrl, bio };
}

export const signUp = asyncHandler(async (req: Request, res: Response) => {
  const { email, username, password, displayName } = req.body;
  const { user, token } = await authService.signUpLocal(email, username, password, displayName);
  res.status(201).json({ user: toPublicUser(user), token });
});

export const login = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;
  const { user, token } = await authService.loginLocal(email, password);
  res.json({ user: toPublicUser(user), token });
});

// Logout is stateless (JWT-based) — the client simply discards the token.
// Endpoint kept for symmetry / future token-blacklist support.
export const logout = asyncHandler(async (_req: Request, res: Response) => {
  res.status(204).send();
});

export const me = asyncHandler(async (req: Request, res: Response) => {
  const { prisma } = await import("@/utils/prisma.js");
  const user = await prisma.user.findUniqueOrThrow({ where: { id: req.userId } });
  res.json({ user: toPublicUser(user) });
});
