import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { makeServer, reportMetadata } from './server.mjs';
import { injectHomeOrigin, injectReportMetadata, publicSiteOrigin } from './report-metadata.mjs';
import { renderReportPage, config } from './netlify/edge-functions/report-preview.js';

const id = 'Abcdefghijklmnopqrstuvwxyz123456';
test('social metadata uses frontend page and backend image URLs', () => {
  const html = reportMetadata(id, 123.45, 'https://app.example', 'https://api.example');
  assert.match(html, /noindex, nofollow/);
  assert.ok(html.includes(`https://app.example/report/${id}`));
  assert.ok(html.includes(`https://api.example/api/reports/${id}/og`));
  assert.ok(html.includes('$123.45'));
  assert.ok(!reportMetadata(id, undefined, 'https://app.example', 'https://api.example').includes('og:image'));
});
test('independent production frontend serves UI, assets, public metadata and 404s', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'meterwise-front-'));
  await mkdir(join(directory, 'assets'));
  await writeFile(join(directory, 'index.html'), '<html><head></head><body>Meterwise</body></html>');
  await writeFile(join(directory, 'assets/ui.js'), 'export {};');
  await writeFile(join(directory, 'brand.svg'), '<svg/>');
  await writeFile(join(directory, 'site.webmanifest'), '{}');
  await writeFile(join(directory, 'social-card.png'), 'test image');
  const server = makeServer({ directory, frontend: 'https://app.example', backend: 'https://api.example', fetchReport: async () => ({ ok: true, json: async () => ({ report: { monthlySavings: 42 } }) }) });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.match(await (await fetch(origin)).text(), /Meterwise/);
    assert.equal((await fetch(origin + '/assets/ui.js')).status, 200);
    const icon = await fetch(origin + '/brand.svg');
    assert.equal(icon.status, 200);
    assert.equal(icon.headers.get('content-type'), 'image/svg+xml');
    assert.equal((await fetch(origin + '/site.webmanifest')).headers.get('content-type'), 'application/manifest+json');
    const image = await fetch(origin + '/social-card.png', { method: 'HEAD' });
    assert.equal(image.headers.get('content-type'), 'image/png');
    assert.equal(await image.text(), '');
    assert.equal((await fetch(origin + '/unlisted.json')).status, 404);
    const report = await fetch(origin + '/report/' + id);
    assert.equal(report.status, 200);
    assert.match(await report.text(), /\$42\.00/);
    assert.equal((await fetch(origin + '/report/bad')).status, 404);
    assert.equal((await fetch(origin + '/api/health')).status, 404);
  } finally {
    server.close(); await once(server, 'close'); await rm(directory, { recursive: true, force: true });
  }
});


const shell = '<html><head><title>Meterwise | LLM cost optimizer</title><meta name="description" content="Generic"><!-- REPORT_METADATA --></head><body><div id="root"></div></body></html>';
const context = () => ({ next: async () => new Response(shell, { headers: { 'content-type': 'text/html', 'content-length': '100', 'etag': 'static-etag' } }) });
const request = new Request('https://app.netlify.app/report/' + id);

test('Netlify report deep link injects public social preview using Render API', async () => {
  let fetchedUrl;
  const response = await renderReportPage(request, context(), 'https://api.onrender.com', async url => {
    fetchedUrl = url.href;
    return new Response(JSON.stringify({ report: { monthlySavings: 42 }, email: 'private@example.com' }));
  });
  assert.equal(config.path, '/report/*');
  assert.equal(fetchedUrl, `https://api.onrender.com/api/reports/${id}`);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('cache-control'), 'no-store');
  assert.equal(response.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(response.headers.get('referrer-policy'), 'no-referrer');
  assert.equal(response.headers.get('content-length'), null);
  assert.equal(response.headers.get('etag'), null);
  const html = await response.text();
  assert.ok(html.includes(`<meta property="og:url" content="https://app.netlify.app/report/${id}">`));
  assert.ok(html.includes(`https://api.onrender.com/api/reports/${id}/og`));
  assert.ok(html.includes('$42.00'));
  assert.ok(!html.includes('private@example.com'));
  assert.ok(!html.includes('content="Generic"'));
});

test('Netlify report handles missing, invalid, and temporarily unavailable reports without fake preview data', async () => {
  const missing = await renderReportPage(request, context(), 'https://api.onrender.com', async () => new Response(null, { status: 404 }));
  assert.equal(missing.status, 404);
  const html = await missing.text();
  assert.ok(html.includes('Report unavailable'));
  assert.ok(!html.includes('og:image'));
  const unavailable = await renderReportPage(request, context(), 'https://api.onrender.com', async () => { throw new Error('offline'); });
  assert.equal(unavailable.status, 503);
  let called = false;
  const invalid = await renderReportPage(new Request('https://app.netlify.app/report/invalid'), context(), 'https://api.onrender.com', async () => { called = true; });
  assert.equal(invalid.status, 404);
  assert.equal(called, false);
});

test('Netlify report HEAD returns correct status without serving HTML body', async () => {
  const head = await renderReportPage(new Request(request.url, { method: 'HEAD' }), context(), 'https://api.onrender.com', async () => new Response(JSON.stringify({ report: { monthlySavings: -1 } })));
  assert.equal(head.status, 200);
  assert.equal(await head.text(), '');
  assert.match(reportMetadata(id, -1, 'https://app.netlify.app', 'https://api.onrender.com'), /Estimated monthly cost increase: \$1\.00/);
});


test('homepage has one canonical URL and absolute social cards for the configured public origin', async () => {
  const html = await readFile(new URL('./index.html', import.meta.url), 'utf8');
  const home = injectHomeOrigin(html, 'https://meterwise.example');
  const repeat = injectHomeOrigin(home, 'https://new.example');
  assert.match(home, /rel="canonical" href="https:\/\/meterwise.example\/"/);
  assert.ok(home.includes('https://meterwise.example/social-card.png'));
  assert.equal((home.match(/https:\/\/meterwise.example\/social-card.png/g) || []).length, 2);
  assert.equal((repeat.match(/rel="canonical"/g) || []).length, 1);
  assert.equal((repeat.match(/property="og:url"/g) || []).length, 1);
  assert.ok(!repeat.includes('https://meterwise.example'));
  assert.equal(injectHomeOrigin(html, 'http://localhost:5173'), html);
  for (const invalid of ['https://localhost', 'https://example.com/path', 'https://user:pass@example.com', 'https://example.com/?q=1']) {
    assert.equal(publicSiteOrigin(invalid), null);
  }
});

test('real homepage icons survive report injection while all home-specific metadata is removed', async () => {
  const shell = injectHomeOrigin(await readFile(new URL('./index.html', import.meta.url), 'utf8'), 'https://app.example');
  const result = injectReportMetadata(shell, id, 42, 'https://app.example', 'https://api.example');
  assert.equal((result.match(/property="og:title"/g) || []).length, 1);
  assert.equal((result.match(/name="description"/g) || []).length, 1);
  assert.equal((result.match(/name="robots"/g) || []).length, 1);
  assert.ok(result.includes('noindex, nofollow'));
  assert.ok(result.includes('/brand.svg'));
  assert.ok(result.includes('/site.webmanifest'));
  assert.ok(result.includes('https://api.example/api/reports/' + id + '/og'));
  assert.ok(!result.includes('/social-card.png'));
  assert.ok(!result.includes('meterwise-home-schema'));
  assert.ok(!result.includes('rel="canonical"'));
  const missing = injectReportMetadata(shell, id, undefined, 'https://app.example', 'https://api.example');
  assert.ok(!missing.includes('og:image'));
  assert.ok(!missing.includes('/social-card.png'));
});
