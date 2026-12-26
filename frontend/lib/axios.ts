import axios from "axios";
// Browser requests remain on the website's origin. The Next.js API proxy owns
// the backend URL and forwards HttpOnly session cookies to Express.
const api = axios.create({
  baseURL: "",
  withCredentials: true,
  timeout: 80000,
});
api.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      typeof window !== "undefined" &&
      axios.isAxiosError(error) &&
      error.response?.status === 401
    )
      window.dispatchEvent(new Event("foundrai:session-expired"));
    return Promise.reject(error);
  },
);
export function apiError(
  error: unknown,
  fallback = "Something went wrong. Please try again.",
): string {
  if (axios.isAxiosError(error)) {
    const data: unknown = error.response?.data;
    if (data && typeof data === "object") {
      const response = data as Record<string, unknown>;
      if (typeof response.message === "string") return response.message;
      if (typeof response.error === "string") return response.error;
    }
    if (!error.response)
      return "The service could not be reached. Please try again shortly.";
  }
  return fallback;
}
export default api;
