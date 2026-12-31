import sharp from 'sharp';
// Synthetic end-to-end rehearsal of the same local-only entry point used for
// private inputs. No real manuscripts, research images, or network are required.
import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { manuscriptSources } from '../src/data/manuscript-sources.ts';
import { createSource } from '../tests/writing-lab/fixtures.mjs';
import { previewManuscripts } from './preview-manuscripts.mjs';

import { prepareSyntheticSite } from '../tests/writing-lab/synthetic-site.mjs';

const args = process.argv.slice(2);
assert(args.length === 2 && args[0] === '--output', 'Usage: npm run test:preview -- --output <new-external-directory>');
const root = resolve(args[1]);
await mkdir(root);
const initialRegistry = structuredClone(manuscriptSources);
const halo = manuscriptSources.find(source => source.id === 'ice-halos');
const haloDir = join(root, 'halo');
const haloSha = await createSource(haloDir, halo, ['0', '03', '6', '8.1'].map(chapter => ({ chapter, name: `合成冰晕${chapter}`, title: `合成冰晕${chapter}`, url: `https://example.test/halo/${chapter}`, body: '合成冰晕正文。\n\n## 合成小节\n\n正文 $x_i$。' })));
const input = join(root, 'input');
await mkdir(input);
await writeFile(join(input, 'reading.png'), await sharp({ create: { width: 1600, height: 800, channels: 3, background: '#234a73' } }).png().toBuffer());
await writeFile(join(input, 'test.svg'), '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10" fill="white"/></svg>');
await writeFile(join(input, 'spectral.md'), '# 合成光谱单篇\n\n这是合成文字。\n\n## 2 黑体辐射的颜色\n\n合成黑体目标。\n\n## 3 蓝天的颜色\n\n正文 $x_i$。\n\n![自行生成的占位图](test.svg)\n\n![合成阅读图](reading.png)\n\n![不许复制的占位图](omit.svg)\n\n## 4 彩虹的颜色\n\n$$x^2$$\n');
await writeFile(join(input, 'single.md'), '# 合成独立单篇\n\n不属于任何系列。\n\n## 合成正文\n\n返回 [旧文](https://zhuanlan.zhihu.com/p/24312022#4-彩虹的颜色)。\n');
const preview = await previewManuscripts({ checkouts: { [halo.id]: { directory: haloDir, sha: haloSha } }, sources: [
  { id: 'fixture-preview-spectral', directory: input, documents: [{ path: 'spectral.md', routeId: 'spectral-rendering', sourceId: 'spectral-rendering', guideSourceId: 'spectral-rendering', historicalUrl: 'https://zhuanlan.zhihu.com/p/24312022', linkOnlyImages: { 'omit.svg': { url: 'https://example.test/attribution', label: '仅链接、不复制' } }, sectionNotes: [
    { afterSection: '3 蓝天的颜色', paragraphs: ['这是合成站内旁注，不是作者历史文字。'], href: '/projects/cerulea/#ladder-title', label: '看第一图版' },
    { afterSection: '4 彩虹的颜色', paragraphs: ['合成单篇入口。'], href: '/writing/articles/fixture-single/', label: '读独立单篇' },
  ] }] },
  { id: 'fixture-preview-single', directory: input, documents: [{ path: 'single.md', routeId: 'fixture-single', historicalUrl: 'https://example.test/single' }] },
] }, join(root, 'preview'), { registeredSources: [halo], prepareSite: prepareSyntheticSite });
const html = await readFile(join(preview.site, 'dist/writing/articles/spectral-rendering/index.html'), 'utf8');
const single = await readFile(join(preview.site, 'dist/writing/articles/fixture-single/index.html'), 'utf8');
const project = await readFile(join(preview.site, 'dist/projects/cerulea/index.html'), 'utf8');
assert(html.includes('id="article-guide"') && html.includes('id="article-full"'));
assert(html.includes('class="katex"') && !html.includes('katex-error'));
assert(html.includes('href="/projects/cerulea/#ladder-title"'));
assert(project.includes('href="/writing/articles/spectral-rendering/#3-蓝天的颜色"'));
assert(!project.includes('《光谱渲染的几个例子》导读'));
assert(decodeURI(single).includes('/writing/articles/spectral-rendering/#4-彩虹的颜色'));
assert(!single.includes('article-series-return') && !single.includes('article-pagination'));
assert(preview.manifest.articles.every(article => article.manuscriptSourceId === 'ice-halos' || !article.chapter && !article.seriesId));
assert.equal(preview.evidence.inputs[0].images.length, 2);
const responsive = preview.manifest.articles.find(article => article.id === 'spectral-rendering').resources.find(resource => resource.variants.length);
assert(responsive && html.includes(`src="${responsive.display}"`) && html.includes('sizes="auto, '));
assert(html.includes(`href="${responsive.original}"`));
assert.equal(preview.evidence.inputs[0].omittedImages.length, 1);
assert.deepEqual(manuscriptSources, initialRegistry);
console.log('Synthetic standalone/guide-upgrade/section-note/local-only preview passed.');
