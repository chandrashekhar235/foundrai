"use client";
import Link from "next/link";
import Image from "next/image";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Menu, X } from "lucide-react";
import { useAuth } from "@/context/AuthContext";
import { apiError } from "@/lib/axios";
const links = [
  { href: "/features", label: "Features" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/pricing", label: "Pricing" },
  { href: "/about", label: "About" },
];
export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { user, loading, logout } = useAuth();
  const router = useRouter();
  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await logout();
      setOpen(false);
      router.push("/");
    } catch (error) {
      setError(apiError(error));
    } finally {
      setBusy(false);
    }
  }
  const account = loading ? (
    <span className="text-sm text-zinc-400">Checking session…</span>
  ) : user ? (
    <>
      <Link
        href="/dashboard"
        onClick={() => setOpen(false)}
        className="text-sm text-white"
      >
        {user.name}
      </Link>
      <button
        onClick={() => void signOut()}
        disabled={busy}
        className="text-sm text-red-300 disabled:opacity-50"
      >
        {busy ? "Signing out…" : "Logout"}
      </button>
    </>
  ) : (
    <>
      <Link href="/login" onClick={() => setOpen(false)}>
        Login
      </Link>
      <Link
        href="/signup"
        onClick={() => setOpen(false)}
        className="text-blue-400"
      >
        Signup
      </Link>
    </>
  );
  return (
    <header className="sticky top-0 z-50 border-b border-zinc-800 bg-black/80 text-zinc-300 backdrop-blur-xl print:hidden">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">
        <Link href="/">
          <Image
            src="/foundrai-logo.svg"
            alt="FoundrAI"
            width={140}
            height={46}
            priority
            className="h-9 w-auto"
          />
        </Link>
        <div className="hidden items-center gap-8 text-sm md:flex">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="hover:text-white">
              {link.label}
            </Link>
          ))}
        </div>
        <div className="hidden items-center gap-5 md:flex">{account}</div>
        <button
          onClick={() => setOpen(!open)}
          aria-label={open ? "Close navigation" : "Open navigation"}
          aria-expanded={open}
          aria-controls="mobile-navigation"
          className="md:hidden"
        >
          {open ? <X /> : <Menu />}
        </button>
      </nav>
      {open && (
        <div
          id="mobile-navigation"
          className="flex flex-col gap-5 border-t border-zinc-800 px-6 py-6 md:hidden"
        >
          {links.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setOpen(false)}
            >
              {link.label}
            </Link>
          ))}
          <div className="flex flex-wrap items-center gap-5 border-t border-zinc-800 pt-5">
            {account}
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="px-6 pb-3 text-sm text-red-300">
          {error}
        </p>
      )}
    </header>
  );
}
