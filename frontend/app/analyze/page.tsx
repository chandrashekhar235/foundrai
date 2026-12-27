"use client";

import { useState, useEffect, type ChangeEvent, type FormEvent } from "react";
import Navbar from "@/components/layout/Navbar";
import RequireAuth from "@/components/auth/RequireAuth";
import api, { apiError } from "@/lib/axios";
import AnalysisReport, { type AnalysisResult } from "@/components/analysis/AnalysisReport";

function AnalyzeContent() {
  const [formData, setFormData] = useState({
    startupName: "",
    idea: "",
    industry: "",
    targetCustomer: "",
    location: "",
    problem: "",
    solution: "",
    businessModel: "",
  });

  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [savedId, setSavedId] = useState("");
  useEffect(() => {
    if (!result) return;
    const report = document.getElementById("startup-report");
    report?.focus({ preventScroll: true });
    report?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
  }, [result]);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) return;
    const controller = new AbortController();
    api
      .get(`/api/analyses/${encodeURIComponent(id)}`, {
        signal: controller.signal,
      })
      .then((response) => {
        const saved = response.data.analysis;
        setResult(saved.result);
        setSavedId(saved.id);
        setFormData(
          (previous) =>
            Object.fromEntries(
              Object.keys(previous).map((key) => [
                key,
                String(saved.input[key] || ""),
              ]),
            ) as typeof previous,
        );
      })
      .catch((error) => {
        if (!controller.signal.aborted) setError(apiError(error));
      });
    return () => controller.abort();
  }, []);
  const downloadReport = () => {
    if (!result) return;
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(result, null, 2)], { type: "application/json" }),
    );
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `${(formData.startupName || "startup").replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-report.json`;
    anchor.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handleChange = (
    e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setFormData((previous) => ({
      ...previous,
      [e.target.name]: e.target.value,
    }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    setResult(null);
    setSavedId("");
    try {
      const response = await api.post("/api/analyze", formData);
      if (!response.data.success || !response.data.data)
        throw new Error("Invalid analysis response");
      setResult(response.data.data);
      setSavedId(response.data.id);
      window.history.replaceState(
        null,
        "",
        `/analyze?id=${encodeURIComponent(response.data.id)}`,
      );
    } catch (error) {
      setError(
        apiError(
          error,
          "Your analysis could not be completed. Please try again.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Navbar />

      <main className="min-h-screen bg-[#0A0A0A] px-4 py-10 text-white sm:px-6 sm:py-12">
        <div className="mx-auto max-w-4xl">
          {/* Page heading */}

          <div className="mb-10 text-center">
            <p className="mb-3 text-sm font-semibold uppercase tracking-widest text-blue-500">
              FoundrAI Analysis
            </p>

            <h1 className="text-4xl font-extrabold tracking-tight sm:text-5xl">
              Tell us about your startup
            </h1>

            <p className="mx-auto mt-4 max-w-2xl text-lg leading-8 text-zinc-400">
              Get a focused validation brief with relevant references and four
              practical next steps.
            </p>
          </div>

          {/* Startup form */}

          <details open={!result} className="analysis-input rounded-2xl border border-zinc-800 p-4 sm:p-6">
            <summary className="cursor-pointer font-semibold">{result ? "Edit startup details and analyze again" : "Startup details"}</summary>
          <form
            onSubmit={handleSubmit}
            className="mt-6 space-y-6"
          >
            <div>
              <label htmlFor="startupName" className="mb-2 block font-semibold">
                Startup Name
              </label>

              <input
                id="startupName"
                type="text"
                name="startupName"
                value={formData.startupName}
                onChange={handleChange}
                placeholder="e.g. CodePilot"
                minLength={2}
                className="w-full rounded-xl border border-zinc-700 bg-[#0A0A0A] px-4 py-3 text-white outline-none transition focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="idea" className="mb-2 block font-semibold">
                Describe your startup idea
              </label>

              <textarea
                id="idea"
                name="idea"
                value={formData.idea}
                onChange={handleChange}
                placeholder="What does your startup do?"
                rows={4}
                minLength={20}
                className="w-full resize-y rounded-xl border border-zinc-700 bg-[#0A0A0A] px-4 py-3 text-white outline-none transition focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="industry" className="mb-2 block font-semibold">
                Industry
              </label>

              <select
                id="industry"
                name="industry"
                value={formData.industry}
                onChange={handleChange}
                className="w-full rounded-xl border border-zinc-700 bg-[#0A0A0A] px-4 py-3 text-white outline-none focus:border-blue-500"
                required
              >
                <option value="">Select industry</option>
                <option value="SaaS">Software as a Service</option>
                <option value="FinTech">Financial Technology</option>
                <option value="HealthTech">Healthcare</option>
                <option value="EdTech">Education</option>
                <option value="RetailTech">E-Commerce and Retail</option>
                <option value="AgriTech">Agriculture</option>
                <option value="ClimateTech">Climate Technology</option>
                <option value="Cybersecurity">Cybersecurity</option>
                <option value="FoodTech">Food Technology</option>
                <option value="HRTech">Human Resources</option>
                <option value="LogisticsTech">Logistics</option>
                <option value="PropTech">Property Technology</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="targetCustomer"
                className="mb-2 block font-semibold"
              >
                Target Customer
              </label>

              <input
                id="targetCustomer"
                type="text"
                name="targetCustomer"
                value={formData.targetCustomer}
                onChange={handleChange}
                placeholder="Who will use your product?"
                minLength={5}
                className="w-full rounded-xl border border-zinc-700 bg-[#0A0A0A] px-4 py-3 text-white outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="location" className="mb-2 block font-semibold">
                Target Market / Location
              </label>

              <input
                id="location"
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g. India, USA, Global"
                minLength={2}
                className="w-full rounded-xl border border-zinc-700 bg-[#0A0A0A] px-4 py-3 text-white outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="problem" className="mb-2 block font-semibold">
                What problem are you solving?
              </label>

              <textarea
                id="problem"
                name="problem"
                value={formData.problem}
                onChange={handleChange}
                placeholder="Describe the problem your customers face..."
                rows={4}
                minLength={10}
                className="w-full resize-y rounded-xl border border-zinc-700 bg-[#0A0A0A] px-4 py-3 text-white outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label htmlFor="solution" className="mb-2 block font-semibold">
                What is your solution?
              </label>

              <textarea
                id="solution"
                name="solution"
                value={formData.solution}
                onChange={handleChange}
                placeholder="How does your product solve this problem?"
                rows={4}
                minLength={10}
                className="w-full resize-y rounded-xl border border-zinc-700 bg-[#0A0A0A] px-4 py-3 text-white outline-none focus:border-blue-500"
                required
              />
            </div>

            <div>
              <label
                htmlFor="businessModel"
                className="mb-2 block font-semibold"
              >
                How will you make money?
              </label>

              <textarea
                id="businessModel"
                name="businessModel"
                value={formData.businessModel}
                onChange={handleChange}
                placeholder="e.g. Freemium subscription, commission, one-time purchase..."
                rows={3}
                minLength={3}
                className="w-full resize-y rounded-xl border border-zinc-700 bg-[#0A0A0A] px-4 py-3 text-white outline-none focus:border-blue-500"
                required
              />
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-red-400"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-blue-600 px-6 py-4 text-lg font-bold transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? "Analyzing your startup..." : "Analyze My Startup →"}
            </button>
          </form>
          </details>

          {/* Analysis results */}

          {result && (
            <div className="report-actions mt-10 flex flex-wrap items-center gap-4">
              <span className="text-sm text-emerald-300">
                {savedId ? "Saved to your dashboard" : "Analysis complete"}
              </span>
              <button
                type="button"
                onClick={downloadReport}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-sm"
              >
                Download JSON
              </button>
              <button
                type="button"
                onClick={() => window.print()}
                className="rounded-xl border border-zinc-700 px-4 py-2 text-sm"
              >
                Print / Save PDF
              </button>
            </div>
          )}
          {result && <AnalysisReport result={result} />}
        </div>
      </main>
    </>
  );
}
export default function AnalyzePage() {
  return (
    <RequireAuth>
      <AnalyzeContent />
    </RequireAuth>
  );
}
