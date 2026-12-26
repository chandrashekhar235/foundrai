import { Request, Response, NextFunction } from "express";
export function rateLimit(limit: number, windowMs: number) {
  const requests = new Map<string, { count: number; expires: number }>();
  const cleanup = setInterval(() => {
    for (const [key, value] of requests)
      if (value.expires <= Date.now()) requests.delete(key);
  }, windowMs);
  cleanup.unref();
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || "unknown";
    const now = Date.now();
    let entry = requests.get(key);
    if (!entry || entry.expires <= now) {
      if (requests.size >= 10000)
        return res
          .status(503)
          .json({
            success: false,
            message: "Service is busy. Please try again shortly.",
          });
      entry = { count: 0, expires: now + windowMs };
      requests.set(key, entry);
    }
    if (++entry.count > limit) {
      res.setHeader("Retry-After", Math.ceil((entry.expires - now) / 1000));
      return res
        .status(429)
        .json({
          success: false,
          message: "Too many requests. Please try again later.",
        });
    }
    next();
  };
}
