import ShareReportLink from "./ShareReportLink";
import { apiUrl } from "./api";
import { useEffect, useState } from "react";
import { ArrowLeft, CheckCircle2, ExternalLink } from "lucide-react";
import { formatUsd } from "@/lib/cost-engine";
import type { ReportSnapshot } from "@/lib/lead-schema";

type ReportData = { report: ReportSnapshot; createdAt: string | null };

export default function Report({ id }: { id: string }) {
  const [saved, setSaved] = useState<ReportData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "missing" | "error">("loading");

  useEffect(() => {
    const controller = new AbortController();
    document.title = "LLM cost optimization report | Meterwise";
    fetch(apiUrl(`/api/reports/${encodeURIComponent(id)}`), { signal: controller.signal })
      .then(async (response) => {
        if (response.status === 404) { document.title = "Report unavailable | Meterwise"; setState("missing"); return; }
        if (!response.ok) throw new Error("Report unavailable");
        setSaved(await response.json() as ReportData);
        setState("ready");
      })
      .catch(() => { if (!controller.signal.aborted) { document.title = "Report unavailable | Meterwise"; setState("error"); } });
    return () => controller.abort();
  }, [id]);

  if (state !== "ready" || !saved) {
    return <main className="public-report-shell"><section className="public-report-missing">
      <h1>{state === "loading" ? "Loading report…" : state === "missing" ? "Report not found" : "Report unavailable"}</h1>
      {state === "missing" && <p>The report link may be incomplete or the report may no longer exist.</p>}
      {state === "error" && <p>Please try again later.</p>}
      <a className="primary-button" href="/">Open optimizer <ArrowLeft size={16} /></a>
    </section></main>;
  }
  const { report } = saved;
  const savingsIsPositive = report.monthlySavings > 0;
  const workloadResults = new Map(report.optimizationWorkloads.map((item) => [item.workloadId, item]));

  return (
    <main className="public-report-shell">
      <header className="public-report-header">
        <a className="brand" href="/" aria-label="Meterwise home">
          <img className="brand-mark" src="/brand.svg" alt="" width={32} height={32} />
          <span>meterwise<span className="brand-dot">.</span></span>
        </a>
        <a className="report-back-link" href="/"><ArrowLeft size={15} /> Open cost optimizer</a>
      </header>

      <section className="public-report-hero">
        
        <h1>LLM cost report</h1>
        <p>This report contains the workload and cost snapshot shared by its owner. Contact details and company information are not included.</p>
        <div className="public-report-date">
          <CheckCircle2 size={15} /> Saved report{saved.createdAt ? ` · ${new Date(saved.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}` : ""}
        </div>
      </section>

      <ShareReportLink url={new URL(`/report/${encodeURIComponent(id)}`, window.location.origin).href} />

      <section className="public-report-metrics" aria-label="Cost summary">
        <article className="public-report-metric">
          <span>Current monthly spend</span>
          <strong>{formatUsd(report.currentMonthlySpend)}</strong>
        </article>
        <article className="public-report-metric">
          <span>Optimized monthly spend</span>
          <strong>{formatUsd(report.optimizedMonthlySpend)}</strong>
        </article>
        <article className={`public-report-metric ${savingsIsPositive ? "public-report-highlight" : ""}`}>
          <span>{savingsIsPositive ? "Estimated monthly savings" : "Monthly cost impact"}</span>
          <strong>{savingsIsPositive ? formatUsd(report.monthlySavings) : `+${formatUsd(Math.abs(report.monthlySavings))}`}</strong>
          <small>{savingsIsPositive ? `${formatUsd(report.annualSavings)} estimated per year` : "The selected optimization scenario does not reduce costs."}</small>
        </article>
      </section>

      <section className="public-report-section">
        <div className="public-report-section-heading">
          <div><h2>Recommendations by workload</h2></div>
          <span>{report.workloads.length} workload{report.workloads.length === 1 ? "" : "s"}</span>
        </div>
        <div className="public-report-workloads">
          {report.workloads.map((workload) => {
            const result = workloadResults.get(workload.id);
            return (
              <article className="public-report-workload" key={workload.id}>
                <div className="public-report-workload-top">
                  <div><span className="public-report-provider">{workload.provider}</span><h3>{workload.name}</h3></div>
                  <span className="public-report-task">{workload.taskType}</span>
                </div>
                <div className="public-report-cost-line"><span>{workload.requestsPerMonth.toLocaleString("en-US")} requests / month</span><span>{workload.inputTokensPerRequest.toLocaleString("en-US")} input tokens / request</span><span>{workload.outputTokensPerRequest.toLocaleString("en-US")} output tokens / request</span></div><div className="public-report-models">
                  <div><span>Current model</span><strong>{result?.currentModel ?? workload.model}</strong></div>
                  <div><span>Recommended model</span><strong>{result?.recommendedModel ?? "No recommendation"}</strong></div>
                </div>
                {result && <div className="public-report-cost-line">
                  <span>Current: {formatUsd(result.currentMonthlyCost)} / month</span>
                  <span>Optimized: {formatUsd(result.optimizedMonthlyCost)} / month</span>
                  <strong>{result.monthlySavings >= 0 ? "Savings" : "Cost increase"}: {formatUsd(Math.abs(result.monthlySavings))} / month</strong>
                </div>}
                {result && result.notes.length > 0 && <ul className="public-report-notes">{result.notes.map((note, index) => <li key={index}>{note}</li>)}</ul>}
                {result && result.topModelOptions.length > 0 && <div className="public-report-options">
                  <span>Other eligible model options</span>
                  {result.topModelOptions.map((option) => <div key={option.id}><span>{option.label} · {option.qualityTier}<small>{option.tradeoff}</small></span><strong>{formatUsd(option.standardMonthlyCost)} / month</strong></div>)}
                </div>}
              </article>
            );
          })}
        </div>
      </section>

      <section className="public-report-assumptions">
        <h2>How to read these estimates</h2>
        <p>Figures are planning estimates based on the workload details, model prices, cache and batch eligibility assumptions, and the optimization scenario selected when this report was saved. They are not guaranteed savings or live provider billing data. Validate model quality and actual usage before changing production traffic.</p>
        <p>This link is public. Anyone who has it can view the report details shown here. Contact information and company name are intentionally excluded.</p>
      </section>

      <footer className="public-report-footer">
        <a className="brand" href="/"><img className="brand-mark" src="/brand.svg" alt="" width={32} height={32} /><span>meterwise<span className="brand-dot">.</span></span></a>
        <a href="/">Analyze your own LLM spend <ExternalLink size={13} /></a>
      </footer>
    </main>
  );
}
