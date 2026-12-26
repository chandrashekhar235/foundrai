import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import { rateLimit } from "../middleware/rate-limit";
import { AnalysisError, runAI } from "../services/ai";
import prisma from "../config/prisma";
import type { Prisma } from "../../generated/client";
const router = Router();
router.use(requireAuth);
router.post("/", rateLimit(20, 60 * 60 * 1000), async (req, res) => {
  const fields: Record<string, [number, number]> = {
    startupName: [2, 100],
    idea: [20, 5000],
    industry: [2, 100],
    targetCustomer: [5, 500],
    location: [2, 200],
    problem: [10, 3000],
    solution: [10, 3000],
    businessModel: [2, 500],
  };
  if (!req.body || typeof req.body !== "object" || Array.isArray(req.body))
    return res
      .status(400)
      .json({ success: false, error: "Startup details are required." });
  const startup: Record<string, string> = {};
  for (const [field, [min, max]] of Object.entries(fields)) {
    const value: unknown = req.body[field];
    if (
      typeof value !== "string" ||
      value.trim().length < min ||
      value.trim().length > max
    )
      return res
        .status(400)
        .json({
          success: false,
          error: `Please provide ${field} (${min}–${max} characters).`,
        });
    startup[field] = value.trim();
  }
  const abort = new AbortController();
  const cancel = () => {
    if (!res.writableEnded) abort.abort();
  };
  res.on("close", cancel);
  try {
    const result = await runAI(startup, false, abort.signal);
    if (abort.signal.aborted) return;
    const saved = await prisma.analysis.create({
      data: {
        userId: res.locals.user.id,
        name: startup.startupName,
        industry: startup.industry,
        input: startup as Prisma.InputJsonValue,
        result: result as Prisma.InputJsonValue,
      },
      select: { id: true },
    });
    return res.json({ success: true, id: saved.id, data: result });
  } catch (error) {
    if (res.destroyed || res.headersSent) return;
    const status = error instanceof AnalysisError ? error.status : 503;
    if (status === 429) res.setHeader("Retry-After", "10");
    return res
      .status(status)
      .json({
        success: false,
        error:
          error instanceof AnalysisError
            ? error.message
            : "Your analysis could not be saved. Please try again.",
      });
  } finally {
    res.off("close", cancel);
  }
});
export default router;
