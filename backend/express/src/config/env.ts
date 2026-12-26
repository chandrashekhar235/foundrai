import dotenv from "dotenv";
import path from "node:path";
import { existsSync } from "node:fs";

dotenv.config({ path: path.resolve(__dirname, "../../.env"), quiet: true });
const production = process.env.NODE_ENV === "production";
const required = (name: string) => {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
};
const integer = (name: string, fallback: number) => {
  const value = Number(process.env[name] || fallback);
  if (!Number.isInteger(value) || value < 1) throw new Error(`Invalid ${name}`);
  return value;
};
const projectRoot = path.resolve(__dirname, "../../../..");
const virtualPython = path.join(
  projectRoot,
  ".venv",
  process.platform === "win32" ? "Scripts/python.exe" : "bin/python",
);
const frontendOrigin = new URL(
  process.env.FRONTEND_URL ||
    (production ? required("FRONTEND_URL") : "http://localhost:3000"),
).origin;
if (production && !frontendOrigin.startsWith("https://"))
  throw new Error("FRONTEND_URL must use HTTPS in production");
export const config = {
  production,
  projectRoot,
  frontendOrigin,
  port: integer("PORT", 5001),
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  allowedOrigins: new Set([
    frontendOrigin,
    ...(!production ? ["http://localhost:3000", "http://127.0.0.1:3000"] : []),
  ]),
  googleClientId: process.env.GOOGLE_CLIENT_ID?.trim(),
  python:
    process.env.PYTHON_PATH ||
    (existsSync(virtualPython) ? virtualPython : "python3"),
  aiRoot: process.env.AI_ROOT || path.join(projectRoot, "ai"),
  aiTimeout: integer("AI_TIMEOUT_MS", 60000),
  aiConcurrency: integer("AI_CONCURRENCY", 2),
  mailMode: process.env.MAIL_MODE || (production ? "resend" : "file"),
  resendKey: process.env.RESEND_API_KEY,
  emailFrom: process.env.EMAIL_FROM,
};
