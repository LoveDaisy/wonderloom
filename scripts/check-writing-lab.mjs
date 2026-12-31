import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import matter from 'gray-matter';
import katex from 'katex';
import { mathOptions } from './lib/writing-lab/math-options.mjs';
import { normalizeMathFences, parseMarkdown, stripPublicationScaffolding } from './lib/writing-lab/convert.mjs';
import { manuscriptSources } from '../src/data/manuscript-sources.ts';
import { checkReadingResource, checkReadingImageTag } from './lib/writing-lab/check-reading-images.mjs';
import { visit } from 'unist-util-visit';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const manifest = JSON.parse(await readFile(join(root, 'src/generated/writing-lab/manifest.json'), 'utf8'));
const provenance = JSON.parse(await readFile(join(root, 'dist/writing-lab/source.json'), 'utf8'));
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const checkouts = JSON.parse(process.env.WRITING_LAB_CHECKOUTS ?? '{}');
if (process.env.WRITING_LAB_SOURCE_DIR || process.env.WRITING_LAB_SOURCE_SHA) checkouts['ice-halos'] = { directory: process.env.WRITING_LAB_SOURCE_DIR, sha: process.env.WRITING_LAB_SOURCE_SHA };
assert.equal(manifest.sources.length, manuscriptSources.length, 'trusted source coverage differs');
assert.equal(new Set(manifest.sources.map(source => source.id)).size, manifest.sources.length, 'duplicate manifest sources');
assert.deepEqual(provenance.sources.map(({ articleCount, resourceCount, ...source }) => source), manifest.sources, 'published sources differ from generated manifest');
for (const config of manuscriptSources) {
  const source = manifest.sources.find(source => source.id === config.id);
  assert(source, `missing trusted source ${config.id}`);
  assert.equal(source.sourceRepository, config.repository);
  assert.equal(source.seriesId, config.seriesId);
  assert.match(source.sourceSha, /^[0-9a-f]{40}$/);
  if (config.pinnedSha !== undefined) {
    assert.match(config.pinnedSha, /^[0-9a-f]{40}$/, 'invalid publication pin');
    assert.equal(source.sourceSha, config.pinnedSha, `pinned provenance differs: ${config.id}`);
  }
  if (checkouts[config.id]?.sha) assert.equal(source.sourceSha, checkouts[config.id].sha);
  const articles = manifest.articles.filter(article => article.manuscriptSourceId === config.id);
  assert(articles.length > 0, `empty author corpus: ${config.id}`);
  const published = provenance.sources.find(source => source.id === config.id);
  assert.equal(published.articleCount, articles.length);
  assert.equal(published.resourceCount, new Set(articles.flatMap(article => article.resources.map(resource => resource.sha256))).size);
}
const primary = manifest.sources.find(source => source.id === 'ice-halos');
assert(primary, 'missing primary manuscript source: ice-halos');
for (const key of ['sourceSha', 'sourceRepository']) {
  assert.equal(manifest[key], primary[key]);
  assert.equal(provenance[key], primary[key], 'halo freshness protocol mismatch');
}
assert.equal(new Set(manifest.articles.map(article => article.id)).size, manifest.articles.length, 'duplicate generated routes');
const math = text => { const values = []; visit(parseMarkdown(text), node => { if (node.type === 'math' || node.type === 'inlineMath') values.push([node.type, node.value]); }); return values; };
const checkedReading = new Map();
for (const article of manifest.articles) {
  const source = manifest.sources.find(source => source.id === article.manuscriptSourceId);
  assert(source, `${article.id}: unknown source`);
  assert.equal(article.sourceSha, source.sourceSha);
  assert.equal(article.seriesId, source.seriesId ?? manuscriptSources.find(config => config.id === source.id)?.standalone?.[article.sourcePath]?.seriesId);
  assert.equal(article.publicationKind, manuscriptSources.find(config => config.id === source.id)?.publicationKind, `${article.id}: publication version mismatch`);
  if (source.localOnly) {
    assert.equal(article.localOnly, true);
    assert.match(article.sourceUrl, /^\/writing-lab\/preview-sources\/[a-z0-9-]+\/[a-f0-9]{64}\.txt$/);
    const original = await readFile(join(root, 'dist', article.sourceUrl));
    assert.equal(digest(original), article.sourceDigest, `${article.id}: local source trace mismatch`);
  } else assert.equal(article.sourceUrl, `${source.sourceRepository}/blob/${source.sourceSha}/${article.sourcePath.split('/').map(encodeURIComponent).join('/')}`);
  const parsed = matter(await readFile(join(root, 'src/generated/writing-lab/articles', `${article.id}.md`), 'utf8'));
  for (const [key, value] of Object.entries(article)) assert.deepEqual(parsed.data[key], value, `${article.id}: metadata differs: ${key}`);
  const html = await readFile(join(root, 'dist/writing/articles', article.id, 'index.html'), 'utf8');
  assert.equal(normalizeMathFences(parsed.content), parsed.content, `${article.id}: generated math fences are not normalized`);
  assert(!html.includes('katex-error'), `${article.id}: math render error`);
  // rehype-katex catches errors and may emit red unknown-command spans WITHOUT
  // katex-error. Exercise the strict renderer too, never accept that fallback.
  for (const [type, value] of math(parsed.content)) {
    assert.doesNotThrow(() => katex.renderToString(value, { ...mathOptions, displayMode: type === 'math', throwOnError: true }), `${article.id}: unsupported TeX`);
  }
  // Provenance stays in the generated manifest/source.json; templates have no version portals.
  assert(!html.includes('知乎发表版本') && !html.includes('查看作者源稿') && !html.includes('查看历史公开版输入'), `${article.id}: version portal leaked`);
  const directory = checkouts[source.id]?.directory;
  if (directory) {
    const original = await readFile(join(directory, article.sourcePath));
    assert.equal(digest(original), article.sourceDigest, `${article.id}: source digest mismatch`);
    if (article.publicationKind) {
      const data = matter(original.toString()).data;
      assert.equal(data.type, 'historical-publication');
      assert.equal(article.historicalSnapshotDigest, data.snapshotDigest, 'frozen snapshot digest differs');
      assert.equal(article.historicalUpdated, data.historicalUpdated, 'historical version date differs');
    }
    assert.deepEqual(math(parsed.content), math(stripPublicationScaffolding(normalizeMathFences(matter(original.toString()).content))), `${article.id}: math changed`);
  }
  const prose = html.match(/<article class="article-prose">([\s\S]*?)<\/article>/)?.[1] ?? '';
  const images = [...prose.matchAll(/<img\b(?:[^"'>]|"[^"]*"|'[^']*')*>/g)].map(match => match[0]);
  assert.equal(images.length, article.resources.length, `${article.id}: reading image count differs`);
  for (const [index, resource] of article.resources.entries()) {
    const namespace = source.id === 'ice-halos' ? '' : `${source.id}/`;
    await checkReadingResource(resource, { root: join(root, 'dist'), namespace, sourceDirectory: directory, cacheRoot: join(root, '.astro/reading-images'), checked: checkedReading });
    checkReadingImageTag(images[index], resource, article.id);
  }
}
assert.equal(provenance.articleCount, manifest.articles.length);
assert.equal(provenance.resourceCount, new Set(manifest.articles.flatMap(article => article.resources.map(resource => resource.sha256))).size);
console.log(`Writing-Lab verified: ${provenance.articleCount} articles, ${provenance.resourceCount} assets, ${manifest.sources.length} sources`);
