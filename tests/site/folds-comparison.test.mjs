import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { imageSize } from 'image-size';
import sharp from 'sharp';

const dist = new URL('../../dist/', import.meta.url);
// Independent identity of the complete author comparison in the public Folds
// commit 18280d9f057e239450b12b1c0c62951f952b0680 and the current local export.
const sha256 = '6e1485122018bd7752d1f31db520bf98ca8f88f47d56b96f9fe3b26c1d3c4c1a';
const original = `/writing-lab-assets/folds/original/${sha256}.webp`;
const story = 'https://folds.wonderloom.space/web/story/?from=wonderloom';
const remoteOriginal = 'https://folds.wonderloom.space/web/story/media/stage2/walnut-cage-compare.webp';
const html = await readFile(new URL('writing/folds/index.html', dist), 'utf8');
const text = html => html.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
const decode = html => html.replace(/&(?:amp|#0*38|#x0*26);/gi, '&');
const links = html => new Map([...html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/g)].map(([, href, label]) => [text(label), decode(href)]));

function assertComparison(html) {
  const overview = html.match(/<section\b[^>]*id="series-overview"[\s\S]*?<\/section>/)?.[0];
  assert(overview, 'series overview required');
  const figures = [...overview.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/g)].map(([figure]) => figure);
  assert.equal(figures.length, 1, 'one complete comparison replaces the single walnut');
  const figure = figures[0];
  assert.match(figure, /class="research-figure figure-foldsCageCompare"/);
  assert.match(overview, /若把壳拿掉[^<]*<\/p>\s*<figure\b/, 'comparison immediately follows its question');
  const images = [...figure.matchAll(/<img\b[^>]*>/g)].map(([tag]) => tag);
  assert.equal(images.length, 1, 'the original is one complete two-panel image');
  const image = images[0];
  assert.equal(image.match(/\bwidth="([^"]+)"/)?.[1], '2200');
  assert.equal(image.match(/\bheight="([^"]+)"/)?.[1], '960');
  assert.match(image.match(/\balt="([^"]+)"/)?.[1] ?? '', /左：无壳、无隔板.*右：有壳、有隔板/);
  const caption = text(figure.match(/<figcaption>([\s\S]*?)<\/figcaption>/)?.[1] ?? '');
  assert.match(caption, /左：无壳、无隔板.*右：有壳、有隔板/, 'caption follows the source left-to-right order');
  for (const condition of ['生长模拟', '相同的指定生长规则', '形变会改变拥挤反馈', '两组最终增长量并不相同', '章佳杰']) assert(caption.includes(condition), `visible caption missing ${condition}`);
  const figureLinks = links(figure);
  assert.equal(figureLinks.get('查看图像 ↗'), original);
  assert.equal(figureLinks.get('展览对照原图'), remoteOriginal);
  assert.equal(figureLinks.get('来源与版本'), 'https://github.com/LoveDaisy/folds/blob/18280d9f057e239450b12b1c0c62951f952b0680/web/story/media/stage2/walnut-cage-compare.webp');
  const destinations = links(overview);
  assert.equal(destinations.get('去第二幕看核桃场景'), story + '#cage', 'section anchor must be described as the second act');
  assert.equal(destinations.get('走进三幕展览（从头看）'), story);
  for (const [label, toy] of [['薄片生长玩具', 'growth'], ['皮层玩具', 'cortex']]) assert.equal(destinations.get(label), `https://folds.wonderloom.space/web/toys/${toy}.html?from=wonderloom#canvas`);
  assert.equal(destinations.get('项目页：实验导引与起手问题'), '/projects/folds/#project-overview');
  const displayed = [image.match(/\bsrc="([^"]+)"/)?.[1], ...(image.match(/\bsrcset="([^"]+)"/)?.[1] ?? '').split(',').filter(Boolean).map(value => value.trim().split(/\s+/)[0])];
  for (const url of displayed) assert(url?.startsWith(`/writing-lab-assets/reading/${sha256}-`) || url === original, 'display must reference the actual two-panel resource');
  return [...new Set(displayed)];
}

const bytes = await readFile(new URL('.' + original, dist));
function assertOriginal(bytes) {
  assert.equal(createHash('sha256').update(bytes).digest('hex'), sha256, 'must be the unchanged author comparison');
  assert.deepEqual([imageSize(bytes).width, imageSize(bytes).height], [2200, 960]);
}
async function assertFullFrame(display) {
  const { width, height } = imageSize(display);
  assert.equal(height, Math.round(width * 960 / 2200), 'display keeps both panels in full');
  const expected = await sharp(bytes).resize(width, height, { fit: 'fill' }).removeAlpha().raw().toBuffer();
  const actual = await sharp(display).removeAlpha().raw().toBuffer();
  assert.equal(actual.length, expected.length);
  // Compare decoded pixels against a full-frame resize of the independently
  // identified original. Lossy reading variants may differ slightly; a lone
  // walnut stretched to this shape must fail even if all URLs/copy are intact.
  let error = 0;
  for (let i = 0; i < actual.length; i++) error += Math.abs(actual[i] - expected[i]);
  assert(error / actual.length / 255 < 0.025, 'display pixels must preserve the full two-panel comparison');
}

test('folds guide renders the actual two-panel experiment with conditions and distinct destinations', async () => {
  assertOriginal(bytes);
  for (const url of assertComparison(html)) await assertFullFrame(await readFile(new URL('.' + url, dist)));
});

test('regression gate rejects a single walnut, missing sides/conditions, wrong destinations and substituted bytes', async () => {
  const mutations = [
    ['single walnut URL', html.replaceAll(`/writing-lab-assets/reading/${sha256}-`, '/_astro/folds-walnut-top-')],
    ['missing left caption', html.replace('左：无壳、无隔板，子叶向外铺展。', '')],
    ['missing right caption', html.replace('右：有壳、有隔板，子叶遇壁折回。', '')],
    ['swapped sides', html.replace('左：无壳、无隔板，子叶向外铺展。', '左：有壳、有隔板。').replace('右：有壳、有隔板，子叶遇壁折回。', '右：无壳、无隔板。')],
    ['missing feedback', html.replace('形变会改变拥挤反馈', '')],
    ['equal final growth', html.replace('两组最终增长量并不相同', '两组最终增长量相同')],
    ['section in place of original', html.replace(`href="${remoteOriginal}"`, `href="${story}#cage"`)],
    ['second act starts at fungi', html.replace(`href="${story}#cage"`, `href="${story}"`)],
    ['start skips first act', html.replace(`href="${story}"`, `href="${story}#cage"`)],
    ['toy loses state', html.replace('web/toys/growth.html?from=wonderloom#canvas', 'web/toys/growth.html')],
    ['comparison displaced', html.replace(/(<figure\b[\s\S]*?<\/figure>)/, '<p>先去展览找一找。</p>$1')],
  ];
  for (const [name, broken] of mutations) {
    assert.notEqual(broken, html, `mutation must take effect: ${name}`);
    assert.throws(() => assertComparison(broken), undefined, name);
  }
  const walnut = await readFile(new URL('../../src/assets/folds-walnut-top.webp', import.meta.url));
  assert.throws(() => assertOriginal(walnut), /unchanged author comparison/);
  const changed = Buffer.from(bytes); changed[changed.length - 10] ^= 1;
  assert.throws(() => assertOriginal(changed), /unchanged author comparison/, 'same dimensions, different bytes');
  await assert.rejects(() => assertFullFrame(walnut), /both panels/);
  const stretchedWalnut = await sharp(walnut).resize(720, 314, { fit: 'fill' }).webp().toBuffer();
  await assert.rejects(() => assertFullFrame(stretchedWalnut), /display pixels/, 'plausible dimensions cannot stand in for the actual comparison');
});
