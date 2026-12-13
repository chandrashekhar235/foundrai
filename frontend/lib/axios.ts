import axios from "axios";

// Normalize NEXT_PUBLIC_API_URL to the bare origin (no trailing "/api").
// All call sites use full paths like "/api/auth/login" matching the backend
// mount in server.ts (app.use("/api/auth", ...)). Without this, an env var
// ending in "/api" (e.g. on Vercel) turns login into "/api/api/auth/login" -> 404,
// while "/auth/signup" only worked in that setup. Stripping it here makes
// both "https://backend" and "https://backend/api" work identically.
const rawBaseURL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5001";

const baseURL = rawBaseURL.replace(/\/+$/, "").replace(/\/api$/, "");

const api = axios.create({
  baseURL,
});

export default api;