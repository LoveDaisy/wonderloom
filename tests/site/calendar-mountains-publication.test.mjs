import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { extname } from 'node:path';
import { publicationDocument, publicationAsset } from './publication-helpers.mjs';
import { assertPublishedCalendarNavigation } from './calendar-navigation.mjs';
import { imageSize } from 'image-size';
import katex from 'katex';
import { visit } from 'unist-util-visit';
import { parseMarkdown, normalizeMathFences } from '../../scripts/lib/writing-lab/convert.mjs';
import { mathOptions } from '../../scripts/lib/writing-lab/math-options.mjs';
import { contentSources } from '../../src/data/content-sources.ts';
import { sourceEvidence } from '../../src/data/source-evidence.ts';
import { writingGroups } from '../../src/data/writing.ts';
import { readingPaths, relations } from '../../src/data/content-network.ts';

const root = new URL('../../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const identities = [
  ['calendar-1', '2025-01', 'calendar', 6],
  ['calendar-2', '2025-01', 'calendar', 8],
  ['calendar-3', '2025-01', 'calendar', 3],
  ['calendar-4', '2025-02', 'calendar', 5],
  ['calendar-5', '2025-02', 'calendar', 5],
  ['mountains-1', '2023-11', 'mountains', 13],
  ['measure-latitude', '2017-07', undefined, 14],
];
for (const [id, first, series, figures] of identities) test(`${id}: complete local publication with byte-correct images and math`, async () => {
  const { data, content } = await publicationDocument(id);
  assert.equal(data.guideSourceId, id);
  assert.equal(data.sourceId, id);
  assert.equal(data.seriesId, series);
  assert.equal(data.firstPublished, first);
  assert.equal(data.revised, '2026-12-17');
  assert(content.length > 3000, 'do not replace the argument with a guide');
  assert(!/^# /m.test(content), 'the template owns the title');
  assert(!/link\.zhihu\.com|知乎专栏\]\(|关注|三连|find_peak|\/Users\/|!\[\[|Reinvent%20Nongli/.test(content));
  assert(!/模拟图不是实景照片|不能当作|不代表本次|待补图|缺图/.test(content));
  assert.equal(normalizeMathFences(content), content);
  const formulas = [];
  visit(parseMarkdown(content), node => { if (['math', 'inlineMath'].includes(node.type)) formulas.push(node); });
  if (id === 'calendar-5') assert(formulas.filter(node => node.type === 'math').length === 3);
  if (id === 'measure-latitude') assert(formulas.filter(node => node.type === 'math').length === 3);
  for (const node of formulas) assert.doesNotThrow(() => katex.renderToString(node.value, { ...mathOptions, displayMode: node.type === 'math', throwOnError: true }));
  const images = [...content.matchAll(/<img\b[^>]*>/g)];
  assert.equal(images.length, figures, 'selected publication figures lost');
  for (const [tag] of images) {
    const attr = name => tag.match(new RegExp(`\\b${name}="([^"]+)"`))?.[1];
    const src = attr('src');
    assert(src.startsWith('/writing-lab-assets/'));
    assert(attr('alt')?.trim());
    const bytes = await readFile(new URL(`public${src}`, root));
    const info = imageSize(bytes);
    assert.equal(extname(src), info.type === 'jpg' ? '.jpg' : `.${info.type}`, `${src}: suffix differs from bytes`);
    assert.equal(Number(attr('width')), info.width, `${src}: wrong width`);
    assert.equal(Number(attr('height')), info.height, `${src}: wrong height`);
    if ((await publicationDocument(id)).data.resources.find(resource => resource.original === src)?.sourcePath.endsWith('/world-prominence.svg')) {
      const svg = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
      assert.match(svg, /encoding="UTF-8"/);
      assert.match(svg, /viewBox="-950 -12430 21000 18000"/);
    }
  }
});

test('latitude provenance and actual navigation remain explicit', async () => {
  const source = contentSources.find(source => source.id === 'measure-latitude');
  assert.deepEqual(source, { id: 'measure-latitude', title: '我用一张纸一支笔，测量了当地纬度', url: 'https://zhuanlan.zhihu.com/p/27776139' });
  const evidence = sourceEvidence.find(item => item.sourceId === source.id);
  assert.equal(evidence.snapshot, 'Writing/articles/我用一张纸一支笔，测量了当地纬度.md');
  assert.equal(evidence.sha256, '1a81f4a2e700ebab8490892910417f85d4df7f17c42c4b469971e9ec77c61e97');
  assert(writingGroups.some(group => group.ids.includes('article:measure-latitude')));
  assert(relations.some(edge => edge.from === 'series:calendar' && edge.to === 'article:measure-latitude' && edge.explanation.includes('天球')));
  assert.deepEqual(readingPaths.map(path => path.id), ['understand-halos', 'spectrum-to-colour']);
  const latitude = (await publicationDocument('measure-latitude')).content;
  assert(latitude.includes('https://zhuanlan.zhihu.com/p/25311770'));
  assert(latitude.includes('https://zhuanlan.zhihu.com/p/26635624'));
  const manifest = JSON.parse(await read('src/generated/writing-lab/manifest.json'));
  const documents = await Promise.all(manifest.articles.filter(article => article.manuscriptSourceId === 'calendar').map(async ({ id }) => ({ id, content: (await publicationDocument(id)).content })));
  assertPublishedCalendarNavigation(manifest, documents);
});

test('third-party mountain images carry authors, original file pages and licenses', async () => {
  const text = (await publicationDocument('mountains-1')).content;
  for (const author of ['Perey', 'SGBailey', 'Cmglee', 'Daniel Peppes Gauer', 'Ggia', 'Wasif Mehmood Arain', 'Cherry933', 'Hafiz Muhammad Umar', 'Chenu2607', 'Judith']) assert(text.includes(author));
  for (const figure of text.match(/<figure>[\s\S]*?<\/figure>/g)) {
    if (figure.includes('作者计算／绘制')) continue;
    assert(figure.includes('commons.wikimedia.org/wiki/File:'));
    assert(figure.includes('creativecommons.org/'));
  }
});

test('large mountain photographs retain complete framing within the delivery budget', async () => {
  for (const [name, height] of [['aconcagua.jpg', 1200], ['rakaposhi-hunza.jpg', 1068], ['namcha-barwa.jpg', 1066], ['everest-base-camp.jpg', 548]]) {
    const bytes = await publicationAsset('mountains-1', name);
    const info = imageSize(bytes);
    assert.equal(info.width, 1600);
    assert.equal(info.height, height);
    assert(bytes.length < 1024 * 1024, `${name}: unbounded original photo returned`);
  }
});

test('legacy PNG assets and embedded raster declare their actual encoding', async () => {
  for (const rel of ['color-space-conversion/macadam-ellipses', 'white-balance/light-reflectance', 'white-balance/planck-locus']) {
    assert.equal(imageSize(await publicationAsset(rel.split('/')[0], rel.split('/')[1] + '.png')).type, 'png');
    await assert.rejects(publicationAsset(rel.split('/')[0], rel.split('/')[1] + '.jpg'));
  }
  const svg = (await publicationAsset('white-balance', 'temperature-tint.svg')).toString();
  const embedded = svg.match(/href="data:image\/([^;]+);base64,([^"]+)"/);
  assert.equal(embedded?.[1], 'png');
  assert.equal(imageSize(Buffer.from(embedded[2], 'base64')).type, 'png');
  const home = await read('src/components/cyanotype/CyanHome.astro');
  assert(home.includes('seriesIsHosted(entry, catalogue)'));
  assert((await read('src/data/media.ts')).includes('../assets/ice-crystal-ray-path.png'));
});

test('latitude conic equation agrees with independent 3-D ray-plane intersections', async () => {
  const text = (await publicationDocument('measure-latitude')).content;
  assert(text.includes(String.raw`+h^2(\cos 2\phi_0 - \cos 2\theta) = 0`));
  for (const latitude of [20, 40, 55]) for (const declination of [-20, 10, 23]) {
    const phi = latitude * Math.PI / 180, theta = declination * Math.PI / 180, h = 17.3;
    for (let hour = -2.8; hour < 2.9; hour += 0.3) {
      const sx = Math.cos(theta) * Math.cos(hour);
      const sy = Math.sin(theta) * Math.cos(phi) + Math.cos(theta) * Math.sin(hour) * Math.sin(phi);
      const sz = Math.sin(theta) * Math.sin(phi) - Math.cos(theta) * Math.sin(hour) * Math.cos(phi);
      if (sz < 0.1) continue;
      const x = -h * sx / sz, y = -h * sy / sz;
      const residual = (1 - Math.cos(2 * theta)) * x * x - (Math.cos(2 * phi) + Math.cos(2 * theta)) * y * y + 2 * h * Math.sin(2 * phi) * y + h * h * (Math.cos(2 * phi) - Math.cos(2 * theta));
      assert(Math.abs(residual) < 1e-8);
    }
  }
});

test('calendar mean-period table uses the stated epoch and one synodic month', async () => {
  const text = (await publicationDocument('calendar-4')).content;
  const predicted = Date.parse('2019-12-26T14:08:15Z') + 29.530589 * 86400000;
  const rounded = new Date(Math.round(predicted / 1000) * 1000).toISOString();
  assert.equal(rounded, '2020-01-25T02:52:18.000Z');
  const errorSeconds = Math.round((Date.parse('2020-01-25T03:25:34Z') - predicted) / 1000);
  assert.equal(errorSeconds, 33 * 60 + 16);
  assert.match(text, /2020-01-25\s*\|\s*03:25:34\.0\s*\|\s*02:52:18\s*\|\s*00:33:16/);
});

test('nineteen-year arithmetic uses the stated natural periods', async () => {
  const text = (await publicationDocument('calendar-3')).content;
  assert(text.includes('6939.601610'));
  assert(text.includes('6939.688415'));
  assert(Math.abs(365.242190 * 19 - 6939.601610) < 1e-8);
  assert(Math.abs(29.530589 * 235 - 6939.688415) < 1e-8);
  assert(Math.abs(29.530589 * 235 - 365.242190 * 19 - 0.087) < 0.0005);
});
