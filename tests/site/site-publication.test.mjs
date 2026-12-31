import { checkReadingImageTag } from '../../scripts/lib/writing-lab/check-reading-images.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { publicationDocument } from './publication-helpers.mjs';
import { imageSize } from 'image-size';
import katex from 'katex';
import { visit } from 'unist-util-visit';
import { parseMarkdown, normalizeMathFences } from '../../scripts/lib/writing-lab/convert.mjs';
import { mathOptions } from '../../scripts/lib/writing-lab/math-options.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';

const root = new URL('../../', import.meta.url);
// Independent identity set: a missing member must not disappear with the feed.
const articles = [
  ['color-space-basics', 4, 6, '2016-12'], ['color-space-conversion', 12, 10, '2016-12'],
  ['spectral-rendering', 14, 2, '2016-12'], ['mie-rainbow', 8, 4, '2022-10'],
  ['white-balance', 5, 3, '2017-05'], ['camera-colour', 5, 6, '2021-10'],
  ['drawing-light', 4, 0, '2018-07', 'halo-origin'],
];
for (const [id, figures, displays, firstPublished, sourceId = id] of articles) test(`${id}: one complete, explicit site publication, local images and strict math`, async () => {
  const { data, content } = await publicationDocument(id);
  assert.equal(data.sourceId, sourceId);
  assert.equal(data.firstPublished, firstPublished);
  assert.match(data.revised, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(data.guideSourceId, sourceId);
  assert(data.title && data.revised);
  assert(!('draft' in data) && !('publish' in data) && !('migration_candidate' in data));
  assert(content.length > 2500, 'full argument must not collapse into a guide');
  assert(!/^# /m.test(content), 'template owns the title');
  assert((content.match(/^## /gm) ?? []).length >= 4);
  assert(!/zhihu\.com|知乎|未收录|缺图|导演剪辑|历史公开版|审核|待审|\/Users\//.test(content));
  assert(!/不是实拍照片|不是在宣称|不能当作|不代表某款|不能凭这一幅图就证明|不是这两个品牌的综合排名|不能抄进真实相机/.test(content), 'defensive stock disclaimers returned');
  assert(!/\/article-assets\/colour\/(?:airy-supernumerary|macadam|light-reflectance|temperature-tint|same-pixels)\.png/.test(content), 'retired image returned');
  assert.equal(normalizeMathFences(content), content, 'standalone math fences required');
  const formulas = [];
  visit(parseMarkdown(content), node => { if (['math', 'inlineMath'].includes(node.type)) formulas.push(node); });
  assert(formulas.filter(node => node.type === 'math').length >= displays, 'display formula lost');
  for (const node of formulas) assert.doesNotThrow(() => katex.renderToString(node.value, { ...mathOptions, displayMode: node.type === 'math', throwOnError: true }));
  const images = [...content.matchAll(/<img\b[^>]*>/g)];
  assert(images.length === figures, 'required figure missing');
  for (const [tag] of images) {
    const attr = name => tag.match(new RegExp(`\\b${name}="([^"]+)"`))?.[1];
    const src = attr('src');
    const resource = data.resources.find(resource => resource.display === src);
    assert(resource, `${id}: reading image must belong to its manuscript`);
    checkReadingImageTag(tag, resource, id);
    assert(src.startsWith('/writing-lab-assets/'), 'only selected public assets belong here');
    if (id === 'mie-rainbow') assert(resource.original.endsWith('.png'), 'use unwatermarked author plot originals, not platform JPEG snapshots');
    assert(attr('alt')?.trim());
    const info = imageSize(await readFile(new URL(`public${resource.original}`, root)));
    if (info.orientation >= 5) [info.width, info.height] = [info.height, info.width];
    const displayInfo = imageSize(await readFile(new URL(`public${src}`, root)));
    const displayed = resource.variants.find(variant => variant.url === src) ?? resource;
    assert.equal(displayInfo.width, displayed.width, `${id}: reading width differs from bytes`);
    assert.equal(displayInfo.height, displayed.height, `${id}: reading height differs from bytes`);
    assert.equal(Number(attr('width')), info.width, `${id}: image width differs from bytes`);
    assert.equal(Number(attr('height')), info.height, `${id}: image height differs from bytes`);
  }
});

test('revised colour content has no competing production manuscript feed', () => {
  assert(!manuscriptSources.some(source => ['colour-history', 'rainbow-history'].includes(source.id)));
  assert(manuscriptSources.some(source => source.id === 'ice-halos' && !source.localOnly && source.repository === 'https://github.com/LoveDaisy/ice_halo_notes'));
});

test('key continuations remain in prose, independent of related-work widgets', async () => {
  const text = async id => (await publicationDocument(id)).content;
  const spectral = await text('spectral-rendering');
  assert(spectral.includes('/projects/cerulea/#ladder-title'));
  assert(spectral.includes('/writing/articles/mie-rainbow/'));
  assert((await text('mie-rainbow')).includes('/writing/articles/spectral-rendering/#4-彩虹的颜色'));
  assert((await text('white-balance')).includes('/writing/articles/camera-colour/'));
  assert((await text('camera-colour')).includes('/writing/articles/white-balance/'));
  const drawing = await text('drawing-light');
  assert(drawing.includes('/projects/lumice/') && drawing.includes('/writing/articles/spectral-rendering/'));
});

test('selected third-party figures carry exact credit and usage links', async () => {
  const spectral = (await publicationDocument('spectral-rendering')).content;
  assert(spectral.includes('Johannes Bahrdt') && spectral.includes('File:Supernumerary-rainbows-jb.jpg'));
  assert(spectral.includes('https://creativecommons.org/licenses/by-sa/4.0/'));
  const white = (await publicationDocument('white-balance')).content;
  assert(white.includes('Akiyoshi Kitaoka') && white.includes('Red strawberry illusion'));
  assert(white.includes('colorconstancy6e.html') && white.includes('index-e.html#copyright'));
  assert(white.includes('PAR') && white.includes('File:PlanckianLocus.png'));
  const drawing = (await publicationDocument('drawing-light')).content;
  assert(drawing.includes('Henrik') && drawing.includes('File:Ray_trace_diagram.svg'));
  assert(drawing.includes('https://creativecommons.org/licenses/by-sa/4.0/'));
});

test('curated colour and halo reading entrances remain complete', async () => {
  const { home } = await import('../../src/data/home.ts');
  const { writingGroups } = await import('../../src/data/writing.ts');
  const { readingPaths, relations, topics } = await import('../../src/data/content-network.ts');
  assert(home.reading.includes('colour-space-spectral-rendering'));
  assert(writingGroups.find(group => group.title === '光怎样成为颜色').ids.includes('article:mie-rainbow'));
  for (const id of ['spectral-rendering', 'color-science']) assert(topics.find(topic => topic.id === id).workIds.includes('article:mie-rainbow'));
  assert(relations.some(edge => edge.from === 'article:spectral-rendering' && edge.to === 'article:mie-rainbow'));
  assert(readingPaths.find(path => path.id === 'spectrum-to-colour').steps.some(step => step.workId === 'article:mie-rainbow'));
  const standalone = (await publicationDocument('mie-rainbow')).content;
  assert(!standalone.includes('章佳杰：'));
});

test('production baseline and evolving halo/calendar identities have hosted pages', async () => {
  const { checkPublicationIdentities } = await import('../../scripts/lib/writing-lab/publication-identities.mjs');
  const manifest = JSON.parse(await readFile(new URL('src/generated/writing-lab/manifest.json', root), 'utf8'));
  await checkPublicationIdentities(manifest, root.pathname);
});
