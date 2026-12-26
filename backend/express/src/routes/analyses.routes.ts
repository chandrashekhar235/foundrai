import { Router } from "express";
import { requireAuth } from "../middleware/auth";
import prisma from "../config/prisma";
const router = Router();
router.use(requireAuth);
router.get("/", async (req, res) => {
  const take = Math.min(50, Math.max(1, Number(req.query.limit) || 20));
  const skip = Math.max(0, Number(req.query.offset) || 0);
  if (!Number.isInteger(take) || !Number.isInteger(skip) || skip > 100000)
    return res.status(400).json({ success: false, message: "Invalid page." });
  try {
    const where = { userId: res.locals.user.id };
    const [analyses, total] = await prisma.$transaction([
      prisma.analysis.findMany({
        where,
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        take,
        skip,
        select: { id: true, name: true, industry: true, createdAt: true },
      }),
      prisma.analysis.count({ where }),
    ]);
    return res.json({ success: true, analyses, total });
  } catch {
    return res
      .status(503)
      .json({
        success: false,
        message: "Saved analyses are temporarily unavailable.",
      });
  }
});
router.get("/:id", async (req, res) => {
  try {
    const analysis = await prisma.analysis.findFirst({
      where: { id: String(req.params.id), userId: res.locals.user.id },
    });
    if (!analysis)
      return res
        .status(404)
        .json({ success: false, message: "Analysis not found." });
    return res.json({ success: true, analysis });
  } catch {
    return res
      .status(503)
      .json({
        success: false,
        message: "Saved analysis is temporarily unavailable.",
      });
  }
});
export default router;
