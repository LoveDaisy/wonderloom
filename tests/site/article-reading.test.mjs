import assert from 'node:assert/strict';
import test from 'node:test';
import { readFile } from 'node:fs/promises';
const root = new URL('../../', import.meta.url);
const read = path => readFile(new URL(path, root), 'utf8');
const manifest = JSON.parse(await read('src/generated/writing-lab/manifest.json'));

test('paper uses the independently identified author images, inside their original sequence', async () => {
  for (const [id, suffix, hash, masks] of [
    ['mountains-2', '/02-mountains-2/img/sim01_meili_valley_fill_compare.png', 'bdd816b61a6e2f1a2d084b67f4cf776d8d580c9c07aa9ed0928963b3a36d7937', 3],
    ['mountains-4', '/03-mountains-3/img/photo_pre_saint_didier.jpg', '5b944753d4c9af4b244ddb11beec2e18cfa59a7711316991d50b62347e4725ed', 1],
  ]) {
    const article = manifest.articles.find(article => article.id === id);
    const resource = article.resources.find(resource => resource.sourcePath.endsWith(suffix));
    assert.equal(resource.sha256, hash);
    const html = await read(`dist/writing/articles/${id}/index.html`);
    const figure = html.match(/<figure[^>]*data-paper-figure[^>]*>[\s\S]*?<\/figure>/)?.[0];
    assert(figure?.includes(`href="${resource.original}"`) && figure.includes(`data-paper-sha256="${hash}"`));
    assert.equal((figure.match(/class="article-paper-window"/g) ?? []).length, masks);
    assert(figure.includes('<figcaption>') && figure.includes('creativecommons.org/licenses/'));
    assert(html.includes('data-paper-controls=') && /hidden[^>]*aria-label="本站遮纸"/.test(html));
    const prose = html.match(/<article class="article-prose">([\s\S]*?)<\/article>/)[1];
    const imageUrls = [...prose.matchAll(/<img[^>]*\bsrc="([^"]+)"/g)].map(match => match[1]);
    assert.deepEqual(imageUrls, article.resources.map(resource => resource.display));
    if (id === 'mountains-4') {
      assert(prose.indexOf('大家不妨拿张纸') < prose.indexOf('data-paper-controls='));
      assert(prose.indexOf('</figure>', prose.indexOf('data-paper-controls=')) < prose.indexOf('反正我觉得大了好多'));
      const note = prose.match(/<aside[^>]*data-paper-controls[^>]*>[\s\S]*?<\/aside>/)[0];
      assert(!/窗框|大了好多/.test(note));
    }
  }
});

test('eight articles retain explicit original access, formulas, and four static skip-return pairs', async () => {
  for (const family of ['mountains', 'folds']) for (let i=1; i<=4; i++) {
    const id = `${family}-${i}`, html = await read(`dist/writing/articles/${id}/index.html`);
    const article = manifest.articles.find(article => article.id === id);
    const prose = html.match(/<article class="article-prose">([\s\S]*?)<\/article>/)[1];
    for (const resource of article.resources) assert(prose.includes(`href="${resource.original}"`));
    const figures = [...prose.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/g)].map(match => match[0]);
    for (const figure of figures) assert(figure.includes('>查看原图</a>'), `${id}: explicit original link missing`);
    assert(html.includes('class="article-image-reader"') && !html.includes('katex-error'));
  }
  const fourth = await read('dist/writing/articles/folds-4/index.html');
  for (const key of ['metric', 'curvature', 'cloth', 'growth']) for (const end of ['start', 'end']) {
    assert(fourth.includes(`id="reading-${key}-${end}"`) && fourth.includes(`href="#reading-${key}-${end}"`));
  }
  const second = await read('dist/writing/articles/mountains-2/index.html');
  assert(second.includes('比较前，先看方法与条件'));
});
