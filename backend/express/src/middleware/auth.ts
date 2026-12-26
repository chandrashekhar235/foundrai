import { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { config } from "../config/env";
import prisma from "../config/prisma";
export const publicUser = {
  id: true,
  name: true,
  email: true,
  avatar: true,
} as const;
export const cookieName = "foundrai_session";
export const cookieOptions = {
  httpOnly: true,
  secure: config.production,
  sameSite: "lax" as const,
  path: "/api",
};
export function startSession(
  res: Response,
  userId: string,
  remember = false,
  version = 0,
) {
  const token = jwt.sign({ version }, config.jwtSecret, {
    subject: userId,
    expiresIn: remember ? "30d" : "1d",
    issuer: "foundrai",
    audience: "foundrai-web",
  });
  res.cookie(cookieName, token, {
    ...cookieOptions,
    ...(remember ? { maxAge: 30 * 24 * 60 * 60 * 1000 } : {}),
  });
}
export async function requireAuth(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  const token = req.cookies?.[cookieName];
  if (typeof token !== "string")
    return res
      .status(401)
      .json({ success: false, message: "Please sign in to continue." });
  let id: string;
  let version: number;
  try {
    const claims = jwt.verify(token, config.jwtSecret, {
      algorithms: ["HS256"],
      issuer: "foundrai",
      audience: "foundrai-web",
    });
    if (
      typeof claims === "string" ||
      typeof claims.sub !== "string" ||
      typeof claims.version !== "number"
    )
      throw new Error("Invalid session");
    id = claims.sub;
    version = claims.version;
  } catch {
    res.clearCookie(cookieName, cookieOptions);
    return res
      .status(401)
      .json({
        success: false,
        message: "Your session expired. Please sign in again.",
      });
  }
  try {
    const user = await prisma.user.findUnique({
      where: { id },
      select: { ...publicUser, sessionVersion: true },
    });
    if (!user || user.sessionVersion !== version) {
      res.clearCookie(cookieName, cookieOptions);
      return res
        .status(401)
        .json({ success: false, message: "Please sign in again." });
    }
    const { sessionVersion: _version, ...safeUser } = user;
    res.locals.user = safeUser;
    next();
  } catch {
    return res
      .status(503)
      .json({
        success: false,
        message: "Account service is temporarily unavailable.",
      });
  }
}
