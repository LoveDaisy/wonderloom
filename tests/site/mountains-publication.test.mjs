import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { imageSize } from 'image-size';
import { publicationDocument } from './publication-helpers.mjs';
import { mountainSections } from '../../src/data/mountain-experiments.ts';
import { contentSources } from '../../src/data/content-sources.ts';
import { sourceEvidence } from '../../src/data/source-evidence.ts';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { readingPaths, topics } from '../../src/data/content-network.ts';

const root = new URL('../../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const manifest = JSON.parse(await read('src/generated/writing-lab/manifest.json'));
const checkouts = JSON.parse(process.env.WRITING_LAB_CHECKOUTS ?? '{}');
const expectedAnchors = {
  'mountains-1': { 'relative-height': '2. 相对高差', 'viewshed-envelope': '3. 从山顶往下看', 'gongga-window': '4. 看得见多少' },
  'mountains-2': { 'angle-reduced-height': '1. 仰角修正高差', 'hidden-valley': '2. 澜沧江大峡谷', 'mountain-wall': '3. 山墙有多宽', 'viewpoint-parallax': '4. 在哪里看山' },
};

test('four exact identities preserve historical article one and keep new articles site-first', async () => {
  const first = contentSources.find(source => source.id === 'mountains-1');
  assert.equal(first.url, 'https://zhuanlan.zhihu.com/p/666675246');
  assert.deepEqual(sourceEvidence.find(source => source.sourceId === 'mountains-1').url, first.url);
  const config = manuscriptSources.find(source => source.id === 'writing-notes');
  assert.equal(config.pinnedSha, undefined);
  for (const [index, count] of [24, 10, 16, 17].entries()) {
    const id = `mountains-${index + 1}`, { data, content } = await publicationDocument(id);
    const article = manifest.articles.find(article => article.id === id);
    assert.equal(data.sourceId, id); assert.equal(data.seriesId, 'mountains'); assert.equal(data.chapter, String(index + 1));
    assert.equal(data.revised, '2026-12-31');
    assert.equal(data.firstPublished, index === 0 ? '2023-11' : undefined);
    assert.equal(data.guideSourceId, index === 0 ? id : undefined);
    assert.equal(data.historicalUrl, index === 0 ? first.url : undefined);
    assert.equal(config.standalone[data.sourcePath].routeId, id);
    assert(content.length > 5000, 'a guide cannot replace a full argument');
    assert.equal((content.match(/<img\b/g) ?? []).length, count);
    const html = await read(`dist/writing/articles/${id}/index.html`);
    assert(!html.includes('id="article-guide"'), 'first article stays an in-place full text without remake opening');
    assert(html.includes(`href="/writing/mountains/"`));
    assert(html.includes('id="article-full"') && !html.includes('katex-error'));
    if (index > 0) assert(html.includes(`href="/writing/articles/mountains-${index}/"`));
    if (index < 3) assert(html.includes(`href="/writing/articles/mountains-${index + 2}/"`));
    assert(article.sourceDigest && article.sourceSha === manifest.sources.find(source => source.id === 'writing-notes').sourceSha);
  }
});

test('67 image references use 65 originals with byte hashes and real dimensions', async () => {
  const articles = manifest.articles.filter(article => /^mountains-[1-4]$/.test(article.id));
  const resources = articles.flatMap(article => article.resources);
  assert.equal(resources.length, 67); assert.equal(new Set(resources.map(resource => resource.sha256)).size, 65);
  for (const article of articles) for (const resource of article.resources) {
    const body = await readFile(new URL(`dist${resource.original}`, root));
    assert.equal(digest(body), resource.sha256);
    assert.equal(body.length, resource.bytes);
    const info = imageSize(body);
    assert.deepEqual([info.width, info.height], [resource.width, resource.height]);
    assert(!body.subarray(0, 80).toString().includes('git-lfs.github.com/spec'));
    if (checkouts['writing-notes']?.directory) assert(body.equals(await readFile(join(checkouts['writing-notes'].directory, resource.sourcePath))), 'generated original must equal the author original, including large photographs');
  }
});

test('seven contract IDs address original H2s and both TOCs, with distinct experiment conditions', async () => {
  for (const [id, sections] of Object.entries(expectedAnchors)) {
    const html = await read(`dist/writing/articles/${id}/index.html`);
    assert.deepEqual(Object.fromEntries(mountainSections[id].map(section => [section.id, section.heading])), sections);
    for (const [anchor, title] of Object.entries(sections)) {
      assert(html.includes(`<h2 id="${anchor}">${title}</h2>`));
      assert.equal((html.match(new RegExp(`href="#${anchor}"`, 'g')) ?? []).length, 2, 'desktop and mobile TOC both target stable section');
      for (const link of mountainSections[id].find(section => section.id === anchor).links) assert(html.includes(`href="${link.url.replaceAll('&', '&amp;')}"`));
    }
    assert(html.includes('aria-label="交互实验"'));
    assert(html.includes('DSM') || html.includes('25 米'));
  }
});

test('guide reuses full Darjeeling photo and exact fourth question without revealing its ending', async () => {
  const guide = await read('dist/writing/mountains/index.html');
  const first = manifest.articles.find(article => article.id === 'mountains-1');
  const photo = first.resources.find(resource => resource.sourcePath.endsWith('/darjeeling-hills.jpg'));
  assert(guide.includes(`src="${photo.original}"`));
  assert(guide.includes('Chenu2607') && guide.includes('creativecommons.org/licenses/by-sa/4.0'));
  assert(guide.includes('拍雪山的时候，为什么我越来越舍不得把山脚下的房子裁掉了？'));
  assert(!guide.includes('窗框') && !guide.includes('第零篇') && !guide.includes('重制'));
  assert(guide.indexOf('666675246') > guide.indexOf('id="chapters"'), 'legacy reader link stays at the end of the guide');
  assert.equal((guide.match(/class="loom-thread-title"/g) ?? []).length, 4);
  assert(!topics.find(topic => topic.id === 'spectral-rendering').workIds.some(id => id.includes('mountains') || id.includes('altiora')));
  assert.deepEqual(readingPaths.map(path => path.id), ['understand-halos', 'spectrum-to-colour']);
  const explore = await read('dist/explore/index.html');
  assert(explore.includes('href="/projects/altiora/"') && explore.includes('href="/writing/mountains/"'));
  const home = await read('dist/index.html');
  assert(home.includes('山川') && home.includes('/writing/mountains/'));
});

test('last section emphasis, cross-article reuses, credit links and closing whitespace remain in place', async () => {
  const { content } = await publicationDocument('mountains-4');
  assert(content.includes('**谁站在那里看呢？**'));
  const fourth = manifest.articles.find(article => article.id === 'mountains-4');
  assert.deepEqual(fourth.resources.slice(-3).map(resource => resource.sourcePath.split('/').at(-1)), ['photo_taian_1929.jpg', 'photo_aksu_tianshan.jpg', 'darjeeling-hills.jpg']);
  const first = manifest.articles.find(article => article.id === 'mountains-1');
  assert.equal(fourth.resources.at(-1).original, first.resources.find(resource => resource.sourcePath.endsWith('/darjeeling-hills.jpg')).original);
  assert.match(content, /窗框也拍进去吧。\n{3,}## 参考资料与图像署名/);
  const html = await read('dist/writing/articles/mountains-4/index.html');
  assert(html.includes('<strong>谁站在那里看呢？</strong>'));
  assert(html.includes('400 毫米') && html.includes('95 毫米') && html.includes('article-comparison-image'));
  assert(html.includes('David Brossard') && html.includes('File:Petersburg_Harbor_-_53248908036.jpg'));
  const third = manifest.articles.find(article => article.id === 'mountains-3');
  const lamps = third.resources.find(resource => resource.sourcePath.endsWith('/photo_pre_saint_didier.jpg'));
  assert(lamps);
  assert.equal(fourth.resources.find(resource => resource.sourcePath.endsWith('/photo_pre_saint_didier.jpg')).original, lamps.original);
});
