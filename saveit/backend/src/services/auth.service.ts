import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "@/utils/prisma.js";
import { HttpError } from "@/utils/http-error.js";

/**
 * Two auth modes, selected automatically:
 *
 * 1. SUPABASE MODE — if SUPABASE_URL + SUPABASE_JWT_SECRET are set, tokens issued by
 *    Supabase Auth (on the frontend, via supabase.auth.signUp / signInWithPassword)
 *    are verified here using the project's JWT secret. The `sub` claim becomes our
 *    User.id, so the Users table mirrors Supabase's auth.users by id.
 *
 * 2. DEV MODE (default, zero external config) — this backend issues its own JWTs
 *    signed with JWT_SECRET so the whole app works immediately after `npm run dev`
 *    with no Supabase project configured. Swap to Supabase mode by filling in the
 *    Supabase env vars; no other code changes required since both modes produce the
 *    same { sub, email } shaped payload.
 */

const JWT_SECRET = process.env.JWT_SECRET ?? "dev-only-change-me-please-32chars-min";
const SUPABASE_JWT_SECRET = process.env.SUPABASE_JWT_SECRET;

export const isSupabaseMode = Boolean(SUPABASE_JWT_SECRET);

export interface AuthTokenPayload {
  sub: string; // user id
  email: string;
}

export function signDevToken(payload: AuthTokenPayload): string {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: "7d" });
}

export function verifyToken(token: string): AuthTokenPayload {
  try {
    const secret = isSupabaseMode ? (SUPABASE_JWT_SECRET as string) : JWT_SECRET;
    const decoded = jwt.verify(token, secret) as jwt.JwtPayload;
    if (!decoded.sub) throw new Error("missing sub claim");
    return { sub: decoded.sub as string, email: (decoded.email as string) ?? "" };
  } catch {
    throw HttpError.unauthorized("Invalid or expired token");
  }
}

export async function signUpLocal(email: string, username: string, password: string, displayName: string) {
  const existing = await prisma.user.findFirst({ where: { OR: [{ email }, { username }] } });
  if (existing) throw HttpError.conflict("Email or username already in use");

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: { email, username, displayName, passwordHash },
  });

  const token = signDevToken({ sub: user.id, email: user.email });
  return { user, token };
}

export async function loginLocal(email: string, password: string) {
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user || !user.passwordHash) throw HttpError.unauthorized("Invalid credentials");

  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) throw HttpError.unauthorized("Invalid credentials");

  const token = signDevToken({ sub: user.id, email: user.email });
  return { user, token };
}
