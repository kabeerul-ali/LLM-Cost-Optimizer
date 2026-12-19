const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });

/** Accept only an HTTPS site origin; never publish a localhost or arbitrary path as canonical. */
export function publicSiteOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && url.pathname === '/' &&
      !url.search && !url.hash && !/^(localhost\.?$|127\.|0\.|\[::1\]$|\[::\]$)/i.test(url.hostname)
      ? url.origin : null;
  } catch { return null; }
}

const canonicalTag = /<link\b[^>]*\brel=["']canonical["'][^>]*>/gi;
const pageUrlTag = /<meta\b[^>]*\bproperty=["']og:url["'][^>]*>/gi;

/** Make static homepage cards absolute at build time (or for the standalone server). */
export function injectHomeOrigin(html, value) {
  const origin = publicSiteOrigin(value);
  if (!origin) return html;
  const page = escapeHtml(new URL('/', origin).href);
  const image = escapeHtml(new URL('/social-card.png', origin).href);
  const revised = html.replace(canonicalTag, '').replace(pageUrlTag, '')
    .replace(/(<meta\b[^>]*\b(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*\bcontent=)["'][^"']*["']/gi,
      (_tag, prefix) => prefix + '"' + image + '"');
  return revised.replace('</head>', '<link rel="canonical" href="' + page + '">\n<meta property="og:url" content="' + page + '">\n</head>');
}
export function reportMetadata(id, savings, frontend, backend) {
  const available = typeof savings === 'number' && Number.isFinite(savings);
  const title = available ? 'LLM cost optimization report | Meterwise' : 'Report unavailable | Meterwise';
  const description = available ? `${savings < 0 ? "Estimated monthly cost increase" : "Estimated monthly savings"}: ${currency.format(Math.abs(savings))}. Explore the workload-level breakdown.` : 'The requested report is unavailable.';
  const page = new URL(`/report/${encodeURIComponent(id)}`, frontend).href;
  const image = new URL(`/api/reports/${encodeURIComponent(id)}/og`, backend).href;
  const meta = (name, value, property = false) => `<meta ${property ? 'property' : 'name'}="${name}" content="${escapeHtml(value)}">`;
  return [meta('robots', 'noindex, nofollow'), meta('description', description), meta('og:type', 'website', true), meta('og:site_name', 'Meterwise', true), meta('og:title', title, true), meta('og:description', description, true), meta('og:url', page, true), meta('twitter:card', 'summary_large_image'), meta('twitter:title', title), meta('twitter:description', description), ...(available ? [meta('og:image', image, true), meta('og:image:width', '1200', true), meta('og:image:height', '630', true), meta('og:image:type', 'image/png', true), meta('og:image:alt', 'Meterwise workload optimization report', true), meta('twitter:image', image), meta('twitter:image:alt', 'Meterwise workload optimization report')] : [])].join('\n');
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
    .replace(/<meta\b[^>]*\b(?:name|property)=["'](?:description|robots|og:[^"']+|twitter:[^"']+)["'][^>]*>/gi, '')
    .replace(canonicalTag, '')
    .replace(/<script\b[^>]*\bid=["']meterwise-home-schema["'][^>]*>[\s\S]*?<\/script>/gi, '');
  return revised.includes('<!-- REPORT_METADATA -->')
    ? revised.replace('<!-- REPORT_METADATA -->', () => tags)
    : revised.replace('</head>', () => `${tags}\n</head>`);
}
