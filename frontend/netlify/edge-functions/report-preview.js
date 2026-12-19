import { fetchReportPreview, injectReportMetadata } from '../../report-metadata.mjs';

function httpsOrigin(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password && url.pathname === '/' && !url.search && !url.hash ? url.origin : null;
  } catch { return null; }
}

// This is also tested with a mocked Netlify context; actual crawlers receive the same HTML as visitors.
export async function renderReportPage(request, context, backend, fetchReport = fetch, configuredFrontend) {
  const requestUrl = new URL(request.url);
  const match = requestUrl.pathname.match(/^\/report\/([^/]+)\/?$/);
  if (!match || !['GET', 'HEAD'].includes(request.method)) return context.next();
  const id = match[1];
  // The Netlify rewrite serves the Vite SPA shell for a deep report link.
  const response = await context.next();
  if (!response.ok || !response.headers.get('content-type')?.includes('text/html')) return response;
  const frontend = httpsOrigin(configuredFrontend) || requestUrl.origin;
  const api = httpsOrigin(backend);
  const preview = api ? await fetchReportPreview(id, api, fetchReport) : { status: 503 };
  const headers = new Headers(response.headers);
  // The body changes, so the original static-file validators and encoding no longer apply.
  for (const name of ['content-length', 'content-encoding', 'etag', 'last-modified', 'content-range', 'accept-ranges']) headers.delete(name);
  headers.set('Cache-Control', 'no-store');
  headers.set('Netlify-CDN-Cache-Control', 'no-store');
  headers.set('X-Robots-Tag', 'noindex, nofollow');
  headers.set('Referrer-Policy', 'no-referrer');
  const html = request.method === 'HEAD' ? null : injectReportMetadata(await response.text(), id, preview.savings, frontend, api || frontend);
  return new Response(html, { headers, status: preview.status });
}

export default (request, context) => renderReportPage(request, context, Netlify.env.get('BACKEND_URL') || Netlify.env.get('VITE_API_URL'), fetch, Netlify.env.get('APP_URL'));
export const config = { path: '/report/*' };
