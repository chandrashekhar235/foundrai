"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import api, { apiError } from "@/lib/axios";
export default function RecoveryForm({ token }: { token?: string }) {
  const resetting = token !== undefined;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    setMessage("");
    if (resetting && (!token || password !== confirm)) {
      setError(
        !token
          ? "Open the reset link from your email or request a new one."
          : "Passwords do not match.",
      );
      return;
    }
    if (resetting && new TextEncoder().encode(password).length > 72) {
      setError("Password must be no more than 72 bytes.");
      return;
    }
    setBusy(true);
    try {
      const response = await api.post(
        `/api/auth/${resetting ? "reset-password" : "forgot-password"}`,
        resetting ? { token, password } : { email },
      );
      setMessage(response.data.message);
      setPassword("");
      setConfirm("");
    } catch (error) {
      setError(apiError(error));
    } finally {
      setBusy(false);
    }
  }
  const cls =
    "mt-2 w-full rounded-xl border border-zinc-700 bg-black p-3 text-white";
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#0A0A0A] p-6 text-white">
      <div className="w-full max-w-md rounded-3xl border border-zinc-800 bg-[#111827] p-8">
        <h1 className="text-3xl font-bold">
          {resetting ? "Choose a new password" : "Reset your password"}
        </h1>
        <p className="mt-4 text-zinc-400">
          {resetting
            ? "Your reset link expires after 30 minutes and can be used once."
            : "Enter your account email to receive a reset link."}
        </p>
        <form onSubmit={submit} className="mt-6 space-y-5">
          {!resetting ? (
            <label className="block">
              Email
              <input
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={cls}
              />
            </label>
          ) : (
            <>
              <label className="block">
                New password
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className={cls}
                />
              </label>
              <label className="block">
                Confirm password
                <input
                  type="password"
                  required
                  minLength={8}
                  maxLength={72}
                  autoComplete="new-password"
                  value={confirm}
                  onChange={(e) => setConfirm(e.target.value)}
                  className={cls}
                />
              </label>
            </>
          )}
          {error && (
            <p role="alert" className="text-red-300">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-emerald-300">
              {message}
            </p>
          )}
          <button
            disabled={busy || (resetting && !!message)}
            className="w-full rounded-xl bg-blue-600 p-3 font-semibold disabled:opacity-50"
          >
            {busy
              ? "Please wait…"
              : resetting
                ? "Update password"
                : "Send reset link"}
          </button>
        </form>
        <div className="mt-6 flex justify-between text-sm text-blue-400">
          <Link href="/login">Back to sign in</Link>
          {resetting && <Link href="/forgot-password">Request a new link</Link>}
        </div>
      </div>
    </main>
  );
}
