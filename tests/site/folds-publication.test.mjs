import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { visit } from 'unist-util-visit';
import katex from 'katex';
import { publicationDocument } from './publication-helpers.mjs';
import { parseMarkdown } from '../../scripts/lib/writing-lab/convert.mjs';
import { mathOptions } from '../../scripts/lib/writing-lab/math-options.mjs';
import { readingPaths, topics, relations } from '../../src/data/content-network.ts';

const root = new URL('../../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const manifest = JSON.parse(await read('src/generated/writing-lab/manifest.json'));
const baseline = 'af1df3f458757e587bd4b060c3ffe0cb605a4c90';
const titles = ['把核桃壳剥早一点', '谁在选尺度？', '长到撞上自己', '把生长写成一把非欧尺子'];
const source = manifest.sources.find(source => source.id === 'folds');

test('folds has its own public source and four first-publication chapters with 33 selected originals', async () => {
  assert.equal(source.sourceRepository, 'https://github.com/LoveDaisy/folds-notes');
  assert.equal(source.seriesId, 'folds');
  const chapters = manifest.articles.filter(article => article.manuscriptSourceId === 'folds');
  for (const n of [1, 2, 3, 4]) assert(chapters.some(article => article.id === `folds-${n}` && article.chapter === String(n)));
  if (source.sourceSha === baseline) {
    assert.equal(chapters.length, 4);
    assert.equal(new Set(chapters.flatMap(article => article.resources.map(resource => resource.sha256))).size, 33);
  }
  const series = await read('dist/writing/folds/index.html');
  for (const n of [1, 2, 3, 4]) assert(series.includes(`href="/writing/articles/folds-${n}/"`));
  const provenance = JSON.parse(await read('dist/writing-lab/source.json'));
  assert.equal(provenance.sources.find(source => source.id === 'folds').sourceSha, source.sourceSha);
});

for (const n of [1, 2, 3, 4]) test(`folds-${n}: full argument, rich captions, strict math and ordered pagination`, async () => {
  const { data, content } = await publicationDocument(`folds-${n}`);
  assert(data.title.includes(titles[n - 1]));
  assert.equal(data.seriesId, 'folds');
  assert.equal(data.manuscriptSourceId, 'folds');
  assert.equal(data.sourceSha, source.sourceSha);
  assert(data.sourceUrl.startsWith(`https://github.com/LoveDaisy/folds-notes/blob/${source.sourceSha}/`));
  assert(!data.historicalUrl && !data.firstPublished && !data.guideSourceId);
  assert(content.length > 4500);
  assert(!/\.\.\/0[1-4]-|\[\[|\/Users\//.test(content));
  const html = await read(`dist/writing/articles/folds-${n}/index.html`);
  assert(html.includes('id="article-full"') && html.includes('href="/writing/folds/"'));
  assert(!html.includes('katex-error'));
  const formulas = [];
  visit(parseMarkdown(content), node => { if (['math', 'inlineMath'].includes(node.type)) formulas.push(node); });
  assert(formulas.length > 0);
  for (const node of formulas) assert.doesNotThrow(() => katex.renderToString(node.value, { ...mathOptions, displayMode: node.type === 'math', throwOnError: true }));
  if (source.sourceSha === baseline) assert.equal((content.match(/<img\b/g) ?? []).length, [12, 10, 11, 9][n - 1]);
  for (const resource of data.resources) assert(html.includes(resource.original));
  const pagination = html.match(/<nav[^>]*class="article-pagination"[\s\S]*?<\/nav>/)?.[0];
  assert(pagination, 'chapter pagination required');
  if (n > 1) assert(pagination.includes(`/writing/articles/folds-${n - 1}/`));
  if (n < 4) assert(pagination.includes(`/writing/articles/folds-${n + 1}/`));
  if (n === 1) {
    assert(content.includes('Dominicus Johannes Bergsma') && content.includes('Achim Lammerts'));
    assert(content.includes('https://creativecommons.org/licenses/by-sa/4.0'));
    assert(/<figcaption>[\s\S]*?<a href="https:\/\/lovedaisy.github.io\/folds\/web\/story\/\?from=wonderloom#top"/.test(content));
  }
});

test('article continuations preserve chapter, experiment and video destinations', async () => {
  const text = async n => (await publicationDocument(`folds-${n}`)).content;
  assert((await text(2)).includes('/writing/articles/folds-1/'));
  assert((await text(3)).includes('/writing/articles/folds-2/'));
  assert((await text(3)).includes('/writing/articles/folds-4/'));
  assert((await text(4)).includes('/writing/articles/folds-3/'));
  assert((await text(2)).includes('https://lovedaisy.github.io/folds/web/toys/cortex.html?from=wonderloom#canvas'));
  assert((await text(3)).includes('https://lovedaisy.github.io/folds/web/toys/growth.html?from=wonderloom#canvas'));
  for (const file of ['stage1/wood-ear-growth.mp4', 'stage1/sparassis-growth.mp4', 'stage2/walnut-growth.mp4', 'stage3/brain-growth.mp4']) assert((await text(1)).includes(`https://lovedaisy.github.io/folds/web/story/media/${file}`));
});

test('home comparison, project and topic provide distinct entrances without a redundant path', async () => {
  assert.deepEqual(readingPaths.map(path => path.id), ['understand-halos', 'spectrum-to-colour']);
  const topic = topics.find(topic => topic.id === 'morphogenesis');
  assert.deepEqual(topic.workIds, ['series:folds', 'project:folds']);
  assert(relations.some(edge => edge.from === 'series:folds' && edge.to === 'project:folds'));
  const html = await read('dist/index.html');
  const feature = html.match(/<section class="cy-folds[^>]*>[\s\S]*?<\/section>/)?.[0] ?? '';
  assert(feature.includes('核桃仁为什么长得那么像大脑？'));
  for (const href of ['/writing/folds/', '/projects/folds/', 'https://lovedaisy.github.io/folds/web/story/?from=wonderloom']) assert(feature.includes(`href="${href}"`));
  assert.equal((feature.match(/<img\b/g) ?? []).length, 2);
  assert(feature.includes('生长模拟') && feature.includes('比例经过调整'));
  const first = manifest.articles.find(article => article.id === 'folds-1');
  for (const name of ['walnut-top.webp', 'brain-top.webp']) {
    const resource = first.resources.find(resource => resource.sourcePath.endsWith(`/${name}`));
    const bytes = await readFile(new URL(`src/assets/folds-${name}`, root));
    assert.equal(createHash('sha256').update(bytes).digest('hex'), resource.sha256, 'curated comparison must reuse the author original');
  }
  assert((await read('dist/writing/index.html')).includes('href="/writing/folds/"'));
  assert((await read('dist/projects/index.html')).includes('href="/projects/folds/"'));
  const project = await read('dist/projects/folds/index.html');
  for (const target of ['https://github.com/LoveDaisy/folds', '/writing/folds/', 'https://lovedaisy.github.io/folds/web/story/?from=wonderloom', 'https://lovedaisy.github.io/folds/web/toys/growth.html?from=wonderloom#canvas', 'https://lovedaisy.github.io/folds/web/toys/cortex.html?from=wonderloom#canvas']) assert(project.includes(`href="${target}"`));
  const topicPage = await read('dist/explore/topics/morphogenesis/index.html');
  assert(!topicPage.includes('id="topic-paths"'));
  const explore = await read('dist/explore/index.html');
  assert(explore.includes('href="/explore/topics/morphogenesis/"'));
  assert(!explore.includes('data-topic="morphogenesis"'));
});
