import assert from 'node:assert/strict';
import test from 'node:test';
import { assertFoldsLinks, documentLinks, foldsRootForSha } from '../site/folds-link-contract.mjs';

const originalSha = 'af1df3f458757e587bd4b060c3ffe0cb605a4c90';
const successors = ['af1df3f458757e587bd4b060c3ffe0cb605a4c91', '1234567890abcdef1234567890abcdef12345678'];
const oldRoot = 'https://lovedaisy.github.io/folds/';
const newRoot = 'https://folds.wonderloom.space/';
// Synthetic link-only specimens, independent of the checker's destination table.
const chapters = [
  [
    'https://folds.wonderloom.space/web/story/?from=wonderloom#top',
    'https://folds.wonderloom.space/web/story/media/stage1/wood-ear-growth.mp4',
    'https://folds.wonderloom.space/web/story/media/stage1/sparassis-growth.mp4',
    'https://folds.wonderloom.space/web/story/media/stage2/walnut-growth.mp4',
    'https://folds.wonderloom.space/web/story/media/stage3/brain-growth.mp4',
  ],
  [
    'https://folds.wonderloom.space/web/?from=wonderloom#view=ring&scenario=flat&beta=0.0002&g=0.03',
    'https://folds.wonderloom.space/web/?from=wonderloom#view=ring&scenario=seeds&beta=0.00005&seed=19&g=0.18',
    'https://folds.wonderloom.space/web/grow/?from=wonderloom#scene=fork&compare=1&frame=5&trace=1',
    'https://folds.wonderloom.space/web/toys/cortex.html?from=wonderloom#canvas',
    'https://folds.wonderloom.space/web/story/media/stage1/sparassis-growth.mp4',
  ],
  [
    'https://folds.wonderloom.space/web/story/media/stage1/sparassis-growth.mp4',
    'https://folds.wonderloom.space/web/story/?from=wonderloom#free',
    'https://folds.wonderloom.space/web/story/media/stage3/brain-growth.mp4',
    'https://folds.wonderloom.space/web/story/media/stage1/wood-ear-growth.mp4',
    'https://folds.wonderloom.space/web/toys/growth.html?from=wonderloom#canvas',
    'https://folds.wonderloom.space/web/grow/?from=wonderloom#scene=overfold&pair=resolution&compare=1&frame=7',
  ],
  [
    'https://folds.wonderloom.space/web/story/media/stage1/sparassis-growth.mp4',
    'https://folds.wonderloom.space/web/story/media/stage3/brain-growth.mp4',
  ],
];
const markdown = urls => urls.map(url => `[Synthetic destination](${url})`).join('\n\n');
const captionHtml = (urls, ampersand) => `<figure><figcaption>${urls.map(url => `<a href="${url.replaceAll('&', ampersand)}">Synthetic destination</a>`).join(' ')}</figcaption></figure>`;
const html = urls => captionHtml(urls, '&amp;');
const builtHtml = urls => captionHtml(urls, '&#x26;');

test('only the exact original source SHA accepts the old root; all successors require the new root', () => {
  assert.equal(foldsRootForSha(originalSha), oldRoot);
  for (const sha of successors) assert.equal(foldsRootForSha(sha), newRoot);
  for (const sha of [undefined, '', originalSha.slice(0, 7)]) assert.throws(() => foldsRootForSha(sha));
  for (const [index, urls] of chapters.entries()) for (const render of [markdown, html, builtHtml]) {
    const old = render(urls.map(url => url.replace(newRoot, oldRoot)));
    assert.doesNotThrow(() => assertFoldsLinks(old, originalSha, index + 1));
    assert.throws(() => assertFoldsLinks(render(urls), originalSha, index + 1), /missing complete destination/);
    for (const sha of successors) {
      assert.doesNotThrow(() => assertFoldsLinks(render(urls), sha, index + 1));
      assert.throws(() => assertFoldsLinks(old, sha, index + 1), /missing complete destination/);
    }
  }
});

test('every experiment, exhibition and short-film href rejects wrong paths, query, hash and mixed eras', t => {
  let rejected = 0;
  for (const [index, urls] of chapters.entries()) for (const render of [markdown, html, builtHtml]) {
    const chapter = index + 1;
    for (const [position, url] of urls.entries()) {
      const wrong = [
        url.replace(newRoot, oldRoot),
        url.replace(newRoot, newRoot + 'folds/'),
        url.replace('https:', 'http:'),
        url.replace('folds.wonderloom.space', 'wrong.example.test'),
        url + '-wrong',
        url.replace('/web/', '/missing/'),
      ];
      if (url.includes('?from=wonderloom')) wrong.push(url.replace('?from=wonderloom', ''), url.replace('from=wonderloom', 'from=elsewhere'));
      if (url.includes('#')) wrong.push(url.split('#')[0], url.replace(/#.*/, '#wrong'));
      if (url.includes('frame=') || url.includes('beta=')) wrong.push(url.replace(/(frame|beta)=[^&]+/, '$1=999'));
      for (const replacement of wrong) {
        const changed = [...urls]; changed[position] = replacement;
        assert.throws(() => assertFoldsLinks(render(changed), successors[0], chapter), /missing complete destination/);
        rejected++;
      }
      // Even a complete valid set cannot hide one stale/malformed extra link.
      assert.throws(() => assertFoldsLinks(render([...urls, url.replace(newRoot, oldRoot)]), successors[0], chapter), /mixed-era destination/);
      assert.throws(() => assertFoldsLinks(render([...urls.map(url => url.replace(newRoot, oldRoot)), url]), originalSha, chapter), /mixed-era destination/);
    }
    assert.throws(() => assertFoldsLinks(urls.map(url => '`' + url + '`').join('\n'), successors[0], chapter), /missing complete destination/);
    assert.throws(() => assertFoldsLinks(html(urls).replaceAll('<a href=', '<a data-href='), successors[0], chapter), /missing complete destination/);
    assert.throws(() => assertFoldsLinks(html(urls).replaceAll('<a href=', '<span href=').replaceAll('</a>', '</span>'), successors[0], chapter), /missing complete destination/);
    assert.deepEqual([...documentLinks(render(urls))].sort(), [...urls].sort());
  }
  t.diagnostic(`${rejected} full-destination mutations rejected in Markdown and caption HTML`);
});
