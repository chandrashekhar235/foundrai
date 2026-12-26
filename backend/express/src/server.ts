import { config } from "./config/env";
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import prisma from "./config/prisma";
import authRoutes from "./routes/auth.routes";
import analyzeRoutes from "./routes/analyze.routes";
import analysesRoutes from "./routes/analyses.routes";
import { runAI } from "./services/ai";
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(cors({ origin: [...config.allowedOrigins], credentials: true }));
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Cache-Control", "no-store");
  if (
    !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
    req.headers.origin &&
    !config.allowedOrigins.has(req.headers.origin)
  )
    return res
      .status(403)
      .json({ success: false, message: "Request origin is not allowed." });
  next();
});
app.use(express.json({ limit: "64kb" }));
app.use(cookieParser());
app.use("/api/auth", authRoutes);
app.use("/api/analyze", analyzeRoutes);
app.use("/api/analyses", analysesRoutes);
let aiReady = false;
app.get("/health", (_req, res) =>
  res.json({ success: true, service: "FoundrAI API" }),
);
app.get(["/", "/health/ready", "/api/health"], async (_req, res) => {
  let databaseReady = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    databaseReady = true;
  } catch {
    /* No credentials or database details in public responses. */
  }
  const ready = databaseReady && aiReady;
  return res
    .status(ready ? 200 : 503)
    .json({ success: ready, database: databaseReady, analysis: aiReady });
});
app.use((_req, res) =>
  res.status(404).json({ success: false, message: "Endpoint not found." }),
);
app.use(
  (
    error: unknown,
    _req: express.Request,
    res: express.Response,
    _next: express.NextFunction,
  ) => {
    const status =
      error && typeof error === "object" && "status" in error
        ? Number(error.status)
        : 500;
    return res
      .status(status >= 400 && status < 500 ? status : 500)
      .json({
        success: false,
        message:
          status === 413
            ? "Request is too large."
            : status === 400
              ? "Invalid JSON request."
              : "An unexpected error occurred.",
      });
  },
);
const server = app.listen(config.port, "0.0.0.0", () =>
  console.log(`FoundrAI API listening on port ${config.port}`),
);
const initialize = async () => {
  try {
    await runAI({}, true);
    aiReady = true;
    console.log("Analysis engine ready");
  } catch {
    aiReady = false;
    console.error(
      "Analysis engine not ready; check Python dependencies and model files",
    );
  }
};
void initialize();
const readinessTimer = setInterval(() => {
  if (!aiReady) void initialize();
}, 60000);
readinessTimer.unref();
for (const signal of ["SIGINT", "SIGTERM"] as const)
  process.on(signal, () => {
    clearInterval(readinessTimer);
    server.close(() => {
      void prisma.$disconnect().finally(() => process.exit(0));
    });
    setTimeout(() => process.exit(1), 10000).unref();
  });
