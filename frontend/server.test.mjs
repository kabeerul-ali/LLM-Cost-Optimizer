import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { makeServer, reportMetadata } from './server.mjs';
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
  const server = makeServer({ directory, frontend: 'https://app.example', backend: 'https://api.example', fetchReport: async () => ({ ok: true, json: async () => ({ report: { monthlySavings: 42 } }) }) });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  const origin = `http://127.0.0.1:${server.address().port}`;
  try {
    assert.match(await (await fetch(origin)).text(), /Meterwise/);
    assert.equal((await fetch(origin + '/assets/ui.js')).status, 200);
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
