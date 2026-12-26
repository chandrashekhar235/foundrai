"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import RequireAuth from "@/components/auth/RequireAuth";
import { useAuth } from "@/context/AuthContext";
import api, { apiError } from "@/lib/axios";
type Saved = { id: string; name: string; industry: string; createdAt: string };
function Dashboard() {
  const { user } = useAuth();
  const [items, setItems] = useState<Saved[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  useEffect(() => {
    let mounted = true;
    api
      .get(`/api/analyses?limit=20&offset=${page * 20}`)
      .then((response) => {
        if (mounted) {
          setItems(response.data.analyses);
          setTotal(response.data.total);
          setError("");
        }
      })
      .catch((error) => {
        if (mounted) setError(apiError(error));
      })
      .finally(() => {
        if (mounted) setBusy(false);
      });
    return () => {
      mounted = false;
    };
  }, [page, reload]);
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#0A0A0A] px-6 py-12 text-white">
        <div className="mx-auto max-w-5xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">
            Founder dashboard
          </p>
          <h1 className="mt-4 text-4xl font-bold">Welcome, {user?.name}.</h1>
          <p className="mt-4 text-zinc-400">
            Explore a new idea or continue with a saved report.
          </p>
          <Link
            href="/analyze"
            className="mt-8 inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold hover:bg-blue-500"
          >
            Analyze a startup →
          </Link>
          <section className="mt-14">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="text-2xl font-bold">Your saved analyses</h2>
              <p className="text-sm text-zinc-400">
                {total} report{total === 1 ? "" : "s"}
              </p>
            </div>
            {busy && (
              <p className="mt-6 text-zinc-400" role="status">
                Loading your reports…
              </p>
            )}
            {error && (
              <div className="mt-6" role="alert">
                <p className="text-red-300">{error}</p>
                <button
                  onClick={() => {
                    setBusy(true);
                    setReload(reload + 1);
                  }}
                  className="mt-4 text-blue-400"
                >
                  Try again
                </button>
              </div>
            )}
            {!busy && !error && !items.length && (
              <div className="mt-6 rounded-2xl border border-zinc-800 bg-[#111827] p-8">
                <h3 className="text-xl font-semibold">
                  Your first report starts with an idea.
                </h3>
                <p className="mt-3 text-zinc-400">
                  Completed analyses are saved here automatically and are
                  private to your account.
                </p>
                <Link href="/demo" className="mt-5 inline-block text-blue-400">
                  See an example report →
                </Link>
              </div>
            )}
            <div className="mt-6 grid gap-4 sm:grid-cols-2">
              {items.map((item) => (
                <Link
                  href={`/analyze?id=${encodeURIComponent(item.id)}`}
                  key={item.id}
                  className="rounded-2xl border border-zinc-800 bg-[#111827] p-6 transition hover:border-blue-500"
                >
                  <h3 className="text-xl font-semibold">{item.name}</h3>
                  <p className="mt-3 text-zinc-400">
                    {item.industry} ·{" "}
                    {new Date(item.createdAt).toLocaleDateString()}
                  </p>
                  <p className="mt-5 text-sm text-blue-400">Open report →</p>
                </Link>
              ))}
            </div>
            {!error && total > 20 && (
              <div className="mt-6 flex items-center gap-6">
                <button
                  disabled={!page || busy}
                  className="text-blue-400 disabled:text-zinc-600"
                  onClick={() => {
                    setBusy(true);
                    setPage(page - 1);
                  }}
                >
                  Previous
                </button>
                <span className="text-sm text-zinc-400">
                  Page {page + 1} of {Math.ceil(total / 20)}
                </span>
                <button
                  disabled={(page + 1) * 20 >= total || busy}
                  className="text-blue-400 disabled:text-zinc-600"
                  onClick={() => {
                    setBusy(true);
                    setPage(page + 1);
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </section>
        </div>
      </main>
    </>
  );
}
export default function DashboardPage() {
  return (
    <RequireAuth>
      <Dashboard />
    </RequireAuth>
  );
}
