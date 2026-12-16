import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import matter from 'gray-matter';
import { imageSize } from 'image-size';
import katex from 'katex';
import { visit } from 'unist-util-visit';
import { parseMarkdown, normalizeMathFences } from '../../scripts/lib/writing-lab/convert.mjs';
import { mathOptions } from '../../scripts/lib/writing-lab/math-options.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';

const root = new URL('../../', import.meta.url);
// Independent identity set: a missing member must not disappear with the feed.
const articles = [
  ['color-space-basics', 4, 6], ['color-space-conversion', 12, 10],
  ['spectral-rendering', 14, 2], ['mie-rainbow', 8, 4],
  ['white-balance', 4, 3], ['camera-colour', 5, 6],
];
for (const [id, figures, displays] of articles) test(`${id}: one complete, explicit site publication, local images and strict math`, async () => {
  const { data, content } = matter(await readFile(new URL(`src/content/articles/${id}.md`, root), 'utf8'));
  assert.equal(data.sourceId, id);
  assert.equal(data.fullText, true);
  assert(data.title && data.revised);
  assert(!('draft' in data) && !('publish' in data) && !('migration_candidate' in data));
  assert(content.length > 2500, 'full argument must not collapse into a guide');
  assert(!/^# /m.test(content), 'template owns the title');
  assert((content.match(/^## /gm) ?? []).length >= 4);
  assert(!/zhihu\.com|知乎|未收录|缺图|导演剪辑|历史公开版|审核|待审|\/Users\//.test(content));
  assert.equal(normalizeMathFences(content), content, 'standalone math fences required');
  const formulas = [];
  visit(parseMarkdown(content), node => { if (['math', 'inlineMath'].includes(node.type)) formulas.push(node); });
  assert(formulas.filter(node => node.type === 'math').length >= displays, 'display formula lost');
  for (const node of formulas) assert.doesNotThrow(() => katex.renderToString(node.value, { ...mathOptions, displayMode: node.type === 'math', throwOnError: true }));
  const images = [...content.matchAll(/<img\b[^>]*>/g)];
  assert(images.length >= figures, 'required figure missing');
  for (const [tag] of images) {
    const attr = name => tag.match(new RegExp(`\\b${name}="([^"]+)"`))?.[1];
    const src = attr('src');
    assert(src.startsWith('/article-assets/'), 'only selected public assets belong here');
    if (id === 'mie-rainbow') assert(src.endsWith('.png'), 'use unwatermarked author plot originals, not platform JPEG snapshots');
    assert(attr('alt')?.trim());
    const info = imageSize(await readFile(new URL(`public${src}`, root)));
    assert.equal(Number(attr('width')), info.width, `${id}: image width differs from bytes`);
    assert.equal(Number(attr('height')), info.height, `${id}: image height differs from bytes`);
  }
});

test('revised colour content has no competing production manuscript feed', () => {
  assert(!manuscriptSources.some(source => ['colour-history', 'rainbow-history'].includes(source.id)));
  assert(manuscriptSources.some(source => source.id === 'ice-halos' && !source.localOnly && source.repository === 'https://github.com/LoveDaisy/ice_halo_notes'));
});

test('key continuations remain in prose, independent of related-work widgets', async () => {
  const text = async id => (await readFile(new URL(`src/content/articles/${id}.md`, root), 'utf8'));
  const spectral = await text('spectral-rendering');
  assert(spectral.includes('/projects/cerulea/#ladder-title'));
  assert(spectral.includes('/writing/articles/mie-rainbow/'));
  assert((await text('mie-rainbow')).includes('/writing/articles/spectral-rendering/#4-彩虹的颜色'));
  assert((await text('white-balance')).includes('/writing/articles/camera-colour/'));
  assert((await text('camera-colour')).includes('/writing/articles/white-balance/'));
});
