const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
export function reportMetadata(id, savings, frontend, backend) {
  const available = typeof savings === 'number' && Number.isFinite(savings);
  const title = available ? 'LLM cost optimization report | Meterwise' : 'Report unavailable | Meterwise';
  const description = available ? `${savings < 0 ? "Estimated monthly cost increase" : "Estimated monthly savings"}: ${currency.format(Math.abs(savings))}. Explore the workload-level breakdown.` : 'The requested report is unavailable.';
  const page = new URL(`/report/${encodeURIComponent(id)}`, frontend).href;
  const image = new URL(`/api/reports/${encodeURIComponent(id)}/og`, backend).href;
  const meta = (name, value, property = false) => `<meta ${property ? 'property' : 'name'}="${name}" content="${escapeHtml(value)}">`;
  return [meta('robots', 'noindex, nofollow'), meta('og:type', 'website', true), meta('og:title', title, true), meta('og:description', description, true), meta('og:url', page, true), meta('twitter:card', 'summary_large_image'), meta('twitter:title', title), meta('twitter:description', description), ...(available ? [meta('og:image', image, true), meta('og:image:width', '1200', true), meta('og:image:height', '630', true), meta('twitter:image', image)] : [])].join('\n');
}

/** Fetch only the public snapshot and never pass contact data into metadata. */
export async function fetchReportPreview(id, backend, fetchReport = fetch) {
  if (!/^[A-Za-z0-9_-]{32}$/.test(id)) return { status: 404 };
  try {
    const response = await fetchReport(new URL(`/api/reports/${id}`, backend), { signal: AbortSignal.timeout(6000) });
    if (!response.ok) return { status: response.status === 404 ? 404 : 503 };
    const savings = (await response.json()).report?.monthlySavings;
    return typeof savings === 'number' && Number.isFinite(savings) ? { status: 200, savings } : { status: 503 };
  } catch { return { status: 503 }; }
}

export function injectReportMetadata(html, id, savings, frontend, backend) {
  const title = typeof savings === 'number' && Number.isFinite(savings) ? 'LLM cost optimization report | Meterwise' : 'Report unavailable | Meterwise';
  const tags = reportMetadata(id, savings, frontend, backend);
  const revised = html.replace(/<title>[^<]*<\/title>/i, `<title>${title}</title>`)
    .replace(/<meta\s+name="description"[^>]*>/i, '');
  return revised.includes('<!-- REPORT_METADATA -->')
    ? revised.replace('<!-- REPORT_METADATA -->', tags)
    : revised.replace('</head>', `${tags}\n</head>`);
}
