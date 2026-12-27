"use client";
import { useLayoutEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { GoogleLogin } from "@react-oauth/google";
import { useAuth } from "@/context/AuthContext";
import api, { apiError } from "@/lib/axios";
const inputClass =
  "mt-2 h-12 w-full rounded-xl border border-zinc-700 bg-[#0A0A0A] px-4 text-white outline-none focus:border-blue-500";
export default function AuthForm({ signup = false }: { signup?: boolean }) {
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirmPassword: "",
    rememberMe: false,
  });
  // Client navigation keeps the policy of the original document. Apply this
  // only while an OAuth entry form is mounted, before Google's passive effects.
  useLayoutEffect(() => {
    if (!process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID) return;
    const policy = document.createElement("meta");
    policy.name = "referrer";
    policy.content = "strict-origin-when-cross-origin";
    document.head.appendChild(policy);
    return () => policy.remove();
  }, []);
  const [visible, setVisible] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { login } = useAuth();
  const router = useRouter();
  const redirect = () => {
    const next = new URLSearchParams(window.location.search).get("next");
    router.replace(
      next?.startsWith("/") && !next.startsWith("//") && !next.includes("\\")
        ? next
        : "/dashboard",
    );
  };
  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setError("");
    if (signup && form.password !== form.confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    if (new TextEncoder().encode(form.password).length > 72) {
      setError("Password must be no more than 72 bytes.");
      return;
    }
    setBusy(true);
    try {
      const response = await api.post(
        `/api/auth/${signup ? "signup" : "login"}`,
        {
          name: form.name,
          email: form.email,
          password: form.password,
          rememberMe: form.rememberMe,
        },
      );
      login(response.data.user);
      redirect();
    } catch (error) {
      setError(apiError(error));
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-[#111827] p-6 text-white sm:p-8">
      <Link href="/" className="flex justify-center">
        <Image
          src="/foundrai-logo.svg"
          alt="FoundrAI"
          width={140}
          height={46}
        />
      </Link>
      <h1 className="mt-6 text-center text-3xl font-bold">
        {signup ? "Create your account" : "Welcome back"}
      </h1>
      <p className="mt-3 text-center text-zinc-400">
        {signup
          ? "Explore your idea and keep your startup reports together."
          : "Sign in to continue your startup research."}
      </p>
      <form onSubmit={submit} className="mt-8 space-y-5">
        {signup && (
          <label className="block text-sm">
            Full name
            <input
              className={inputClass}
              autoComplete="name"
              required
              maxLength={100}
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </label>
        )}
        <label className="block text-sm">
          Email
          <input
            type="email"
            className={inputClass}
            autoComplete="email"
            required
            maxLength={254}
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
          />
        </label>
        <label className="block text-sm">
          Password
          <input
            type={visible ? "text" : "password"}
            className={inputClass}
            autoComplete={signup ? "new-password" : "current-password"}
            required
            minLength={signup ? 8 : 1}
            maxLength={72}
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        {signup && (
          <label className="block text-sm">
            Confirm password
            <input
              type={visible ? "text" : "password"}
              className={inputClass}
              autoComplete="new-password"
              required
              minLength={8}
              maxLength={72}
              value={form.confirmPassword}
              onChange={(e) =>
                setForm({ ...form, confirmPassword: e.target.value })
              }
            />
          </label>
        )}
        <div className="flex flex-wrap justify-between gap-3 text-sm text-zinc-300">
          <label>
            <input
              type="checkbox"
              checked={visible}
              onChange={(e) => setVisible(e.target.checked)}
              className="mr-2"
            />
            Show password
          </label>
          {!signup && (
            <Link href="/forgot-password" className="text-blue-400">
              Forgot password?
            </Link>
          )}
        </div>
        {!signup && (
          <label className="block text-sm text-zinc-300">
            <input
              type="checkbox"
              checked={form.rememberMe}
              onChange={(e) =>
                setForm({ ...form, rememberMe: e.target.checked })
              }
              className="mr-2"
            />
            Keep me signed in for 30 days
          </label>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-sm text-red-200"
          >
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={busy}
          className="h-12 w-full rounded-xl bg-blue-600 font-semibold hover:bg-blue-500 disabled:opacity-50"
        >
          {busy ? "Please wait…" : signup ? "Create account" : "Sign in"}
        </button>
      </form>
      {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
        <div className="mt-6 flex justify-center" aria-busy={busy}>
          <GoogleLogin
            onSuccess={async (credential) => {
              if (!credential.credential || busy) return;
              setBusy(true);
              setError("");
              try {
                const response = await api.post("/api/auth/google", {
                  credential: credential.credential,
                  rememberMe: form.rememberMe,
                });
                login(response.data.user);
                redirect();
              } catch (error) {
                setError(apiError(error));
              } finally {
                setBusy(false);
              }
            }}
            onError={() =>
              setError(
                "Google sign-in failed. Please try again or use email and password.",
              )
            }
          />
        </div>
      )}
      <p className="mt-7 text-center text-sm text-zinc-400">
        {signup ? "Already have an account? " : "New to FoundrAI? "}
        <Link href={signup ? "/login" : "/signup"} className="text-blue-400">
          {signup ? "Sign in" : "Create account"}
        </Link>
      </p>
    </div>
  );
}
