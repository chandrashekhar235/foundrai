import { Request, Response } from "express";
import { OAuth2Client } from "google-auth-library";
import bcrypt from "bcrypt";
import { createHash, randomBytes } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { config } from "../config/env";
import prisma from "../config/prisma";
import {
  cookieName,
  cookieOptions,
  publicUser,
  startSession,
} from "../middleware/auth";
const google = new OAuth2Client();
// Equalize the expensive password check for unknown and existing accounts.
const dummyHash = bcrypt.hashSync(randomBytes(32).toString("hex"), 12);
const normalizeEmail = (value: unknown) =>
  typeof value === "string" ? value.trim().toLowerCase() : "";
const validEmail = (value: string) =>
  value.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
const validPassword = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length >= 8 &&
  Buffer.byteLength(value) <= 72;
const badInput = (res: Response, message: string) =>
  res.status(400).json({ success: false, message });

export async function signup(req: Request, res: Response) {
  const email = normalizeEmail(req.body?.email);
  const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
  const password: unknown = req.body?.password;
  if (
    !name ||
    name.length > 100 ||
    !validEmail(email) ||
    !validPassword(password)
  )
    return badInput(
      res,
      "Enter a name, valid email, and a password of at least 8 characters (maximum 72 bytes).",
    );
  try {
    const existing = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing)
      return res
        .status(409)
        .json({
          success: false,
          message: "An account with this email already exists. Please sign in.",
        });
    const user = await prisma.user.create({
      data: { name, email, password: await bcrypt.hash(password, 12) },
      select: publicUser,
    });
    startSession(res, user.id, req.body.rememberMe === true);
    return res.status(201).json({ success: true, user });
  } catch (error) {
    if (
      typeof error === "object" &&
      error &&
      "code" in error &&
      error.code === "P2002"
    )
      return res
        .status(409)
        .json({ success: false, message: "This email is already registered." });
    return res
      .status(503)
      .json({
        success: false,
        message:
          "Account service is temporarily unavailable. Please try again.",
      });
  }
}
export async function login(req: Request, res: Response) {
  const email = normalizeEmail(req.body?.email);
  const password: unknown = req.body?.password;
  if (
    !validEmail(email) ||
    typeof password !== "string" ||
    !password ||
    Buffer.byteLength(password) > 72
  )
    return badInput(res, "Enter a valid email and password.");
  try {
    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
    });
    const matches = await bcrypt.compare(password, user?.password || dummyHash);
    if (!user?.password || !matches)
      return res
        .status(401)
        .json({ success: false, message: "Invalid email or password." });
    startSession(
      res,
      user.id,
      req.body.rememberMe === true,
      user.sessionVersion,
    );
    const { id, name, avatar } = user;
    return res.json({
      success: true,
      user: { id, name, email: user.email, avatar },
    });
  } catch {
    return res
      .status(503)
      .json({
        success: false,
        message: "Account service is temporarily unavailable.",
      });
  }
}
export async function googleLogin(req: Request, res: Response) {
  if (!config.googleClientId)
    return res
      .status(503)
      .json({
        success: false,
        message: "Google sign-in is not configured. Use email and password.",
      });
  if (
    typeof req.body?.credential !== "string" ||
    req.body.credential.length > 10000
  )
    return badInput(res, "Google credential is required.");
  let profile;
  try {
    const ticket = await google.verifyIdToken({
      idToken: req.body.credential,
      audience: config.googleClientId,
    });
    profile = ticket.getPayload();
    if (!profile?.email || !profile.email_verified)
      return res
        .status(401)
        .json({
          success: false,
          message: "A verified Google email is required.",
        });
  } catch {
    return res
      .status(401)
      .json({
        success: false,
        message: "Google sign-in could not be verified. Please try again.",
      });
  }
  try {
    const email = normalizeEmail(profile.email);
    let user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { ...publicUser, sessionVersion: true },
    });
    if (!user)
      user = await prisma.user.upsert({
        where: { email },
        create: {
          email,
          name: profile.name?.slice(0, 100) || "Founder",
          avatar: profile.picture,
        },
        update: {},
        select: { ...publicUser, sessionVersion: true },
      });
    startSession(
      res,
      user.id,
      req.body.rememberMe === true,
      user.sessionVersion,
    );
    const { sessionVersion: _version, ...safeUser } = user;
    return res.json({ success: true, user: safeUser });
  } catch {
    return res
      .status(503)
      .json({
        success: false,
        message: "Account service is temporarily unavailable.",
      });
  }
}
export function logout(_req: Request, res: Response) {
  res.clearCookie(cookieName, cookieOptions);
  return res.json({ success: true });
}
export async function forgotPassword(req: Request, res: Response) {
  const email = normalizeEmail(req.body?.email);
  if (!validEmail(email)) return badInput(res, "Enter a valid email address.");
  const fileMail = !config.production && config.mailMode === "file";
  if (!fileMail && (!config.resendKey || !config.emailFrom))
    return res
      .status(503)
      .json({
        success: false,
        message:
          "Password reset email is temporarily unavailable. Please contact the site administrator.",
      });
  try {
    const user = await prisma.user.findFirst({
      where: { email: { equals: email, mode: "insensitive" } },
      select: { id: true, email: true },
    });
    if (user) {
      const token = randomBytes(32).toString("hex");
      const digest = createHash("sha256").update(token).digest("hex");
      const reset = await prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          digest,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000),
        },
      });
      const url = `${config.frontendOrigin}/reset-password?token=${token}`;
      try {
        if (fileMail) {
          const folder = path.resolve(__dirname, "../../.local/mail");
          await mkdir(folder, { recursive: true, mode: 0o700 });
          await writeFile(
            path.join(folder, `${reset.id}.json`),
            JSON.stringify({ to: user.email, resetUrl: url }),
            { mode: 0o600 },
          );
        } else {
          const response = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: {
              Authorization: `Bearer ${config.resendKey}`,
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              from: config.emailFrom,
              to: [user.email],
              subject: "Reset your FoundrAI password",
              text: `Use this link within 30 minutes to reset your password:\n${url}\n\nIf you did not request this, ignore this email.`,
            }),
            signal: AbortSignal.timeout(10000),
          });
          if (!response.ok) throw new Error("Email delivery failed");
        }
      } catch {
        await prisma.passwordResetToken.delete({ where: { id: reset.id } });
        console.error("Password reset email delivery failed");
      }
    }
    return res.json({
      success: true,
      message:
        "If an account exists for this email, you will receive a reset link shortly.",
    });
  } catch {
    return res
      .status(503)
      .json({
        success: false,
        message: "Password reset is temporarily unavailable.",
      });
  }
}
export async function resetPassword(req: Request, res: Response) {
  const token: unknown = req.body?.token;
  const password: unknown = req.body?.password;
  if (
    typeof token !== "string" ||
    !/^[a-f0-9]{64}$/.test(token) ||
    !validPassword(password)
  )
    return badInput(
      res,
      "Enter a valid reset link and a password of at least 8 characters (maximum 72 bytes).",
    );
  const digest = createHash("sha256").update(token).digest("hex");
  try {
    const hashed = await bcrypt.hash(password, 12);
    await prisma.$transaction(async (tx) => {
      const reset = await tx.passwordResetToken.findUnique({
        where: { digest },
      });
      if (!reset || reset.expiresAt <= new Date())
        throw new Error("INVALID_RESET");
      const consumed = await tx.passwordResetToken.deleteMany({
        where: { id: reset.id, expiresAt: { gt: new Date() } },
      });
      if (consumed.count !== 1) throw new Error("INVALID_RESET");
      await tx.user.update({
        where: { id: reset.userId },
        data: { password: hashed, sessionVersion: { increment: 1 } },
      });
      await tx.passwordResetToken.deleteMany({
        where: { userId: reset.userId },
      });
    });
    res.clearCookie(cookieName, cookieOptions);
    return res.json({
      success: true,
      message: "Password updated. Please sign in with your new password.",
    });
  } catch (error) {
    if (error instanceof Error && error.message === "INVALID_RESET")
      return badInput(
        res,
        "This reset link is invalid or expired. Request a new one.",
      );
    return res
      .status(503)
      .json({
        success: false,
        message: "Password reset is temporarily unavailable.",
      });
  }
}
