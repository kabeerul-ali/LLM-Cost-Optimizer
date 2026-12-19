import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { extname, resolve, sep } from 'node:path';
import { fetchReportPreview, injectReportMetadata, injectHomeOrigin } from './report-metadata.mjs';
export { reportMetadata } from './report-metadata.mjs';

const dist = fileURLToPath(new URL('./dist/', import.meta.url));
const defaultBackend = 'http://127.0.0.1:5000';
const types = { '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.map': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8' };

const publicFiles = new Set(['/brand.svg', '/favicon.ico', '/apple-touch-icon.png', '/icon-192.png', '/icon-512.png', '/social-card.png', '/site.webmanifest', '/robots.txt']);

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
      if (publicFiles.has(pathname)) {
        send(200, types[extname(pathname)], await readFile(resolve(base, '.' + pathname)), 'public, max-age=3600');
        return;
      }
      const match = pathname.match(/^\/report\/([^/]+)\/?$/);
      if (pathname !== '/' && !match) { send(404, 'text/plain', 'Not found'); return; }
      let html = await readFile(resolve(base, 'index.html'), 'utf8');
      let status = 200;
      if (match) {
        const id = match[1];
        const preview = await fetchReportPreview(id, backend, fetchReport);
        status = preview.status;
        html = injectReportMetadata(html, id, preview.savings, frontend, backend);
        res.setHeader('X-Robots-Tag', 'noindex, nofollow');
        res.setHeader('Referrer-Policy', 'no-referrer');
      } else { html = injectHomeOrigin(html, frontend); }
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
