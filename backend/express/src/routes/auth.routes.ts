import { Router } from "express";
import {
  signup,
  login,
  googleLogin,
  logout,
  forgotPassword,
  resetPassword,
} from "../controllers/auth.controller";
import { requireAuth } from "../middleware/auth";
import { rateLimit } from "../middleware/rate-limit";
const router = Router();
router.get("/me", requireAuth, (_req, res) =>
  res.json({ success: true, user: res.locals.user }),
);
router.post("/logout", logout);
router.use(rateLimit(30, 15 * 60 * 1000));
router.post("/signup", signup);
router.post("/login", login);
router.post("/google", googleLogin);
router.post("/forgot-password", rateLimit(5, 60 * 60 * 1000), forgotPassword);
router.post("/reset-password", resetPassword);
export default router;
