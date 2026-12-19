import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { extname, resolve, sep } from 'node:path';

const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const defaultBackend = 'http://127.0.0.1:5000';
const escapeHtml = value => String(value).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);
const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
const types = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.map': 'application/json' };

export function reportMetadata(id, savings, frontend, backend) {
  const available = typeof savings === 'number' && Number.isFinite(savings);
  const title = available ? 'LLM cost optimization report | Meterwise' : 'Report unavailable | Meterwise';
  const description = available ? `Estimated monthly savings: ${currency.format(savings)}. Explore the workload-level breakdown.` : 'The requested report is unavailable.';
  const page = new URL(`/report/${encodeURIComponent(id)}`, frontend).href;
  const image = new URL(`/api/reports/${encodeURIComponent(id)}/og`, backend).href;
  const meta = (name, value, property = false) => `<meta ${property ? 'property' : 'name'}="${name}" content="${escapeHtml(value)}">`;
  return [meta('robots', 'noindex, nofollow'), meta('og:type', 'website', true), meta('og:title', title, true), meta('og:description', description, true), meta('og:url', page, true), meta('twitter:card', 'summary_large_image'), meta('twitter:title', title), meta('twitter:description', description), ...(available ? [meta('og:image', image, true), meta('og:image:width', '1200', true), meta('og:image:height', '630', true), meta('twitter:image', image)] : [])].join('\n');
}

export function makeServer({ backend = process.env.BACKEND_URL || process.env.VITE_API_URL || defaultBackend, frontend = process.env.APP_URL || 'http://127.0.0.1:5173', fetchReport = fetch, directory = dist } = {}) {
  const base = resolve(directory);
  return createServer(async (req, res) => {
    const send = (status, type, body, cache = 'no-store') => {
      res.writeHead(status, { 'Content-Type': type, 'Cache-Control': cache, 'X-Content-Type-Options': 'nosniff' });
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    if (req.method !== 'GET' && req.method !== 'HEAD') { send(405, 'text/plain', 'Method not allowed'); return; }
    try {
      const url = new URL(req.url, frontend);
      const pathname = decodeURIComponent(url.pathname);
      if (pathname.startsWith('/assets/')) {
        const file = resolve(base, `.${pathname}`);
        if (!file.startsWith(base + sep + 'assets' + sep)) { send(404, 'text/plain', 'Not found'); return; }
        send(200, types[extname(file)] || 'application/octet-stream', await readFile(file), 'public, max-age=31536000, immutable');
        return;
      }
      const match = pathname.match(/^\/report\/([^/]+)\/?$/);
      if (pathname !== '/' && !match) { send(404, 'text/plain', 'Not found'); return; }
      let html = await readFile(resolve(base, 'index.html'), 'utf8');
      let status = 200;
      if (match) {
        const id = match[1];
        let savings;
        if (!/^[A-Za-z0-9_-]{32}$/.test(id)) status = 404;
        else {
          try {
            const response = await fetchReport(new URL(`/api/reports/${id}`, backend), { signal: AbortSignal.timeout(6000) });
            if (response.ok) savings = (await response.json()).report?.monthlySavings;
            else status = response.status === 404 ? 404 : 503;
          } catch { status = 503; }
        }
        html = html.replace('</head>', `${reportMetadata(id, savings, frontend, backend)}\n</head>`);
      }
      send(status, 'text/html; charset=utf-8', html);
    } catch (error) {
      const status = error?.code === 'ENOENT' ? 404 : 500;
      send(status, 'text/plain', status === 404 ? 'Not found' : 'Frontend temporarily unavailable');
    }
  });
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT || 5173);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid PORT');
  makeServer().listen(port, () => console.log(`Meterwise frontend listening on port ${port}`));
}
