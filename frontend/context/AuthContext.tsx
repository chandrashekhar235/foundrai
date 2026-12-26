"use client";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import api, { apiError } from "@/lib/axios";
import axios from "axios";
interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
}
interface AuthContextType {
  user: User | null;
  loading: boolean;
  error: string;
  login: (user: User) => void;
  logout: () => Promise<void>;
  refresh: () => Promise<void>;
}
const AuthContext = createContext<AuthContextType | null>(null);
export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    setAttempt((value) => value + 1);
  }, []);
  useEffect(() => {
    try {
      localStorage.removeItem("user");
      localStorage.removeItem("token");
    } catch {
      /* Storage may be disabled. */
    }
    const controller = new AbortController();
    api
      .get("/api/auth/me", { signal: controller.signal })
      .then((response) => {
        if (!controller.signal.aborted) {
          setUser(response.data.user);
          setError("");
        }
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setUser(null);
        if (!axios.isAxiosError(error) || error.response?.status !== 401)
          setError(apiError(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    const expired = () => {
      setUser(null);
      setError("");
    };
    window.addEventListener("foundrai:session-expired", expired);
    return () => {
      controller.abort();
      window.removeEventListener("foundrai:session-expired", expired);
    };
  }, [attempt]);
  const login = (user: User) => {
    setUser(user);
    setError("");
    setLoading(false);
  };
  const logout = async () => {
    await api.post("/api/auth/logout");
    setUser(null);
    setError("");
  };
  return (
    <AuthContext.Provider
      value={{ user, loading, error, login, logout, refresh }}
    >
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
