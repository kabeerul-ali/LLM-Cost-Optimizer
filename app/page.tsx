"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { workloadListSchema } from "@/lib/workload-schema";
import { ArrowRight, BarChart3, Check, ChevronDown, CircleHelp, Cpu, Plus, Sparkles, Trash2, Wallet } from "lucide-react";
import {
  calculateProviderWorkloadCost,
  formatUsd,
  optimizeWorkloads,
  type Workload,
} from "@/lib/cost-engine";
import { MODEL_OPTIONS } from "@/lib/model-catalog";

const WORKLOAD_DRAFT_KEY = "meterwise:workload-draft:v1";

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
  cacheWritePercent: 0,
  cacheWriteTtl: "5m",
  batchEligiblePercent: 10,
};

export default function HomePage() {
  const [workloads, setWorkloads] = useState<Workload[]>([initialWorkload]);
  const [draftHydrated, setDraftHydrated] = useState(false);
  const [hasCalculated, setHasCalculated] = useState(false);
  const [validationMessage, setValidationMessage] = useState("");
  const [aiDescription, setAiDescription] = useState("");
  const [isExtracting, setIsExtracting] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [aiMessageIsError, setAiMessageIsError] = useState(false);
  const [aiReviewNotes, setAiReviewNotes] = useState<Record<string, string[]>>({});
  const [aiInferredFields, setAiInferredFields] = useState<Record<string, string[]>>({});
  const [leadName, setLeadName] = useState("");
  const [leadEmail, setLeadEmail] = useState("");
  const [leadCompany, setLeadCompany] = useState("");
  const [leadRole, setLeadRole] = useState("");
  const [leadSpendBand, setLeadSpendBand] = useState("");
  const [requestMeterlineCall, setRequestMeterlineCall] = useState(false);
  const [priceDropAlerts, setPriceDropAlerts] = useState(false);
  const [leadFaxNumber, setLeadFaxNumber] = useState("");
  const [leadSubmitting, setLeadSubmitting] = useState(false);
  const [leadMessage, setLeadMessage] = useState("");
  const [leadMessageIsError, setLeadMessageIsError] = useState(false);
  const [leadSaved, setLeadSaved] = useState(false);
  const [leadReportUrl, setLeadReportUrl] = useState("");

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(WORKLOAD_DRAFT_KEY);
      if (saved) {
        const parsed: unknown = JSON.parse(saved);
        if (parsed && typeof parsed === "object" && "workloads" in parsed) {
          const draft = parsed as { workloads?: unknown; aiDescription?: unknown; aiReviewNotes?: unknown; aiInferredFields?: unknown };
          const validated = workloadListSchema.safeParse(draft.workloads);
          if (validated.success) setWorkloads(validated.data);
          if (typeof draft.aiDescription === "string") setAiDescription(draft.aiDescription.slice(0, 5_000));
          if (draft.aiReviewNotes && typeof draft.aiReviewNotes === "object" && !Array.isArray(draft.aiReviewNotes)) {
            const notes = Object.entries(draft.aiReviewNotes).filter((entry): entry is [string, string[]] =>
              Array.isArray(entry[1]) && entry[1].every((item) => typeof item === "string" && item.length <= 240),
            );
            setAiReviewNotes(Object.fromEntries(notes));
          }
          if (draft.aiInferredFields && typeof draft.aiInferredFields === "object" && !Array.isArray(draft.aiInferredFields)) {
            const inferred = Object.entries(draft.aiInferredFields).filter((entry): entry is [string, string[]] =>
              Array.isArray(entry[1]) && entry[1].every((item) => typeof item === "string" && item.length <= 80),
            );
            setAiInferredFields(Object.fromEntries(inferred));
          }
        }
      }
    } catch {
      // A blocked or malformed local draft must never prevent manual entry.
    } finally {
      setDraftHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!draftHydrated) return;
    try {
      window.localStorage.setItem(
        WORKLOAD_DRAFT_KEY,
        JSON.stringify({ workloads, aiDescription, aiReviewNotes, aiInferredFields }),
      );
    } catch {
      // Storage can be unavailable (private browsing/quota); the form remains usable.
    }
  }, [draftHydrated, workloads, aiDescription, aiReviewNotes, aiInferredFields]);

  const isValid = workloadListSchema.safeParse(workloads).success;
  const hasProviderCatalog = workloads.every((workload) =>
    MODEL_OPTIONS.some((item) => item.provider === workload.provider && item.id === workload.model),
  );
  const results = useMemo(() => {
    if (!hasCalculated || !isValid || !hasProviderCatalog) return [];
    return workloads.map((workload) => {
      const selected = MODEL_OPTIONS.find((item) => item.provider === workload.provider && item.id === workload.model);
      if (!selected) return null;
      return calculateProviderWorkloadCost(workload, selected.pricing);
    });
  }, [workloads, isValid, hasProviderCatalog, hasCalculated]);

  const monthlySpend = results.reduce((sum, item) => sum + (item?.monthlyTotal ?? 0), 0);
  const optimization = useMemo(
    () => hasCalculated && isValid && hasProviderCatalog
      ? optimizeWorkloads(workloads, MODEL_OPTIONS, OPTIMIZATION_ASSUMPTIONS)
      : null,
    [workloads, isValid, hasProviderCatalog, hasCalculated],
  );
  const suggestedSpend = optimization?.optimizedMonthlySpend ?? 0;
  const estimatedSavings = optimization?.monthlySavings ?? 0;
  const leverTotals = optimization ? [
    { label: "Model downgrade", value: Math.max(0, optimization.workloads.reduce((sum, item) => sum + item.currentMonthlyCost - item.modelAdjustedMonthlyCost, 0)) },
    { label: "Prompt caching", value: Math.max(0, optimization.workloads.reduce((sum, item) => sum + item.cacheSavings, 0)) },
    { label: "Batch pricing", value: Math.max(0, optimization.workloads.reduce((sum, item) => sum + item.batchSavings, 0)) },
    { label: "Task-aware routing", value: Math.max(0, optimization.workloads.reduce((sum, item) => sum + item.routingSavings, 0)) },
  ] : [];
  const maxLeverValue = Math.max(1, ...leverTotals.map((item) => item.value));

  async function extractWithGemini() {
    if (aiDescription.trim().length < 20) {
      setAiMessageIsError(true);
      setAiMessage("Please describe your workload in at least 20 characters.");
      return;
    }
    setIsExtracting(true);
    setAiMessage("");
    setAiMessageIsError(false);
    try {
      const response = await fetch("/api/gemini-intake", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: aiDescription }),
      });
      const payload = await response.json() as {
        error?: string;
        summary?: string;
        providerUsed?: "gemini" | "claude-bedrock";
        fallbackUsed?: boolean;
        workloads?: Array<{
          name: string;
          provider: Workload["provider"];
          model: string;
          requestsPerMonth: number;
          inputTokensPerRequest: number;
          outputTokensPerRequest: number;
          taskType: Workload["taskType"];
          qualityRequirement: Workload["qualityRequirement"];
          repeatedPrefixPercent: number;
          cacheWritePercent?: number;
          cacheWriteTtl?: "5m" | "1h";
          batchEligiblePercent: number;
          reviewNotes: string[];
          inferredFields: string[];
        }>;
        budget?: { remainingUsd: number };
      };
      if (!response.ok || !payload.workloads?.length) {
        throw new Error(payload.error ?? "Could not extract workloads. You can still use manual entry.");
      }
      const notesById: Record<string, string[]> = {};
      const inferredById: Record<string, string[]> = {};
      const extracted = payload.workloads.map((item, index): Workload => {
        const id = `ai-workload-${Date.now()}-${index}`;
        const matchingModel = MODEL_OPTIONS.find(
          (model) => model.provider === item.provider && model.id === item.model,
        );
        const notes = [...item.reviewNotes];
        if (!item.model) notes.push("Choose the exact current model before calculating costs.");
        else if (matchingModel?.lifecycle === "deprecated") notes.push("This current model is deprecated. It can be priced as your baseline, but it will not be recommended for a new deployment.");
        if (!matchingModel) notes.push("This provider/model is not in the verified pricing catalogue; cost calculations remain paused.");
        if (item.cacheWritePercent && item.provider !== "Anthropic") notes.push("Cache-write cost modeling is currently enabled only for Anthropic; cache-write share was reset to 0.");
        notesById[id] = [...new Set(notes)];
        inferredById[id] = item.inferredFields;
        return {
          id,
          name: item.name,
          provider: item.provider,
          model: matchingModel?.id ?? "",
          requestsPerMonth: item.requestsPerMonth,
          inputTokensPerRequest: item.inputTokensPerRequest,
          outputTokensPerRequest: item.outputTokensPerRequest,
          taskType: item.taskType,
          qualityRequirement: item.qualityRequirement,
          repeatedPrefixPercent: item.repeatedPrefixPercent,
          cacheWritePercent: item.provider === "Anthropic" ? item.cacheWritePercent ?? 0 : 0,
          cacheWriteTtl: item.cacheWriteTtl ?? "5m",
          batchEligiblePercent: item.batchEligiblePercent,
        };
      });
      setWorkloads(extracted);
      setAiReviewNotes(notesById);
      setAiInferredFields(inferredById);
      setHasCalculated(false);
      setValidationMessage("");
      const providerLabel = payload.providerUsed === "claude-bedrock" ? "Claude on Amazon Bedrock (fallback)" : "Gemini";
      setAiMessage(`${payload.summary ?? "Workload extraction complete."} Extracted with ${providerLabel}. Review every field and the notes on each workload before calculating. Daily budget remaining: ${(payload.budget?.remainingUsd ?? 0).toFixed(2)}.`);
    } catch (error) {
      setAiMessageIsError(true);
      setAiMessage(error instanceof Error ? error.message : "AI intake failed. Please use manual entry.");
    } finally {
      setIsExtracting(false);
    }
  }

  async function submitLead(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!optimization || !hasCalculated) return;
    setLeadSubmitting(true);
    setLeadMessage("");
    setLeadMessageIsError(false);
    setLeadReportUrl("");
    try {
      const response = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: leadName,
          email: leadEmail,
          company: leadCompany,
          role: leadRole,
          monthlySpendBand: leadSpendBand,
          requestMeterlineCall,
          priceDropAlerts,
          fax_number: leadFaxNumber,
          report: {
            currentMonthlySpend: optimization.currentMonthlySpend,
            optimizedMonthlySpend: optimization.optimizedMonthlySpend,
            monthlySavings: optimization.monthlySavings,
            annualSavings: optimization.annualSavings,
            workloads,
            optimizationWorkloads: optimization.workloads,
          },
        }),
      });
      const payload = await response.json() as { error?: string; success?: boolean; leadId?: string; duplicate?: boolean; reportUrl?: string; emailStatus?: "sent" | "not_configured" | "failed" | "unknown" | "duplicate" };
      if (!response.ok || !payload.success) throw new Error(payload.error ?? "Could not save your details.");
      if (!payload.leadId && !payload.duplicate) {
        throw new Error("Your submission was not stored. Please try again.");
      }
      setLeadSaved(true);
      setLeadReportUrl(payload.reportUrl ?? "");
      setLeadMessage(payload.duplicate
        ? "This report was already saved. No duplicate email was sent."
        : payload.emailStatus === "sent"
          ? "Your report is saved, and a summary email has been sent."
          : payload.emailStatus === "not_configured"
            ? "Your report is saved. Email delivery is not configured yet."
            : payload.emailStatus === "failed"
              ? "Your report is saved, but the confirmation email could not be sent. Please check the email settings."
              : "Your report is saved. Email delivery status could not be confirmed.");
    } catch (error) {
      setLeadMessageIsError(true);
      setLeadMessage(error instanceof Error ? error.message : "Lead capture failed. Please try again.");
    } finally {
      setLeadSubmitting(false);
    }
  }

  function updateWorkload(id: string, patch: Partial<Workload>) {
    setHasCalculated(false);
    setLeadSaved(false);
    setLeadMessage("");
    setLeadReportUrl("");
    setWorkloads((current) =>
      current.map((workload) => workload.id === id ? { ...workload, ...patch } : workload),
    );
  }

  function addWorkload() {
    setHasCalculated(false);
    setLeadSaved(false);
    setLeadMessage("");
    setLeadReportUrl("");
    setWorkloads((current) => [
      ...current,
      {
        ...initialWorkload,
        id: `workload-${Date.now()}`,
        model: "gpt-5.4-mini",
        name: `Workload ${current.length + 1}`,
      },
    ]);
  }

  function removeWorkload(id: string) {
    setHasCalculated(false);
    setLeadSaved(false);
    setLeadMessage("");
    setLeadReportUrl("");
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
        <strong>OpenAI</strong><strong>Anthropic</strong><strong>Google AI</strong><strong>Mistral</strong><strong>DeepSeek</strong><strong>Together AI</strong>
      </section>

      <section className="optimizer-section" id="optimizer">
        <div className="section-heading">
          <div><div className="eyebrow">THE COST WORKSPACE</div><h2>Let&apos;s map your workload.</h2></div>
          <p>Start with what you use today. You can add multiple workloads and adjust every number.</p>
        </div>

        <div className="workspace">
          <div className="workload-column">
            <div className="workspace-header"><div><Cpu size={18} /><strong>Your workloads</strong><span className="count-pill">{workloads.length}</span></div><span className="saved-label"><span /> Local draft</span></div>
            <div className="ai-intake-panel">
              <div className="ai-intake-heading"><Sparkles size={17} /><div><strong>Describe workloads with AI</strong><span>Gemini turns plain English into editable workload fields.</span></div></div>
              <textarea
                aria-label="Describe your LLM workloads"
                maxLength={5_000}
                value={aiDescription}
                onChange={(event) => setAiDescription(event.target.value)}
                placeholder="Example: Our customer support bot uses OpenAI GPT-4o. It gets 50,000 requests per month, with about 2,000 input tokens and 500 output tokens per request..."
              />
              <div className="ai-intake-actions">
                <button className="ai-extract-button" type="button" disabled={isExtracting || aiDescription.trim().length < 20} onClick={extractWithGemini}>
                  <Sparkles size={15} /> {isExtracting ? "Extracting..." : "Extract workload details"}
                </button>
                <span>Max 10 requests per network/day · shared $5/day budget. Sent to Google Gemini; do not include secrets or customer-identifiable data.</span>
              </div>
              {aiMessage && <p className={aiMessageIsError ? "ai-status ai-status-error" : "ai-status"} role={aiMessageIsError ? "alert" : "status"}>{aiMessage}</p>}
            </div>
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
                    const first = MODEL_OPTIONS.find((item) => item.provider === provider && item.lifecycle !== "deprecated")
                      ?? MODEL_OPTIONS.find((item) => item.provider === provider);
                    updateWorkload(workload.id, { provider, model: first?.id ?? "", cacheWritePercent: provider === "Anthropic" ? workload.cacheWritePercent ?? 0 : 0 });
                  }}><option value="OpenAI">OpenAI</option><option value="Anthropic">Anthropic Claude API</option><option value="Google">Google Gemini API</option><option value="Mistral">Mistral</option><option value="DeepSeek">DeepSeek API</option><option value="Groq">Groq</option><option value="Together">Together AI</option></select></label>
                  <label>Current model<select value={workload.model} onChange={(event) => updateWorkload(workload.id, { model: event.target.value })}><option value="">Select a verified model</option>{MODEL_OPTIONS.filter((item) => item.provider === workload.provider).map((item) => <option key={item.id} value={item.id}>{item.label}</option>)}</select>{MODEL_OPTIONS.find((item) => item.provider === workload.provider && item.id === workload.model)?.pricingNote && <small>{MODEL_OPTIONS.find((item) => item.provider === workload.provider && item.id === workload.model)?.pricingNote}</small>}</label>
                  <label>Requests / month<input type="number" min="0" value={workload.requestsPerMonth} onChange={(event) => updateWorkload(workload.id, { requestsPerMonth: Number(event.target.value) })} /></label>
                  <label>Input tokens / request<input type="number" min="0" value={workload.inputTokensPerRequest} onChange={(event) => updateWorkload(workload.id, { inputTokensPerRequest: Number(event.target.value) })} /></label>
                  <label>Output tokens / request<input type="number" min="0" value={workload.outputTokensPerRequest} onChange={(event) => updateWorkload(workload.id, { outputTokensPerRequest: Number(event.target.value) })} /></label>
                  <label>Task type<select value={workload.taskType} onChange={(event) => updateWorkload(workload.id, { taskType: event.target.value as Workload["taskType"] })}><option value="chat">Chat / support</option><option value="classification">Classification / extraction</option><option value="summarization">Summarization</option><option value="code">Code generation</option><option value="rag">RAG / Q&amp;A</option><option value="agent">Agentic / multi-step</option></select></label><label>Quality requirement<select value={workload.qualityRequirement} onChange={(event) => updateWorkload(workload.id, { qualityRequirement: event.target.value as Workload["qualityRequirement"] })}><option value="frontier">Must stay frontier</option><option value="balanced">Balanced quality/cost</option><option value="lowest-cost">Cheapest that works</option></select></label><label>Estimated cache-read share of input (%)<input type="number" min="0" max="100" step="1" aria-label="Estimated cache-read share percentage (0 to 100)" value={workload.repeatedPrefixPercent} onChange={(event) => updateWorkload(workload.id, { repeatedPrefixPercent: Math.min(100, Math.max(0, Number(event.target.value) || 0)) })} /></label>{workload.provider === "Anthropic" && <><label>Estimated cache-write share (%)<input type="number" min="0" max="100" step="1" aria-label="Estimated cache-write share percentage (0 to 100)" value={workload.cacheWritePercent ?? 0} onChange={(event) => updateWorkload(workload.id, { cacheWritePercent: Math.min(100, Math.max(0, Number(event.target.value) || 0)) })} /></label><label>Cache-write TTL<select value={workload.cacheWriteTtl ?? "5m"} onChange={(event) => updateWorkload(workload.id, { cacheWriteTtl: event.target.value as "5m" | "1h" })}><option value="5m">5 minutes (1.25× input)</option><option value="1h">1 hour (2× input)</option></select></label></>}<label>Batch eligible (%)<input type="number" min="0" max="100" step="1" aria-label="Batch eligible percentage (0 to 100)" value={workload.batchEligiblePercent} onChange={(event) => updateWorkload(workload.id, { batchEligiblePercent: Math.min(100, Math.max(0, Number(event.target.value) || 0)) })} /></label>
                </div>
                {aiInferredFields[workload.id]?.length ? <div className="ai-inferred-fields"><strong>AI-inferred or defaulted fields</strong><span>{aiInferredFields[workload.id].join(", ")}</span></div> : null}
                {aiReviewNotes[workload.id]?.length ? <div className="ai-review-notes"><strong>Review these extracted details</strong><ul>{aiReviewNotes[workload.id].map((note, noteIndex) => <li key={noteIndex}>{note}</li>)}</ul></div> : null}
              </article>
            ))}
            <button className="add-workload" onClick={addWorkload}><Plus size={16} /> Add another workload</button>
            <div className="note-box"><CircleHelp size={16} /><span>Token counts are averages per request. If you don&apos;t know them, start with an estimate and refine it later.</span></div>
          </div>

          <aside className="results-column">
            <div className="results-heading"><div className="eyebrow">YOUR BASELINE</div><h3>Cost snapshot</h3><p>{hasCalculated ? "Based on the workload details you reviewed." : "Review your workload details, then calculate to see costs."}</p></div>
            {!hasProviderCatalog && <div className="catalog-notice" role="status">Pricing catalogue pending for this provider. Cost estimates are paused until verified model prices are added.</div>}
            <div className="metric-card"><span>Estimated monthly spend</span><strong>{hasCalculated ? formatUsd(monthlySpend) : "—"}</strong><small>Across {workloads.length} workload{workloads.length === 1 ? "" : "s"}</small></div>
            <div className="metric-card muted-metric"><span>{estimatedSavings > 0 ? "Potential monthly savings*" : estimatedSavings < 0 ? "Estimated monthly cost increase*" : "No estimated monthly savings*"}</span><strong>{hasCalculated ? formatUsd(Math.abs(estimatedSavings)) : "—"}</strong><small>{estimatedSavings > 0 ? "Scenario estimate across selected optimization levers" : estimatedSavings < 0 ? "The selected active-model scenario costs more than the current baseline" : "The selected scenario does not reduce estimated spend"}</small></div>
            <div className="metric-row"><div><span>Current annual spend</span><strong>{hasCalculated ? formatUsd(monthlySpend * 12) : "—"}</strong></div><div><span>Optimized annual spend*</span><strong>{hasCalculated ? formatUsd(suggestedSpend * 12) : "—"}</strong></div></div>
            <button className="calculate-button" onClick={() => { const parsed = workloadListSchema.safeParse(workloads); if (!parsed.success) { setValidationMessage(parsed.error.issues[0]?.message ?? "Please check workload values."); setHasCalculated(false); return; } setValidationMessage(""); setHasCalculated(true); }}>Review cost breakdown <ArrowRight size={16} /></button>{validationMessage && <div role="alert" className="inline-result">{validationMessage}</div>}
            {hasCalculated && optimization && <div className="optimization-breakdown">
              <div className="inline-result"><Check size={15} /> Scenario calculated. Deprecated models are retained for baseline pricing but excluded from new recommendations. Review each workload&apos;s model and net cost impact.</div>
              <div className="lever-chart" aria-label="Estimated savings contribution by optimization lever">
                <strong>Estimated savings by lever</strong>
                {leverTotals.map((lever) => (
                  <div key={lever.label} className="lever-chart-row">
                    <span>{lever.label}</span>
                    <div className="lever-chart-track"><div className="lever-chart-fill" style={{ width: (lever.value / maxLeverValue * 100).toFixed(1) + "%" }} /></div>
                    <strong>{formatUsd(lever.value)}</strong>
                  </div>
                ))}
                <small>Model downgrade, caching, Batch, and routing are estimates; the engine applies them to non-overlapping traffic shares where required.</small>
              </div>
              {optimization.workloads.map((item) => <div className="breakdown-item" key={item.workloadId}>
                <strong>{item.workloadName}</strong>
                <span>{item.currentModel} → {item.recommendedModel}</span>
                <div className="model-options">
                  <strong>Top eligible model options</strong>
                  {item.topModelOptions.map((option, optionIndex) => (
                    <div className="model-option-row" key={option.id}>
                      <span>{optionIndex + 1}. {option.label} · {option.qualityTier}<small>{option.tradeoff}</small></span>
                      <strong>{formatUsd(option.standardMonthlyCost)} / month</strong>
                    </div>
                  ))}
                  <small>Standard token cost before cache, Batch, and Meterline assumptions. Options are limited to active models meeting your quality requirement.</small>
                </div>
                <span>Model-adjusted cost: {formatUsd(item.modelAdjustedMonthlyCost)}</span>
                <span>Prompt-cache net savings/cost: {item.cacheSavings >= 0 ? "−" : "+"}{formatUsd(Math.abs(item.cacheSavings))} · Batch: −{formatUsd(item.batchSavings)}</span>\n                <span>Task-aware routing estimate: −{formatUsd(item.routingSavings)}</span>
                <span>Committed capacity: −{formatUsd(item.committedCapacitySavings)}</span>
                <strong>{item.monthlySavings >= 0 ? "Net monthly savings: " : "Net monthly cost increase: "}{formatUsd(Math.abs(item.monthlySavings))}</strong>
                {item.notes.length > 0 && <ul>{item.notes.map((note, noteIndex) => <li key={noteIndex}>{note}</li>)}</ul>}
              </div>)}
              <p className="disclaimer">Provider-specific cache-read, cache-write, TTL, and Batch rates are used. Anthropic Claude API and Google Gemini Batch discounts are applied after cache pricing where their provider documentation says the discounts stack. Google estimates use cached-token rates and do not include explicit-cache storage fees. DeepSeek estimates use conservative peak-hour rates; off-peak rates may be 50% lower. No DeepSeek Batch discount is modelled because no Batch token rates are listed. Together AI cached-input rates are model-specific; no Batch discount is modelled for these selected chat models. These prices are not Amazon Bedrock rates. The {OPTIMIZATION_ASSUMPTIONS.committedCapacityDiscountPercent}% Meterline committed-capacity discount is a hypothetical assignment scenario, not an OpenAI discount.</p>
            </div>}
            {hasCalculated && optimization && <form className="lead-capture" onSubmit={submitLead}>
              {optimization.monthlySavings > 1_000 && <div className="meterline-offer"><strong>Your estimated savings exceed $1,000/month.</strong><span>Ask Meterline to contact you about committed-capacity options. This is a request for follow-up, not a booked meeting.</span><label><input type="checkbox" checked={requestMeterlineCall} onChange={(event) => setRequestMeterlineCall(event.target.checked)} /> I would like a Meterline call about committed capacity.</label></div>}
              {optimization.monthlySavings < 50 && <div className="price-alert-offer"><strong>Your stack may already be efficient.</strong><span>We will not invent savings. You can register interest in price-change updates for this stack.</span><label><input type="checkbox" checked={priceDropAlerts} onChange={(event) => setPriceDropAlerts(event.target.checked)} /> Sign me up for future price-change updates.</label><small>Price-change email automation is not active yet; this records your interest.</small></div>}
              <div className="lead-capture-heading"><strong>Get your shareable optimization report</strong><span>Save your results and get a public link you can share.</span></div>
              <input className="lead-honeypot" type="text" name="fax_number" value={leadFaxNumber} onChange={(event) => setLeadFaxNumber(event.target.value)} tabIndex={-1} autoComplete="new-password" aria-hidden="true" />
              <label>Your name<input required minLength={2} maxLength={100} value={leadName} onChange={(event) => { setLeadName(event.target.value); setLeadSaved(false); setLeadReportUrl(""); }} autoComplete="name" /></label>
              <label>Work email<input required type="email" maxLength={254} value={leadEmail} onChange={(event) => { setLeadEmail(event.target.value); setLeadSaved(false); setLeadReportUrl(""); }} autoComplete="email" /></label>
              <label>Company <span className="optional-label">(optional)</span><input maxLength={120} value={leadCompany} onChange={(event) => { setLeadCompany(event.target.value); setLeadSaved(false); setLeadReportUrl(""); }} autoComplete="organization" /></label>
              <label>Role <span className="optional-label">(optional)</span><input maxLength={100} value={leadRole} onChange={(event) => { setLeadRole(event.target.value); setLeadSaved(false); setLeadReportUrl(""); }} placeholder="Engineering Manager" /></label>
              <label>Monthly LLM spend <span className="optional-label">(optional)</span><select value={leadSpendBand} onChange={(event) => { setLeadSpendBand(event.target.value); setLeadSaved(false); setLeadReportUrl(""); }}><option value="">Select a spend range</option><option value="under-100">Under $100</option><option value="100-1k">$100-$1,000</option><option value="1k-10k">$1,000-$10,000</option><option value="10k-50k">$10,000-$50,000</option><option value="50k-plus">$50,000+</option></select></label>
              <button className="calculate-button" type="submit" disabled={leadSubmitting || leadSaved}>{leadSubmitting ? "Saving..." : leadSaved ? "Report details saved" : "Save my report"} <ArrowRight size={16} /></button>
              {leadMessage && <p className={leadMessageIsError ? "lead-status lead-status-error" : "lead-status"} role={leadMessageIsError ? "alert" : "status"}>{leadMessage}</p>}
              {leadReportUrl && <a className="lead-report-link" href={leadReportUrl} target="_blank" rel="noreferrer">Open public report <ArrowRight size={14} /></a>}
              <small>The public link shows workload and cost details, but excludes your name, email, and company. Anyone with the link can view it. If email is configured, the same link is included in your confirmation email.</small>
            </form>}
            <p className="disclaimer">*Provider-specific standard, prompt-cache read/write, TTL, and Batch rates are sourced from official pricing documentation. Deprecated models remain selectable only to calculate your existing baseline; they are excluded from recommendations. Model quality tiers are planning heuristics, not benchmark guarantees. Cache-read and cache-write shares are estimates; actual billing depends on eligible prefixes, TTL, and provider behavior. Meterline capacity savings are hypothetical.</p>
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

      <section className="faq-section" id="faq"><div><div className="eyebrow">GOOD TO KNOW</div><h2>Questions, answered.</h2></div><div className="faq-list"><details><summary>Is this a live connection to my LLM provider?<ChevronDown size={16} /></summary><p>No. The app does not connect to your OpenAI, Anthropic, or other LLM provider account. If you choose AI intake, your written workload description is sent to Google Gemini first. If Gemini is unavailable, it may be sent to Claude through Amazon Bedrock as a fallback. Do not include secrets or customer-identifiable information. The app does not request your LLM provider credentials.</p></details><details><summary>Are the savings guaranteed?<ChevronDown size={16} /></summary><p>No. They are estimates based on the inputs, model pricing, and assumptions shown. You should validate quality and real usage before switching production traffic.</p></details><details><summary>Do I need an account?<ChevronDown size={16} /></summary><p>No account is required to enter workloads and calculate a baseline.</p></details></div></section>

      <footer><Link className="brand" href="/"><span className="brand-mark"><BarChart3 size={17} /></span><span>meterwise<span className="brand-dot">.</span></span></Link><span>Clear numbers. Smarter AI spend.</span><span>Built for the Meterline assignment.</span></footer>
    </main>
  );
}
