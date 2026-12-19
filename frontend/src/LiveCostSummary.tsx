import { ArrowDownRight, ArrowUpRight, CircleHelp, Minus } from "lucide-react";
import { formatUsd, type OptimizationSummary } from "@/lib/cost-engine";
import { compareSpend } from "@/lib/live-estimate";

export default function LiveCostSummary({ summary, error, workloadCount }: { summary: OptimizationSummary | null; error: string | null; workloadCount: number }) {
  const increase = Boolean(summary && summary.monthlySavings < 0);
  const reduced = Boolean(summary && summary.monthlySavings > 0);
  const widths = compareSpend(summary?.currentMonthlySpend ?? 0, summary?.optimizedMonthlySpend ?? 0);
  const values = (value: number | undefined) => value === undefined ? "—" : formatUsd(value);
  const savings = summary ? Math.abs(summary.monthlySavings) : undefined;
  const annual = summary ? Math.abs(summary.annualSavings) : undefined;
  const percent = summary && summary.currentMonthlySpend > 0 ? Math.abs(summary.savingsPercent) : null;
  return <section className="hero-summary" aria-labelledby="live-cost-title">
    <div className="live-card-header">
      <div><h2 id="live-cost-title">Live cost snapshot</h2><span>{workloadCount} workload{workloadCount === 1 ? "" : "s"} · USD per month</span></div>
      <span className={`live-status${summary ? "" : " is-paused"}`}><span />{summary ? "Live estimate" : "Needs review"}</span>
    </div>
    <div className="live-spend-comparison">
      <div className="live-spend-row"><span>Current spend</span><strong data-testid="hero-current">{values(summary?.currentMonthlySpend)}</strong></div>
      <div className="live-spend-track" aria-hidden="true"><span style={{ width: `${widths.currentWidth}%` }} /></div>
      <div className="live-spend-row"><span>Optimized spend*</span><strong data-testid="hero-optimized">{values(summary?.optimizedMonthlySpend)}</strong></div>
      <div className={`live-spend-track optimized${increase ? " is-increase" : ""}`} aria-hidden="true"><span style={{ width: `${widths.optimizedWidth}%` }} /></div>
    </div>
    <div className={`live-savings${increase ? " is-increase" : ""}`}>
      <div className="live-savings-top"><span>{increase ? "Estimated monthly cost increase" : "Potential monthly savings*"}</span>{summary && percent !== null && <span className="live-savings-percent">{increase ? <ArrowUpRight size={15} /> : reduced ? <ArrowDownRight size={15} /> : <Minus size={15} />}{new Intl.NumberFormat("en-US", { maximumFractionDigits: 1 }).format(percent)}% {increase ? "higher" : reduced ? "lower" : "change"}</span>}</div>
      <strong data-testid="hero-savings" aria-live="polite">{values(savings)}</strong>
      <small>{summary ? `${values(annual)} ${increase ? "higher cost" : "potential savings"} per year` : "Complete the workload details to see your estimate."}</small>
    </div>
    {error && <p className="live-card-error" role="status"><CircleHelp size={15} /> {error}</p>}
    <p className="live-card-note">*Based on your inputs and the pricing catalogue. Updates as you edit; includes hypothetical capacity savings.</p>
  </section>;
}
