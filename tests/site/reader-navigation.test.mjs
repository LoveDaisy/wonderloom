import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile, readdir } from 'node:fs/promises';
import { imageSize } from 'image-size';
const root = new URL('../../dist/', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const decode = text => text.replaceAll('&amp;', '&').replaceAll('&#38;', '&');

test('four distinct entrances coexist with both original optical paths and a scoped filter', async () => {
  const html = await read('explore/index.html');
  for (const id of ['light', 'mountains', 'morphogenesis', 'time']) assert(html.includes(`id="trail-${id}"`));
  for (const target of ['/writing/ice-halos/', '/writing/colour-space-spectral-rendering/', '/writing/mountains/', '/projects/altiora/', '/writing/folds/', '/projects/folds/', '/writing/calendar/', '/writing/articles/measure-latitude/', '/explore/paths/understand-halos/', '/explore/paths/spectrum-to-colour/']) assert(html.includes(`href="${target}"`), target);
  assert(html.includes('不筛选上面的四条线索或全站文章'));
  assert(!html.includes('data-topic="time"') && !html.includes('data-topic="morphogenesis"'));
  for (const id of ['mountains', 'morphogenesis', 'time', 'ice-halos', 'spectral-rendering', 'color-science']) {
    const topic = await read(`explore/topics/${id}/index.html`);
    assert(topic.includes('id="topic-works"'));
    assert(!topic.includes('局部关系') && !topic.includes('id="related-works"'));
  }
});

test('one mountain directory keeps all four questions and separates opening from section', async () => {
  const html = await read('writing/mountains/index.html');
  assert(html.includes('<h1>如果让计算机寻找全世界最巍峨的山，它会找到哪里？</h1>'));
  const questions = ['贡嘎高差六千多米，为什么只露出一点山尖？', '把澜沧江大峡谷填平，梅里雪山会矮多少？', '如果推开家门就是一堵雪墙，人们住在哪里？', '拍雪山的时候，为什么我越来越舍不得把山脚下的房子裁掉了？'];
  for (const question of questions) assert.equal(html.split(question).length - 1, 1, 'one question must appear once');
  for (let n = 1; n <= 4; n++) assert(html.includes(`href="/writing/articles/mountains-${n}/"`));
  for (const target of ['/writing/articles/mountains-1/#gongga-window', '/writing/articles/mountains-2/#hidden-valley']) assert(html.includes(`class="chapter-jump" href="${target}"`));
  assert(html.includes('再回头看看大吉岭'));
  assert(html.includes('href="https://altiora.wonderloom.space/?mode=wall"'));
});

test('read, play and investigate have distinct destinations without an early code detour', async () => {
  for (const [id, series, start] of [['altiora', 'mountains', 'https://altiora.wonderloom.space/'], ['folds', 'folds', 'https://folds.wonderloom.space/web/story/?from=wonderloom']]) {
    const html = await read(`projects/${id}/index.html`);
    const header = html.match(/<header class="loom-opening loom-project-opening">[\s\S]*?<\/header>/)?.[0];
    assert(header && header.includes('<img') && header.includes(`href="${start}"`));
    assert(header.includes(`href="/writing/${series}/"`) && header.includes('href="#project-resources"'));
    assert(!header.includes('href="https://github.com/'));
    assert(!header.includes(`<h1>${id === 'altiora' ? 'Altiora' : 'Folds · 褶皱'}</h1>`));
  }
  const folds = await read('writing/folds/index.html');
  assert(folds.includes('有壳与无壳') && folds.includes('web/story/?from=wonderloom'));
  for (const toy of ['growth', 'cortex']) assert(folds.includes(`web/toys/${toy}.html?from=wonderloom#canvas`));
  const project = await read('projects/folds/index.html');
  assert(project.includes('裙边圆盘') && project.includes('刚度比为 5'));
});

async function pages(directory = '') {
  const entries = await readdir(new URL(directory, root), { withFileTypes: true });
  return (await Promise.all(entries.map(entry => entry.isDirectory() ? pages(`${directory}${entry.name}/`) : entry.name.endsWith('.html') ? [`${directory}${entry.name}`] : []))).flat();
}
test('every share image resolves to real local bytes with exact dimensions and alt', async () => {
  for (const path of await pages()) {
    const html = await read(path);
    const meta = key => decode(html.match(new RegExp(`<meta property="og:${key}" content="([^"]+)"`))?.[1] ?? '');
    const url = new URL(meta('image'));
    assert.equal(url.origin, 'https://wonderloom.space');
    const info = imageSize(await readFile(new URL('.' + url.pathname, root)));
    assert.deepEqual([Number(meta('image:width')), Number(meta('image:height'))], [info.width, info.height], path);
    assert(meta('image:alt').trim(), path);
    assert(html.includes('name="twitter:card" content="summary_large_image"'));
  }
});
