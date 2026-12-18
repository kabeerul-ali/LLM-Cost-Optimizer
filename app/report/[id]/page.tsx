import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, BarChart3, CheckCircle2, ExternalLink } from "lucide-react";
import { formatUsd } from "@/lib/cost-engine";
import { findPublicReport, type PublicReport } from "@/lib/public-reports";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  try {
    const saved = await findPublicReport(id);
    if (!saved) return { title: "Report not found | Meterwise", robots: { index: false, follow: false } };
    const savings = formatUsd(saved.report.monthlySavings);
    let siteUrl: URL;
    try {
      siteUrl = new URL(process.env.APP_URL || "http://localhost:3000");
      if (siteUrl.protocol !== "http:" && siteUrl.protocol !== "https:") throw new Error("APP_URL must use HTTP or HTTPS.");
    } catch {
      siteUrl = new URL("http://localhost:3000");
    }
    const reportPageUrl = new URL(`/report/${id}`, siteUrl).toString();
    const image = new URL("/api/report-og", siteUrl);
    image.searchParams.set("monthly", String(saved.report.monthlySavings));
    image.searchParams.set("annual", String(saved.report.annualSavings));
    const imageUrl = image.toString();
    return {
      title: "LLM Cost Optimization Report | Meterwise",
      description: `A shared LLM cost analysis with estimated monthly savings of ${savings}. Estimates are based on the submitted workload and pricing assumptions.`,
      robots: { index: false, follow: false },
      openGraph: {
        title: "Your LLM cost optimization report",
        description: `Estimated monthly savings: ${savings}. View the workload-level breakdown.`,
        type: "website",
        url: reportPageUrl,
        images: [{ url: imageUrl, width: 1200, height: 630, alt: "Meterwise LLM cost optimization report" }],
      },
      twitter: {
        card: "summary_large_image",
        title: "Your LLM cost optimization report",
        description: `Estimated monthly savings: ${savings}.`,
        images: [imageUrl],
      },
    };
  } catch {
    return { title: "Report | Meterwise", robots: { index: false, follow: false } };
  }
}

export default async function PublicReportPage({ params }: PageProps) {
  const { id } = await params;
  let saved: PublicReport | null;
  try {
    saved = await findPublicReport(id);
  } catch {
    notFound();
  }
  if (!saved) notFound();

  const { report } = saved;
  const savingsIsPositive = report.monthlySavings > 0;
  const workloadResults = new Map(report.optimizationWorkloads.map((item) => [item.workloadId, item]));

  return (
    <main className="public-report-shell">
      <header className="public-report-header">
        <Link className="brand" href="/" aria-label="Meterwise home">
          <span className="brand-mark"><BarChart3 size={19} /></span>
          <span>meterwise<span className="brand-dot">.</span></span>
        </Link>
        <Link className="report-back-link" href="/"><ArrowLeft size={15} /> Open cost optimizer</Link>
      </header>

      <section className="public-report-hero">
        <div className="eyebrow"><span className="pulse-dot" /> SHARED COST ANALYSIS</div>
        <h1>LLM cost<br /><span>optimization report.</span></h1>
        <p>This report contains the workload and cost snapshot shared by its owner. Contact details and company information are not included.</p>
        <div className="public-report-date">
          <CheckCircle2 size={15} /> Saved report{saved.createdAt ? ` · ${saved.createdAt.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}` : ""}
        </div>
      </section>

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
          <div><div className="eyebrow">WORKLOAD BREAKDOWN</div><h2>Recommendations by workload</h2></div>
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
                <div className="public-report-models">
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
        <Link className="brand" href="/"><span className="brand-mark"><BarChart3 size={17} /></span><span>meterwise<span className="brand-dot">.</span></span></Link>
        <Link href="/">Analyze your own LLM spend <ExternalLink size={13} /></Link>
      </footer>
    </main>
  );
}
