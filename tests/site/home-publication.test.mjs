import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdtemp, cp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { verifyHomeMarkup, verifyHomeAssets, verifyHomeDestinations } from '../../scripts/lib/check-home.mjs';

const dist = new URL('../../dist/', import.meta.url).pathname;
const html = await readFile(join(dist, 'index.html'), 'utf8');
test('curated questions keep direct reading, experiments, old anchors and fallbacks', async () => {
  verifyHomeMarkup(html);
  await verifyHomeAssets(dist);
  await verifyHomeDestinations(dist);
});
for (const [name, pattern, replacement, error] of [
  ['missing sample', /data-fill-frame="50"/, 'data-fill-frame="75"', /sample states/],
  ['wrong sample', /src="\/home\/meili-50.webp"/, 'src="/home/meili-0.webp"', /sample identity/],
  ['speculative sample fetch', /<template\b/, '<div', /deferred sample identity/],
  ['hidden fallback', /<figure\b([^>]*data-fill-frame="50")/, '<figure hidden$1', /no-script frame hidden/],
  ['broken chapter anchor', /href="\/writing\/articles\/mountains-2\/#hidden-valley"/, 'href="/writing/articles/mountains-2/"', /Meili continuation/],
  ['mountain loop', /(data-home-trail="mountains"[\s\S]*?href=")[^"]+/, '$1#meili', /山川 needs one forward destination/],
  ['lost light continuation', /href="\/explore\/#trail-light"/, 'href="/writing/ice-halos/"', /光 needs one forward destination/],
  ['extra optical detail', /(data-home-trail="light"[\s\S]*?<\/a>)/, '$1<a href="/projects/cerulea/">天空实验</a>', /光 needs one forward destination/],
  ['lost parallel trail', /data-home-trail="time"/, 'data-home-trail="light"', /four parallel trails/],
  ['missing reset', /(<button\b[^>]*?)data-fill-reset(?=[\s>])/, '$1data-reset-removed', /reset\/status/],
  ['continuous-solver claim', /不作连续求解/, '连续实时计算', /sample conditions/],
  ['missing pause', /(<button\b[^>]*?)data-stitch-toggle(?=[\s>])/, '$1data-toggle-removed', /pausable/],
  ['lost former question anchor', /id="questions-title"/, 'id="questions-removed"', /legacy anchor/],
]) test(`home guard rejects ${name}`, () => {
  assert.match(html, pattern);
  assert.throws(() => verifyHomeMarkup(html.replace(pattern, replacement)), error);
});

const readPage = route => readFile(join(dist, route, 'index.html'), 'utf8');
for (const path of ['understand-halos', 'spectrum-to-colour']) {
  test(`home continuation rejects lost optical path ${path} on explore`, async () => {
    const explore = await readPage('/explore/');
    const href = `href="/explore/paths/${path}/"`;
    assert(explore.includes(href));
    await assert.rejects(verifyHomeDestinations(dist, route => route === '/explore/'
      ? explore.replaceAll(href, 'href="/writing/"') : readPage(route)), /optical continuation through explore/);
  });
}
for (const [route, pattern, error] of [
  ['/explore/', /id="trail-light"/, /destination anchor missing/],
  ['/writing/articles/mountains-2/', /id="hidden-valley"/, /destination anchor missing/],
  ['/writing/articles/spectral-rendering/', /[\s\S]+/, /preserved address unavailable/],
  ['/projects/cerulea/', /href="https:\/\/cerulea.wonderloom.space\/\?from=wonderloom"/g, /preserved sky experiment/],
]) test(`home continuation rejects missing legacy address or destination: ${route}`, async () => {
  const target = await readPage(route);
  assert.match(target, pattern);
  await assert.rejects(verifyHomeDestinations(dist, path => path === route
    ? target.replace(pattern, '') : readPage(path)), error);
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
