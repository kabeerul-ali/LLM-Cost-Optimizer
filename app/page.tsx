"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { workloadListSchema } from "@/lib/workload-schema";
import { ArrowRight, BarChart3, Check, ChevronDown, CircleHelp, Cpu, Plus, Sparkles, Trash2, Wallet } from "lucide-react";
import {
  calculateWorkloadCost,
  formatUsd,
  optimizeWorkloads,
  type ModelOption,
  type Workload,
} from "@/lib/cost-engine";

const MODEL_OPTIONS: ModelOption[] = [
  { provider: "OpenAI", id: "gpt-4o-mini", label: "GPT-4o mini (deprecated)", qualityTier: "balanced", pricing: { inputPerMillion: 0.15, outputPerMillion: 0.6, cachedInputPerMillion: 0.075, batchInputPerMillion: 0.075, batchOutputPerMillion: 0.3 } },
  { provider: "OpenAI", id: "gpt-4o", label: "GPT-4o (deprecated)", qualityTier: "frontier", pricing: { inputPerMillion: 2.5, outputPerMillion: 10, cachedInputPerMillion: 1.25, batchInputPerMillion: 1.25, batchOutputPerMillion: 5 } },
];

const OPTIMIZATION_ASSUMPTIONS = {
  committedCapacityDiscountPercent: 20,
};

const initialWorkload: Workload = {
  id: "workload-1",
  name: "Customer support assistant",
  provider: "OpenAI",
  model: "gpt-4o",
  requestsPerMonth: 40_000,
  inputTokensPerRequest: 2_000,
  outputTokensPerRequest: 500,
  taskType: "chat",
  qualityRequirement: "balanced",
  repeatedPrefixPercent: 25,
  batchEligiblePercent: 10,
};

export default function HomePage() {
  const [workloads, setWorkloads] = useState<Workload[]>([initialWorkload]);
  const [hasCalculated, setHasCalculated] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");

  const isValid = workloadListSchema.safeParse(workloads).success;
  const hasProviderCatalog = workloads.every((workload) =>
    MODEL_OPTIONS.some((item) => item.provider === workload.provider && item.id === workload.model),
  );
  const results = useMemo(() => {
    if (!isValid || !hasProviderCatalog) return [];
    return workloads.map((workload) => {
      const selected = MODEL_OPTIONS.find((item) => item.provider === workload.provider && item.id === workload.model);
      if (!selected) return null;
      return calculateWorkloadCost(workload, selected.pricing);
    });
  }, [workloads, isValid, hasProviderCatalog]);

  const monthlySpend = results.reduce((sum, item) => sum + (item?.monthlyTotal ?? 0), 0);
  const optimization = useMemo(
    () => isValid && hasProviderCatalog
      ? optimizeWorkloads(workloads, MODEL_OPTIONS, OPTIMIZATION_ASSUMPTIONS)
      : null,
    [workloads, isValid, hasProviderCatalog],
  );
  const suggestedSpend = optimization?.optimizedMonthlySpend ?? 0;
  const estimatedSavings = optimization?.monthlySavings ?? 0;

  function updateWorkload(id: string, patch: Partial<Workload>) {
    setWorkloads((current) =>
      current.map((workload) => workload.id === id ? { ...workload, ...patch } : workload),
    );
  }

  function addWorkload() {
    setWorkloads((current) => [
      ...current,
      {
        ...initialWorkload,
        id: `workload-${Date.now()}`,
        name: `Workload ${current.length + 1}`,
      },
    ]);
  }

  function removeWorkload(id: string) {
    setWorkloads((current) => current.filter((workload) => workload.id !== id));
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="LLM Cost Optimizer home">
          <span className="brand-mark"><BarChart3 size={19} /></span>
          <span>meterwise<span className="brand-dot">.</span></span>
        </Link>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#optimizer">Optimizer</a>
          <a href="#how-it-works">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a className="top-cta" href="#optimizer">Analyze spend <ArrowRight size={15} /></a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <div className="eyebrow"><span className="pulse-dot" /> LLM SPEND INTELLIGENCE</div>
          <h1>Your AI bill has<br /><span>room to shrink.</span></h1>
          <p className="hero-description">
            Find the hidden cost in your LLM stack. Compare models, uncover practical savings,
            and make every token work harder.
          </p>
          <a className="primary-button" href="#optimizer">Optimize my spend <ArrowRight size={17} /></a>
          <div className="hero-proof"><span><Check size={14} /> No account required</span><span><Check size={14} /> Estimates, not guesswork</span></div>
        </div>
        <div className="hero-visual" aria-label="Illustrative AI spend overview">
          <div className="visual-glow" />
          <div className="visual-card">
            <div className="visual-card-top"><span>MONTHLY AI SPEND</span><span className="live-label">● ESTIMATE</span></div>
            <div className="visual-total">$2,840<span>.00</span></div>
            <div className="visual-change"><span>↓ 32.4%</span> potential savings</div>
            <div className="bar-chart">
              {[72, 55, 82, 62, 91, 48, 68, 38, 58, 30, 47, 22].map((height, index) => (
                <span key={index} style={{ height: `${height}%` }} />
              ))}
            </div>
            <div className="visual-card-bottom"><span>Current usage</span><span>Optimized usage</span></div>
          </div>
          <div className="floating-chip chip-one"><Sparkles size={15} /> Smart model routing</div>
          <div className="floating-chip chip-two"><Wallet size={15} /> Lower token costs</div>
        </div>
      </section>

      <section className="trust-strip">
        <span>BUILT FOR TEAMS USING</span>
        <strong>OpenAI</strong><strong>Anthropic</strong><strong>Google AI</strong><strong>Mistral</strong><strong>DeepSeek</strong>
      </section>

      <section className="optimizer-section" id="optimizer">
        <div className="section-heading">
          <div><div className="eyebrow">THE COST WORKSPACE</div><h2>Let&apos;s map your workload.</h2></div>
          <p>Start with what you use today. You can add multiple workloads and adjust every number.</p>
        </div>

        <div className="workspace">
          <div className="workload-column">
            <div className="workspace-header"><div><Cpu size={18} /><strong>Your workloads</strong><span className="count-pill">{workloads.length}</span></div><span className="saved-label"><span /> Local draft</span></div>
            {workloads.map((workload, index) => (
              <article className="workload-card" key={workload.id}>
                <div className="workload-card-heading">
                  <div className="workload-number">0{index + 1}</div>
                  <input className="workload-name" aria-label="Workload name" value={workload.name} onChange={(event) => updateWorkload(workload.id, { name: event.target.value })} />
                  {workloads.length > 1 && <button className="icon-button" aria-label="Remove workload" onClick={() => removeWorkload(workload.id)}><Trash2 size={16} /></button>}
                </div>
                <div className="form-grid">
                  <label>Provider<select value={workload.provider} onChange={(event) => {
                    const provider = event.target.value;
                    const first = MODEL_OPTIONS.find((item) => item.provider === provider);
                    updateWorkload(workload.id, { provider, model: first?.id ?? "" });
                  }}><option>OpenAI</option><option disabled>Anthropic — pricing catalogue pending</option><option disabled>Google — pricing catalogue pending</option><option disabled>Mistral — pricing catalogue pending</option><option disabled>DeepSeek — pricing catalogue pending</option></select></label>
                  <label>Current model<select value={workload.model} onChange={(event) => updateWorkload(workload.id, { model: event.target.value })}>{MODEL_OPTIONS.filter((item) => item.provider === workload.provider).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select></label>
                  <label>Requests / month<input type="number" min="0" value={workload.requestsPerMonth} onChange={(event) => updateWorkload(workload.id, { requestsPerMonth: Number(event.target.value) })} /></label>
                  <label>Input tokens / request<input type="number" min="0" value={workload.inputTokensPerRequest} onChange={(event) => updateWorkload(workload.id, { inputTokensPerRequest: Number(event.target.value) })} /></label>
                  <label>Output tokens / request<input type="number" min="0" value={workload.outputTokensPerRequest} onChange={(event) => updateWorkload(workload.id, { outputTokensPerRequest: Number(event.target.value) })} /></label>
                  <label>Task type<select value={workload.taskType} onChange={(event) => updateWorkload(workload.id, { taskType: event.target.value as Workload["taskType"] })}><option value="chat">Chat / support</option><option value="classification">Classification / extraction</option><option value="summarization">Summarization</option><option value="code">Code generation</option><option value="rag">RAG / Q&amp;A</option><option value="agent">Agentic / multi-step</option></select></label><label>Quality requirement<select value={workload.qualityRequirement} onChange={(event) => updateWorkload(workload.id, { qualityRequirement: event.target.value as Workload["qualityRequirement"] })}><option value="frontier">Must stay frontier</option><option value="balanced">Balanced quality/cost</option><option value="lowest-cost">Cheapest that works</option></select></label><label>Estimated cache-hit share of input (%)<input type="number" min="0" max="100" value={workload.repeatedPrefixPercent} onChange={(event) => updateWorkload(workload.id, { repeatedPrefixPercent: Number(event.target.value) })} /></label><label>Batch eligible (%)<input type="number" min="0" max="100" value={workload.batchEligiblePercent} onChange={(event) => updateWorkload(workload.id, { batchEligiblePercent: Number(event.target.value) })} /></label>
                </div>
              </article>
            ))}
            <button className="add-workload" onClick={addWorkload}><Plus size={16} /> Add another workload</button>
            <div className="note-box"><CircleHelp size={16} /><span>Token counts are averages per request. If you don&apos;t know them, start with an estimate and refine it later.</span></div>
          </div>

          <aside className="results-column">
            <div className="results-heading"><div className="eyebrow">YOUR BASELINE</div><h3>Cost snapshot</h3><p>Based on the workload details you&apos;ve entered.</p></div>
            {!hasProviderCatalog && <div className="catalog-notice" role="status">Pricing catalogue pending for this provider. Cost estimates are paused until verified model prices are added.</div>}
            <div className="metric-card"><span>Estimated monthly spend</span><strong>{formatUsd(monthlySpend)}</strong><small>Across {workloads.length} workload{workloads.length === 1 ? "" : "s"}</small></div>
            <div className="metric-card muted-metric"><span>Potential monthly savings*</span><strong>{formatUsd(estimatedSavings)}</strong><small>Scenario estimate across selected optimization levers</small></div>
            <div className="metric-row"><div><span>Current annual spend</span><strong>{formatUsd(monthlySpend * 12)}</strong></div><div><span>Optimized annual spend*</span><strong>{formatUsd(suggestedSpend * 12)}</strong></div></div>
            <button className="calculate-button" onClick={() => { const parsed = workloadListSchema.safeParse(workloads); if (!parsed.success) { setValidationMessage(parsed.error.issues[0]?.message ?? "Please check workload values."); setHasCalculated(false); return; } setValidationMessage(""); setHasCalculated(true); }}>Review cost breakdown <ArrowRight size={16} /></button>{validationMessage && <div role="alert" className="inline-result">{validationMessage}</div>}
            {hasCalculated && optimization && <div className="optimization-breakdown">
              <div className="inline-result"><Check size={15} /> Scenario calculated. Review each workload&apos;s model and savings breakdown.</div>
              {optimization.workloads.map((item) => <div className="breakdown-item" key={item.workloadId}>
                <strong>{item.workloadName}</strong>
                <span>{item.currentModel} → {item.recommendedModel}</span>
                <span>Model-adjusted cost: {formatUsd(item.modelAdjustedMonthlyCost)}</span>
                <span>Cached input: −{formatUsd(item.cacheSavings)} · Batch: −{formatUsd(item.batchSavings)}</span>
                <span>Committed capacity: −{formatUsd(item.committedCapacitySavings)}</span>
                <strong>Estimated monthly savings: {formatUsd(item.monthlySavings)}</strong>
              </div>)}
              <p className="disclaimer">Cached-input and batch savings use the selected model’s listed OpenAI rates. Batch-eligible requests are excluded from the cache estimate to prevent double-counting. The {OPTIMIZATION_ASSUMPTIONS.committedCapacityDiscountPercent}% Meterline committed-capacity discount is a hypothetical assignment scenario, not an OpenAI discount.</p>
            </div>}
            <p className="disclaimer">*OpenAI standard, cached-input, and Batch API rates are sourced from official pricing and prompt-caching documentation. GPT-4o and GPT-4o mini are marked deprecated by OpenAI. Cache-hit share is an estimate you provide; real cache hits depend on eligible repeated prefixes and provider behavior. Meterline capacity savings are hypothetical.</p>
          </aside>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <div className="eyebrow">A CLEARER WAY TO OPTIMIZE</div><h2>From token usage to<br />a smarter AI bill.</h2>
        <div className="steps-grid">
          <div><span>01</span><h3>Map your workloads</h3><p>Tell us which models you use, how often they run, and the size of each request.</p></div>
          <div><span>02</span><h3>Find the cost leaks</h3><p>We compare model options and evaluate caching, batch processing, and routing opportunities.</p></div>
          <div><span>03</span><h3>Make a better call</h3><p>See the trade-offs, estimated savings, and a transparent breakdown behind every number.</p></div>
        </div>
      </section>

      <section className="faq-section" id="faq"><div><div className="eyebrow">GOOD TO KNOW</div><h2>Questions, answered.</h2></div><div className="faq-list"><details><summary>Is this a live connection to my LLM provider?<ChevronDown size={16} /></summary><p>No. The first version uses workload details you enter manually. It does not request provider credentials or access your provider account.</p></details><details><summary>Are the savings guaranteed?<ChevronDown size={16} /></summary><p>No. They are estimates based on the inputs, model pricing, and assumptions shown. You should validate quality and real usage before switching production traffic.</p></details><details><summary>Do I need an account?<ChevronDown size={16} /></summary><p>No account is required to enter workloads and calculate a baseline.</p></details></div></section>

      <footer><Link className="brand" href="/"><span className="brand-mark"><BarChart3 size={17} /></span><span>meterwise<span className="brand-dot">.</span></span></Link><span>Clear numbers. Smarter AI spend.</span><span>Built for the Meterline assignment.</span></footer>
    </main>
  );
}
