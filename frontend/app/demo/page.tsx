import Link from "next/link";
import Navbar from "@/components/layout/Navbar";
import AnalysisReport from "@/components/analysis/AnalysisReport";
import report from "@/data/demo.json";

export default function DemoPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen bg-[#0A0A0A] px-4 py-12 text-white sm:px-6">
        <div className="mx-auto max-w-4xl">
          <p className="text-sm font-semibold uppercase tracking-widest text-blue-400">Example report</p>
          <h1 className="mt-3 text-3xl font-bold">See what your report looks like</h1>
          <p className="mt-4 text-sm leading-7 text-zinc-400">A fictional education startup, analyzed with the same pipeline used for your own report.</p>
          <AnalysisReport result={report} />
          <Link href="/signup" className="mt-8 inline-block rounded-xl bg-blue-600 px-6 py-3 font-semibold">Create your own report →</Link>
        </div>
      </main>
    </>
  );
}
