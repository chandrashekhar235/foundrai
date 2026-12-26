"use client";
import { useEffect, type ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading, error, refresh } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  useEffect(() => {
    if (!loading && !user && !error)
      router.replace(
        `/login?next=${encodeURIComponent(pathname + window.location.search)}`,
      );
  }, [user, loading, error, router, pathname]);
  if (loading)
    return (
      <main
        className="min-h-screen bg-[#0A0A0A] p-12 text-center text-zinc-300"
        role="status"
      >
        Checking your session…
      </main>
    );
  if (error)
    return (
      <main className="min-h-screen bg-[#0A0A0A] p-12 text-center text-white">
        <p role="alert">{error}</p>
        <button
          onClick={() => void refresh()}
          className="mt-6 rounded-xl bg-blue-600 px-6 py-3"
        >
          Try again
        </button>
      </main>
    );
  return user ? (
    children
  ) : (
    <main className="p-12 text-center text-zinc-300" role="status">
      Taking you to sign in…
    </main>
  );
}
