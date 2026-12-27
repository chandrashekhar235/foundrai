import type { ReactNode } from "react";

type StartupData = Record<string, unknown>;
type Reference = {
  record_id?: string;
  type?: string;
  title?: string;
  text?: string;
  source?: string;
  source_label?: string;
  evidence_type?: string;
  match_reason?: string;
};

export type AnalysisResult = {
  report_version?: number;
  startup?: StartupData;
  classification?: string | null;
  summary?: {
    headline: string;
    customer: string;
    problem: string;
    approach: string;
    next_decision: string;
    evidence_status: string;
    evidence_note: string;
  };
  customer_segment?: { segment: string; basis: string };
  validation_gaps?: { question: string; detail: string; field: string }[];
  recommendations?: {
    title?: string;
    description?: string;
    timeline?: string;
    key_metrics?: string;
    decision_rule?: string;
  }[];
  knowledge_insights?: Reference[];
  retrieved_knowledge?: Reference[];
  market_analysis?: Record<string, unknown> | null;
  business_model_fit?: Record<string, unknown> | null;
  input_quality?: { missing_details: string[]; note: string };
};

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-800 bg-[#111827] p-5 sm:p-6">
      <h3 className="text-xl font-semibold tracking-tight">{title}</h3>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function shortText(value: unknown, max = 420) {
  const text = typeof value === "string" ? value.trim() : "";
  return text.length > max ? `${text.slice(0, max).replace(/\s+\S*$/, "")}…` : text;
}

export default function AnalysisReport({ result }: { result: AnalysisResult }) {
  const startup = result.startup ?? {};
  const summary = result.summary;
  const references = result.knowledge_insights ?? result.retrieved_knowledge ?? [];
  const actions = result.recommendations?.slice(0, 4) ?? [];
  const gaps = result.validation_gaps?.slice(0, 3) ?? [];
  const legacy = result.report_version !== 2;

  return (
    <section id="startup-report" tabIndex={-1} className="mt-8 space-y-5 scroll-mt-6" aria-label="Startup validation brief">
      <header className="rounded-2xl border border-blue-500/25 bg-blue-500/5 p-5 sm:p-6">
        <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">Your validation brief</p>
        <h2 className="mt-2 break-words text-3xl font-bold tracking-tight">{String(startup.startupName || "Your startup")}</h2>
        <p className="mt-2 text-sm text-zinc-400">
          {[shortText(startup.targetCustomer, 100), shortText(startup.location, 80), result.customer_segment?.segment]
            .filter(Boolean).join(" · ")}
        </p>
        {legacy ? (
          <p className="mt-4 rounded-xl bg-amber-500/10 p-3 text-sm text-amber-200">
            This saved report uses the earlier analyzer. Submit the form again to generate the shorter report with filtered references.
          </p>
        ) : (
          <>
            <h3 className="mt-5 text-lg font-semibold">{summary?.headline}</h3>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-300">{summary?.next_decision}</p>
            <p className="mt-4 text-xs leading-5 text-zinc-400">
              {summary?.evidence_status}. Suggested experiments based on your input; demand is still unverified.
            </p>
          </>
        )}
      </header>

      {!!result.input_quality?.missing_details.length && (
        <p className="rounded-xl border border-amber-500/20 p-4 text-sm text-amber-200">
          To make the next report more specific, add: {result.input_quality.missing_details.join(", ")}.
        </p>
      )}

      {!!gaps.length && (
        <Section title="Three questions to resolve">
          <div className="grid gap-3 sm:grid-cols-3">
            {gaps.map((gap, index) => (
              <article key={gap.field} className="rounded-xl bg-[#0A0A0A] p-4">
                <span className="text-xs font-semibold text-amber-300">0{index + 1}</span>
                <h4 className="mt-2 text-sm font-semibold leading-6">{gap.question}</h4>
                <p className="mt-2 text-sm leading-6 text-zinc-400">{gap.detail}</p>
              </article>
            ))}
          </div>
        </Section>
      )}

      {!!actions.length && (
        <Section title="Your next four steps">
          <ol className="divide-y divide-zinc-800">
            {actions.map((action, index) => (
              <li key={`${action.title}-${index}`} className="py-4 first:pt-0 last:pb-0">
                <div className="flex items-start gap-3">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-500/10 text-sm font-semibold text-blue-300">{index + 1}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-2">
                      <h4 className="font-semibold">{action.title}</h4>
                      <span className="text-xs text-zinc-500">{action.timeline}</span>
                    </div>
                    <p className="mt-2 text-sm leading-6 text-zinc-300">{shortText(action.description)}</p>
                    {(action.key_metrics || action.decision_rule) && (
                      <details className="report-disclosure mt-3 text-sm">
                        <summary className="cursor-pointer text-blue-300 hover:text-blue-200">How to measure this</summary>
                        <div className="mt-3 space-y-2 rounded-xl bg-[#0A0A0A] p-3 text-zinc-400">
                          {action.key_metrics && <p><span className="font-medium text-zinc-200">Track: </span>{action.key_metrics}</p>}
                          {action.decision_rule && <p><span className="font-medium text-zinc-200">Decision: </span>{action.decision_rule}</p>}
                        </div>
                      </details>
                    )}
                  </div>
                </div>
              </li>
            ))}
          </ol>
        </Section>
      )}

      <details className="report-disclosure rounded-2xl border border-zinc-800 bg-[#111827] p-5 sm:p-6">
        <summary className="cursor-pointer font-semibold">Sources and limits · {references.length} reference {references.length === 1 ? "match" : "matches"}</summary>
        <div className="mt-4 space-y-4">
          <p className="text-sm leading-6 text-zinc-400">{summary?.evidence_note || "These are archived reference records, not verified current market research."}</p>
          {!references.length && <p className="text-sm leading-6 text-zinc-300">No close reference passed the topic filter. The next steps above are based on your submission; add narrower problem and customer details to improve matching.</p>}
          {references.slice(0, 4).map((item, index) => (
            <article key={item.record_id ?? index} className="rounded-xl bg-[#0A0A0A] p-4">
              <p className="text-xs text-blue-300">{item.source_label || "Archived reference"}</p>
              <h4 className="mt-1 font-semibold">{item.title || "Reference record"}</h4>
              <p className="mt-2 text-sm leading-6 text-zinc-300">{shortText(item.text, 600)}</p>
              {item.match_reason && <p className="mt-2 text-xs leading-5 text-zinc-500">{item.match_reason}</p>}
              <p className="mt-2 break-all text-xs text-zinc-500">Source: {item.source || "Earlier knowledge base"}{item.record_id ? ` · ${item.record_id}` : ""}</p>
              {item.evidence_type === "reference_category" && <p className="mt-1 text-xs text-amber-300">A category to investigate, not a verified named competitor.</p>}
              {item.evidence_type === "unverified_profile" && <p className="mt-1 text-xs text-amber-300">Archived company profile; current activity and geography are unverified.</p>}
            </article>
          ))}
          {!legacy && (
            <p className="text-xs leading-6 text-zinc-500">
              No live web research, market-size estimate, financial forecast or success probability was calculated.
              Location guides recruitment only. {result.customer_segment?.basis}
            </p>
          )}
        </div>
      </details>

      <details className="report-disclosure rounded-2xl border border-zinc-800 p-5 sm:p-6">
        <summary className="cursor-pointer text-sm font-medium text-zinc-300">Review your submitted details</summary>
        <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
          {[["Idea", startup.idea], ["Problem", startup.problem], ["Solution", startup.solution], ["Revenue model", startup.businessModel]].map(([label, value]) => (
            <div key={String(label)}><dt className="text-zinc-500">{String(label)}</dt><dd className="mt-1 whitespace-pre-wrap break-words leading-6 text-zinc-300">{String(value || "Not provided")}</dd></div>
          ))}
        </dl>
      </details>
    </section>
  );
}
