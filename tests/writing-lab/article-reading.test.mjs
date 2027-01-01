import assert from 'node:assert/strict';
import test from 'node:test';
import { enhanceArticleReading, paperFigures } from '../../scripts/lib/writing-lab/article-reading.mjs';

function fixture(id) {
  const paper = paperFigures[id];
  const resource = { sourcePath: 'series/mountains' + paper.file, sha256: paper.sha256, original: '/writing-lab-assets/writing-notes/original/real.png' };
  const figure = `<figure><a href="${resource.original}"><img src="reading.webp" alt="author image" /></a><figcaption>Author · <a href="https://example.test/license">License</a></figcaption></figure>`;
  const prose = `${paper.instruction}，作者原话。`;
  return { resource, figure, prose, markdown: `${figure}\n\n${prose}\n\n后面的结论。\n` };
}
for (const id of Object.keys(paperFigures)) test(`${id}: paper binds to exact image bytes and keeps prose, caption and original`, () => {
  const f = fixture(id);
  const result = enhanceArticleReading(f.markdown, { id, resources: [f.resource] });
  assert(result.includes(f.prose));
  assert(result.includes('<figcaption>Author · <a href="https://example.test/license">License</a></figcaption>'));
  assert.equal((result.match(/<img /g) ?? []).length, 1);
  assert.equal((result.match(/class="article-paper-window"/g) ?? []).length, id === 'mountains-2' ? 3 : 1);
  assert(result.includes(`href="${f.resource.original}"`));
  assert(result.includes('data-paper-controls=') && result.includes('hidden aria-label="本站遮纸"'));
  assert(!result.includes('反正我觉得大了'));
  for (const resources of [[], [f.resource, f.resource], [{ ...f.resource, sha256: 'changed' }], [{ ...f.resource, sourcePath: '/different.png' }]]) {
    assert.throws(() => enhanceArticleReading(f.markdown, { id, resources }), /identity/);
  }
  assert.throws(() => enhanceArticleReading(f.markdown.replace(f.prose, 'instruction renamed'), { id, resources: [f.resource] }), /instruction/);
});
test('unadorned prose remains byte-identical', () => {
  assert.equal(enhanceArticleReading('author prose', { id: 'halo-3', resources: [] }), 'author prose');
});
test('math skip pairs retain every formula and provide stable bidirectional destinations', () => {
  const markdown = [
    '> 数学苦手可以跳过下面两段。', '$$\na+b\n$$', '> 好了，跳过来的同学从这里接着看。',
    '> 下面几行算一算蚂蚁得有多好的眼力', '$$\nc+d\n$$', '> 好了，可以接着看了。',
    '> 想自己算算看要买多少布的同学', '$$\ne+f\n$$', '> 好了，跳过来的同学从这里接着看。',
    '> 下面几段是我在计算机里拼大脑的办法。', '$$\ng+h\n$$', '> 好了，跳过来的同学可以[看录像](https://example.test/video)。',
  ].join('\n\n');
  const result = enhanceArticleReading(markdown, { id: 'folds-4', resources: [] });
  for (const key of ['metric', 'curvature', 'cloth', 'growth']) for (const end of ['start', 'end']) {
    assert.equal((result.match(new RegExp(`id="reading-${key}-${end}"`, 'g')) ?? []).length, 1);
    assert(result.includes(`href="#reading-${key}-${end}"`));
  }
  assert.equal(result.replace(/<nav[\s\S]*?<\/nav>\n*/g, '').replace(/\n+$/g, ''), markdown);
  assert.throws(() => enhanceArticleReading(markdown.replace('数学苦手', 'renamed'), { id: 'folds-4', resources: [] }), /start changed/);
});
