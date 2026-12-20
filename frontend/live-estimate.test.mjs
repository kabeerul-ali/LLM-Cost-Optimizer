import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

let server;
let estimateWorkloads;
let compareSpend;
let optimizeWorkloads;
let MODEL_OPTIONS;
let LiveCostSummary;
const assumptions = { committedCapacityDiscountPercent: 20 };
const workload = { id: 'support', name: 'Support chatbot', provider: 'OpenAI', model: 'gpt-5.4', requestsPerMonth: 100000, inputTokensPerRequest: 1500, outputTokensPerRequest: 500, taskType: 'chat', qualityRequirement: 'balanced', repeatedPrefixPercent: 40, batchEligiblePercent: 25 };
before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null }, appType: 'custom' });
  ({ estimateWorkloads, compareSpend } = await server.ssrLoadModule('/src/lib/live-estimate.ts'));
  ({ optimizeWorkloads } = await server.ssrLoadModule('/src/lib/cost-engine.ts'));
  ({ MODEL_OPTIONS } = await server.ssrLoadModule('/src/lib/model-catalog.ts'));
  ({ default: LiveCostSummary } = await server.ssrLoadModule('/src/LiveCostSummary.tsx'));
});
after(async () => { await server?.close(); });

test('live summary uses engine output and responds to input changes and additional workloads', () => {
  const first = estimateWorkloads([workload], assumptions);
  assert.equal(first.error, null);
  assert.equal(first.summary.currentMonthlySpend, 1125);
  assert.deepEqual(first.summary, optimizeWorkloads([workload], MODEL_OPTIONS, assumptions));
  const doubled = estimateWorkloads([{ ...workload, requestsPerMonth: 200000 }], assumptions);
  assert.equal(doubled.summary.currentMonthlySpend, 2250);
  const added = estimateWorkloads([workload, { ...workload, id: 'second' }], assumptions);
  assert.equal(added.summary.currentMonthlySpend, 2250);
  assert.equal(added.summary.optimizedMonthlySpend, doubled.summary.optimizedMonthlySpend);
});
test('unknown, incomplete and invalid workloads pause the preview instead of showing stale amounts', () => {
  for (const invalid of [{ ...workload, model: '' }, { ...workload, model: 'unknown' }, { ...workload, requestsPerMonth: -1 }, { ...workload, repeatedPrefixPercent: 90, cacheWritePercent: 30 }]) {
    const result = estimateWorkloads([invalid], assumptions);
    assert.equal(result.summary, null);
    assert.ok(result.error);
  }
});
test('zero workload and cost-increase bars have an honest denominator', () => {
  const result = estimateWorkloads([{ ...workload, requestsPerMonth: 0 }], assumptions);
  assert.equal(result.summary.currentMonthlySpend, 0);
  assert.equal(result.summary.optimizedMonthlySpend, 0);
  assert.deepEqual(compareSpend(0, 0), { currentWidth: 0, optimizedWidth: 0 });
  assert.deepEqual(compareSpend(100, 25), { currentWidth: 100, optimizedWidth: 25 });
  assert.deepEqual(compareSpend(50, 100), { currentWidth: 50, optimizedWidth: 100 });
});


test('hero renders actual estimator amounts and no illustrative or stale values', () => {
  const { summary } = estimateWorkloads([workload], assumptions);
  const html = renderToStaticMarkup(createElement(LiveCostSummary, { summary, error: null, workloadCount: 1 }));
  assert.match(html, /Live cost snapshot/);
  assert.match(html, /data-testid="hero-current">\$1,125\.00/);
  assert.ok(!html.includes('$2,840'));
  assert.ok(!html.includes('Illustrative monthly cost'));
  const changed = estimateWorkloads([{ ...workload, requestsPerMonth: 200000 }], assumptions);
  const updated = renderToStaticMarkup(createElement(LiveCostSummary, { ...changed, workloadCount: 1 }));
  assert.match(updated, /data-testid="hero-current">\$2,250\.00/);
  const paused = renderToStaticMarkup(createElement(LiveCostSummary, { summary: null, error: 'Select a verified current model.', workloadCount: 1 }));
  assert.match(paused, /Needs review/);
  assert.match(paused, /data-testid="hero-current">—/);
  assert.ok(!paused.includes('$1,125'));
});

test('extracted workloads cannot produce live amounts until explicitly reviewed', () => {
  const pending = estimateWorkloads([workload], assumptions, true);
  assert.equal(pending.summary, null);
  assert.match(pending.error, /confirm them to calculate/);
  const html = renderToStaticMarkup(createElement(LiveCostSummary, { ...pending, workloadCount: 1 }));
  assert.match(html, /Needs review/);
  assert.match(html, /data-testid="hero-current">—/);
  assert.equal(estimateWorkloads([workload], assumptions, false).summary.currentMonthlySpend, 1125);
  assert.equal(estimateWorkloads([{ ...workload, model: '' }], assumptions, false).summary, null);
});
