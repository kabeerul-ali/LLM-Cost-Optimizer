import ShareReportLink from "./ShareReportLink";
import LiveCostSummary from "./LiveCostSummary";
import { estimateWorkloads } from "@/lib/live-estimate";
import { apiUrl } from "./api";
import { useEffect, useMemo, useState, type FormEvent } from "react";
import { workloadListSchema } from "@/lib/workload-schema";
import { ArrowRight, Check, ChevronDown, CircleHelp, Cpu, Plus, Trash2 } from "lucide-react";
import {
  formatUsd,
  type Workload,
} from "@/lib/cost-engine";
import { MODEL_OPTIONS, resolveCatalogueModel } from "@/lib/model-catalog";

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
  const [aiReviewPending, setAiReviewPending] = useState(false);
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
          const draft = parsed as { workloads?: unknown; aiDescription?: unknown; aiReviewNotes?: unknown; aiInferredFields?: unknown; aiReviewPending?: unknown };
          const validated = workloadListSchema.safeParse(draft.workloads);
          if (validated.success) {
            setWorkloads(validated.data);
            // Older drafts do not store review state. Require a fresh review for extracted workloads.
            setAiReviewPending(typeof draft.aiReviewPending === "boolean"
              ? draft.aiReviewPending
              : validated.data.some(workload => workload.id.startsWith("ai-workload-")));
          }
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
        JSON.stringify({ workloads, aiDescription, aiReviewNotes, aiInferredFields, aiReviewPending }),
      );
    } catch {
      // Storage can be unavailable (private browsing/quota); the form remains usable.
    }
  }, [draftHydrated, workloads, aiDescription, aiReviewNotes, aiInferredFields, aiReviewPending]);

  const liveEstimate = useMemo(() => estimateWorkloads(workloads, OPTIMIZATION_ASSUMPTIONS, aiReviewPending), [workloads, aiReviewPending]);
  const preview = liveEstimate.summary;
  const optimization = hasCalculated ? preview : null;
  const hasCostIncrease = Boolean(preview && preview.monthlySavings < 0);
  const leverTotals = optimization ? [
    { label: "Model change", value: optimization.workloads.reduce((sum, item) => sum + item.currentMonthlyCost - item.modelAdjustedMonthlyCost, 0) },
    { label: "Prompt caching", value: optimization.workloads.reduce((sum, item) => sum + item.cacheSavings, 0) },
    { label: "Batch pricing", value: optimization.workloads.reduce((sum, item) => sum + item.batchSavings, 0) },
    { label: "Task-aware routing", value: optimization.workloads.reduce((sum, item) => sum + item.routingSavings, 0) },
    { label: "Capacity scenario", value: optimization.workloads.reduce((sum, item) => sum + item.committedCapacitySavings, 0) },
  ] : [];
  const maxLeverValue = Math.max(1, ...leverTotals.map((item) => Math.abs(item.value)));

  function reviewEstimate() {
    // This explicit action confirms extracted values. Never calculate them before it.
    const confirmed = aiReviewPending ? estimateWorkloads(workloads, OPTIMIZATION_ASSUMPTIONS) : liveEstimate;
    if (!confirmed.summary) {
      setValidationMessage(confirmed.error ?? "Review your workload details.");
      setHasCalculated(false);
      return;
    }
    setValidationMessage("");
    setAiReviewPending(false);
    setHasCalculated(true);
  }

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
      const response = await fetch(apiUrl("/api/gemini-intake"), {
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
        const matchingModel = resolveCatalogueModel(item.provider, item.model);
        const notes = [...item.reviewNotes];
        if (!item.model) notes.push("Choose the exact current model before calculating costs.");
        else if (matchingModel?.lifecycle === "deprecated") notes.push("This current model is deprecated. It can be priced as your baseline, but it will not be recommended for a new deployment.");
        if (item.model && !matchingModel) notes.push(`Unmatched model: ${item.model}. Select the exact current model from the catalogue before calculating.`);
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
      setAiReviewPending(true);
      setLeadSaved(false);
      setLeadMessage("");
      setLeadReportUrl("");
      setAiReviewNotes(notesById);
      setAiInferredFields(inferredById);
      setHasCalculated(false);
      setValidationMessage("");
      const providerLabel = payload.providerUsed === "claude-bedrock" ? "Claude on Amazon Bedrock (fallback)" : "Gemini";
      setAiMessage(`${payload.summary ?? "Workload extraction complete."} Extracted with ${providerLabel}. Review every field and the notes on each workload, then confirm inputs to calculate. Daily budget remaining: ${(payload.budget?.remainingUsd ?? 0).toFixed(2)}.`);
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
      const response = await fetch(apiUrl("/api/leads"), {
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
        ? "This report was already saved. The same share link is available below; no duplicate email was sent."
        : payload.emailStatus === "sent"
          ? "Your report is saved. Your confirmation email has been accepted for sending."
          : payload.emailStatus === "not_configured"
            ? "Your report is saved. Email delivery is not configured yet."
            : payload.emailStatus === "failed"
              ? "Your report is saved. The email could not be sent; you can still copy or open your report link below."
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
    setValidationMessage("");
    setLeadSaved(false);
    setLeadMessage("");
    setLeadReportUrl("");
    setWorkloads((current) =>
      current.map((workload) => workload.id === id ? { ...workload, ...patch } : workload),
    );
  }

  function addWorkload() {
    setHasCalculated(false);
    setValidationMessage("");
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
    setValidationMessage("");
    setLeadSaved(false);
    setLeadMessage("");
    setLeadReportUrl("");
    setWorkloads((current) => current.filter((workload) => workload.id !== id));
  }

  return (
    <main className="app-shell">
      <header className="topbar">
        <a className="brand" href="/" aria-label="LLM Cost Optimizer home">
          <img className="brand-mark" src="/brand.svg" alt="" width={32} height={32} />
          <span>meterwise<span className="brand-dot">.</span></span>
        </a>
        <nav className="top-nav" aria-label="Main navigation">
          <a href="#optimizer">Optimizer</a>
          <a href="#how-it-works">How it works</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a className="top-cta" href="#optimizer">Analyze spend <ArrowRight size={15} /></a>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <h1>Understand your <span>LLM costs.</span></h1>
          <p className="hero-description">Compare model prices, estimate caching and batch savings, and make informed decisions about your API spend.</p>
          <a className="primary-button" href="#optimizer">Start cost analysis <ArrowRight size={17} /></a>
          <p className="hero-proof">Free to use. No account or provider credentials required.</p>
        </div>
        <LiveCostSummary summary={preview} error={liveEstimate.error} workloadCount={workloads.length} />
      </section>
      <section className="trust-strip" aria-label="Supported providers">
        <span>Supported providers</span>
        <strong>OpenAI</strong><strong>Anthropic</strong><strong>Google</strong><strong>Mistral</strong><strong>DeepSeek</strong><strong>Groq</strong><strong>Together AI</strong>
      </section>

      <section className="optimizer-section" id="optimizer">
        <div className="section-heading">
          <div><h2>Workload calculator</h2></div>
          <p>Start with what you use today. You can add multiple workloads and adjust every number.</p>
        </div>

        <div className="workspace">
          <div className="workload-column">
            <div className="workspace-header"><div><Cpu size={18} /><strong>Your workloads</strong><span className="count-pill">{workloads.length}</span></div><span className="saved-label"><span /> Local draft</span></div>
            <div className="ai-intake-panel">
              <div className="ai-intake-heading"><div><strong>Describe workloads with AI</strong><span>Describe your usage, then review and edit the extracted fields.</span></div></div>
              <textarea
                aria-label="Describe your LLM workloads"
                maxLength={5_000}
                value={aiDescription}
                onChange={(event) => setAiDescription(event.target.value)}
                placeholder="Example: Our customer support bot uses OpenAI GPT-4o. It gets 50,000 requests per month, with about 2,000 input tokens and 500 output tokens per request..."
              />
              <div className="ai-intake-actions">
                <button className="ai-extract-button" type="button" disabled={isExtracting || aiDescription.trim().length < 20} onClick={extractWithGemini}>
                  {isExtracting ? "Extracting..." : "Extract workload details"}
                </button>
                <span>Max 10 requests per network/day · shared $5/day budget. Sent to Gemini or Claude. Do not include secrets or customer data.</span>
              </div>
              {aiMessage && <p className={aiMessageIsError ? "ai-status ai-status-error" : "ai-status"} role={aiMessageIsError ? "alert" : "status"}>{aiMessage}</p>}
            </div>
            {workloads.map((workload, index) => (
              <article className="workload-card" key={workload.id}>
                <div className="workload-card-heading">
                  <span className="workload-number">{index + 1}</span>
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
                <details className="note-box">
                  <summary>Estimate input tokens from a sample prompt</summary>
                  <SampleTokenEstimate onApply={(tokens) => updateWorkload(workload.id, { inputTokensPerRequest: tokens })} />
                </details>
                <p className="note-box">Cache-read share is the estimated percentage of input tokens billed at cached rates, not simply repeated text. Batch eligibility is the percentage of requests that can wait up to 24 hours. Committed capacity is a hypothetical 20% discount on remaining eligible spend, not a guaranteed offer.</p>
                {(workload.provider === "DeepSeek" || workload.provider === "Groq") && <p className="note-box">This provider has only two selected publicly priced production text models. Some quality tiers may have no matching alternative; no unverified third model is assumed.</p>}
                {aiInferredFields[workload.id]?.length ? <div className="ai-inferred-fields"><strong>AI-inferred or defaulted fields</strong><span>{aiInferredFields[workload.id].join(", ")}</span></div> : null}
                {aiReviewNotes[workload.id]?.length ? <div className="ai-review-notes"><strong>Review these extracted details</strong><ul>{aiReviewNotes[workload.id].map((note, noteIndex) => <li key={noteIndex}>{note}</li>)}</ul></div> : null}
              </article>
            ))}
            <button className="add-workload" onClick={addWorkload}><Plus size={16} /> Add another workload</button>
            <div className="note-box"><CircleHelp size={16} /><span>Token counts are averages per request. If you don&apos;t know them, start with an estimate and refine it later.</span></div>
          </div>

          <aside className="results-column">
            <div className="results-heading"><div className="results-heading-title"><h3>Cost snapshot</h3><span className="results-status">{optimization ? "Reviewed" : aiReviewPending ? "Needs review" : "Live preview"}</span></div><p>{optimization ? "Based on the workload details you reviewed." : aiReviewPending ? "Confirm the extracted workload details before calculating." : "Updates as you edit. Review the breakdown before saving a report."}</p></div>
            {!preview && <div className="catalog-notice" role="status">{liveEstimate.error}</div>}
            <div className="metric-card"><span>Estimated monthly spend</span><strong data-testid="snapshot-current">{preview ? formatUsd(preview.currentMonthlySpend) : "—"}</strong><small>Across {workloads.length} workload{workloads.length === 1 ? "" : "s"}</small></div>
            <div className="metric-card muted-metric"><span>Optimized monthly spend*</span><strong data-testid="snapshot-optimized">{preview ? formatUsd(preview.optimizedMonthlySpend) : "—"}</strong><small>After model selection, caching, Batch, routing and hypothetical capacity savings</small></div>
            <div className={`metric-row${hasCostIncrease ? " is-increase" : ""}`}><div><span>{hasCostIncrease ? "Annual cost increase*" : "Annual savings*"}</span><strong>{preview ? formatUsd(Math.abs(preview.annualSavings)) : "—"}</strong></div><div><span>{hasCostIncrease ? "Monthly cost increase*" : "Monthly savings*"}</span><strong data-testid="snapshot-savings">{preview ? formatUsd(Math.abs(preview.monthlySavings)) : "—"}</strong></div></div>
            <button className="calculate-button" onClick={reviewEstimate}>{aiReviewPending ? "Confirm inputs and calculate" : "Review cost breakdown"} <ArrowRight size={16} /></button>{validationMessage && <div role="alert" className="inline-result validation-error">{validationMessage}</div>}
            {hasCalculated && optimization && <div className="optimization-breakdown">
              <div className="inline-result"><Check size={15} /> Scenario calculated. Deprecated models are retained for baseline pricing but excluded from new recommendations. Review each workload&apos;s model and net cost impact.</div>
              <div className="lever-chart" aria-label="Estimated savings contribution by optimization lever">
                <strong>Estimated savings by lever</strong>
                {leverTotals.map((lever) => (
                  <div key={lever.label} className="lever-chart-row">
                    <span>{lever.label}</span>
                    <div className="lever-chart-track"><div className={`lever-chart-fill${lever.value < 0 ? " is-increase" : ""}`} style={{ width: (Math.abs(lever.value) / maxLeverValue * 100).toFixed(1) + "%" }} /></div>
                    <strong>{lever.value < 0 ? `−${formatUsd(Math.abs(lever.value))}` : formatUsd(lever.value)}</strong>
                  </div>
                ))}
                <small>Positive amounts reduce costs; negative amounts increase them. Capacity savings are a hypothetical scenario.</small>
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
                <span>Prompt-cache net savings/cost: {item.cacheSavings >= 0 ? "−" : "+"}{formatUsd(Math.abs(item.cacheSavings))} · Batch: −{formatUsd(item.batchSavings)}</span>
                <span>Task-aware routing estimate: −{formatUsd(item.routingSavings)}</span>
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
              {leadReportUrl && <ShareReportLink url={leadReportUrl} openLink />}
              <small>The public link shows workload and cost details, but excludes your name, email, and company. Anyone with the link can view it. If email is configured, the same link is included in your confirmation email.</small>
            </form>}
            <p className="disclaimer">*Provider-specific standard, prompt-cache read/write, TTL, and Batch rates are sourced from official pricing documentation. Deprecated models remain selectable only to calculate your existing baseline; they are excluded from recommendations. Model quality tiers are planning heuristics, not benchmark guarantees. Cache-read and cache-write shares are estimates; actual billing depends on eligible prefixes, TTL, and provider behavior. Meterline capacity savings are hypothetical.</p>
          </aside>
        </div>
      </section>

      <section className="how-section" id="how-it-works">
        <h2>How it works</h2>
        <div className="steps-grid">
          <div><h3>Map your workloads</h3><p>Tell us which models you use, how often they run, and the size of each request.</p></div>
          <div><h3>Find the cost leaks</h3><p>We compare model options and evaluate caching, batch processing, and routing opportunities.</p></div>
          <div><h3>Make a better call</h3><p>See the trade-offs, estimated savings, and a transparent breakdown behind every number.</p></div>
        </div>
      </section>

      <section className="faq-section" id="faq"><div><h2>Frequently asked questions</h2></div><div className="faq-list"><details><summary>Is this a live connection to my LLM provider?<ChevronDown size={16} /></summary><p>No. The app does not connect to your OpenAI, Anthropic, or other LLM provider account. If you choose AI intake, your written workload description is sent to Google Gemini first. If Gemini is unavailable, it may be sent to Claude through Amazon Bedrock as a fallback. Do not include secrets or customer-identifiable information. The app does not request your LLM provider credentials.</p></details><details><summary>Is my data stored?<ChevronDown size={16} /></summary><p>Workload drafts stay in your browser. If you save a report, its snapshot and contact details are stored in the backend. Public report links do not contain contact fields.</p></details><details><summary>How accurate is this?<ChevronDown size={16} /></summary><p>Estimates use published token prices and your workload assumptions. Actual invoices depend on provider rules, traffic, and cache behavior.</p></details><details><summary>Are the savings guaranteed?<ChevronDown size={16} /></summary><p>No. They are estimates based on the inputs, model pricing, and assumptions shown. You should validate quality and real usage before switching production traffic.</p></details><details><summary>Do I need an account?<ChevronDown size={16} /></summary><p>No account is required to enter workloads and calculate a baseline.</p></details></div></section>

      <footer><a className="brand" href="/"><img className="brand-mark" src="/brand.svg" alt="" width={32} height={32} /><span>meterwise<span className="brand-dot">.</span></span></a><span>Cost estimates based on published provider prices.</span></footer>
    </main>
  );
}

function SampleTokenEstimate({ onApply }: { onApply: (tokens: number) => void }) {
  const [sample, setSample] = useState("");
  const tokens = Math.ceil(sample.trim().length / 4);
  return <div>
    <label>Sample prompt (include typical system instructions and context)
      <textarea maxLength={20000} rows={3} value={sample} onChange={(event) => setSample(event.target.value)} placeholder="Paste a non-sensitive sample prompt" />
    </label>
    <p>Approximate input tokens: {tokens}. Uses roughly four characters per token for English prose; code, other languages and model tokenizers can differ substantially. Text stays in this component and is not sent to an API.</p>
    <button type="button" disabled={!tokens} onClick={() => onApply(tokens)}>Use estimated input tokens</button>
  </div>;
}
