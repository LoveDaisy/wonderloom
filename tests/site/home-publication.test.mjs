import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, cp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyHomeMarkup, verifyHomeAssets } from '../../scripts/lib/check-home.mjs';

const dist = new URL('../../dist/', import.meta.url).pathname;
const html = await readFile(join(dist, 'index.html'), 'utf8');
test('curated questions keep direct reading, experiments, old anchors and fallbacks', async () => {
  verifyHomeMarkup(html);
  await verifyHomeAssets(dist);
});
for (const [name, pattern, replacement, error] of [
  ['missing sample', /data-fill-frame="50"/, 'data-fill-frame="75"', /sample states/],
  ['wrong sample', /src="\/home\/meili-50.webp"/, 'src="/home/meili-0.webp"', /sample identity/],
  ['speculative sample fetch', /<template\b/, '<div', /deferred sample identity/],
  ['hidden fallback', /<figure\b([^>]*data-fill-frame="50")/, '<figure hidden$1', /no-script frame hidden/],
  ['broken chapter anchor', /href="\/writing\/articles\/mountains-2\/#hidden-valley"/, 'href="/writing/articles/mountains-2/"', /Meili continuation/],
  ['lost optical path', /href="\/explore\/paths\/spectrum-to-colour\/"/, 'href="/explore/"', /preserved doorway/],
  ['missing reset', /(<button\b[^>]*?)data-fill-reset(?=[\s>])/, '$1data-reset-removed', /reset\/status/],
  ['continuous-solver claim', /不作连续求解/, '连续实时计算', /sample conditions/],
  ['missing pause', /(<button\b[^>]*?)data-stitch-toggle(?=[\s>])/, '$1data-toggle-removed', /pausable/],
  ['lost former question anchor', /id="questions-title"/, 'id="questions-removed"', /legacy anchor/],
]) test(`home guard rejects ${name}`, () => {
  assert.match(html, pattern);
  assert.throws(() => verifyHomeMarkup(html.replace(pattern, replacement)), error);
});
test('sample identity check rejects swapped bytes even when manifest is rewritten', async () => {
  const fixture = await mkdtemp(join(tmpdir(), 'wonderloom-home-'));
  try {
    await cp(join(dist, 'home'), join(fixture, 'home'), { recursive: true });
    const manifest = JSON.parse(await readFile(join(fixture, 'home/meili-source.json')));
    await cp(join(fixture, 'home/meili-0.webp'), join(fixture, 'home/meili-50.webp'));
    manifest.frames[1].sha256 = manifest.frames[0].sha256;
    await writeFile(join(fixture, 'home/meili-source.json'), JSON.stringify(manifest));
    await assert.rejects(verifyHomeAssets(fixture), /fixed capture/);
  } finally { await rm(fixture, { recursive: true, force: true }); }
});
