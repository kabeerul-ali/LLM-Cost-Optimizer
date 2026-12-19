import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, mkdir, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { once } from 'node:events';
import { makeServer, reportMetadata } from './server.mjs';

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
