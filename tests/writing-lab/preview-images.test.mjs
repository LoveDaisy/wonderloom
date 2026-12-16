import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import matter from 'gray-matter';
import { previewManuscripts } from '../../scripts/preview-manuscripts.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { commitFixture, createSource } from './fixtures.mjs';

// A shared-line closing delimiter makes raw remark parsing swallow everything
// after it. The visible image must be selected using the same math grammar as
// generation, and exclusion offsets must address that exact normalized string.
const math = '$$\\begin{matrix}\n1 & 2\n\\end{matrix}$$\\';
async function fixture(body, run, linkOnlyImages) {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-preview-images-'));
  try {
    const input = join(root, 'input'), halo = join(root, 'halo');
    const sha = await createSource(halo, manuscriptSources[0], [{ body: 'Synthetic halo.' }]);
    await createSource(input, { repository: 'https://example.test/synthetic-input' }, [{ body }]);
    const config = { checkouts: { 'ice-halos': { directory: halo, sha } }, sources: [{ id: 'fixture-images', directory: input, documents: [{ path: '03-fixture/相同文件名.md', routeId: 'fixture-images', historicalUrl: 'https://example.test/images', linkOnlyImages }] }] };
    await run(() => previewManuscripts(config, join(root, 'preview'), { verify: false, registeredSources: [manuscriptSources[0]] }), input, config);
  } finally { await rm(root, { recursive: true, force: true }); }
}

test('preview copies an image visible only after historical math normalization', async () => {
  await fixture(`${math}\n\nBEFORE\n\n![visible](img/test.svg)\n\nAFTER`, async preview => {
    const result = await preview();
    const article = result.manifest.articles.find(article => article.localOnly);
    assert.equal(article.resources.length, 1);
    assert.equal(result.evidence.inputs[0].images.length, 1);
    assert.deepEqual(await readFile(join(result.root, 'source-fixture-images/03-fixture/img/test.svg')), await readFile(join(result.site, 'public', article.resources[0].original)));
    const registry = await readFile(join(result.site, 'src/data/manuscript-sources.ts'), 'utf8');
    assert(registry.includes('// Disposable preview only: replace the entire registry with the selected registered and local-only sources; not publishable.'));
    assert(registry.includes('manuscriptSources.splice(0, manuscriptSources.length,'));
    assert.deepEqual(result.manifest.sources.map(source => source.id), ['ice-halos', 'fixture-images']);
  });
});

test('exclusion after normalized math changes only the image, never adjacent prose or TeX', async () => {
  const body = `${math}\n\nBEFORE 中文 🧵\n\n![omit](img/missing.svg)\n\nAFTER\n\n![keep](img/test.svg)`;
  await fixture(body, async preview => {
    const result = await preview();
    const adapted = matter(await readFile(join(result.root, 'source-fixture-images/03-fixture/相同文件名.md'), 'utf8')).content;
    const expected = body.replace(math, () => '$$\n\\begin{matrix}\n1 & 2\n\\end{matrix}\n$$').replace('![omit](img/missing.svg)', '<aside class="article-site-note" aria-label="图片出处"><p>第三方图片暂不转载：<a href="https://example.test/credit">Synthetic credit</a>。</p></aside>');
    assert.equal(adapted.trim(), `# 合成第三章\n\n${expected}`);
    assert.equal(result.evidence.inputs[0].omittedImages.length, 1);
    assert.equal(result.manifest.articles.find(article => article.localOnly).resources.length, 1);
  }, { '03-fixture/img/missing.svg': { url: 'https://example.test/credit', label: 'Synthetic credit' } });
});

test('image-looking math and code are not assets and are not exclusion edits', async () => {
  const body = '$$x=\n![math](img/nonexistent.svg)\ny$$\\\n\n```md\n![code](https://example.test/code.png)\n```\n\n![keep](img/test.svg)';
  await fixture(body, async preview => {
    const result = await preview();
    assert.equal(result.evidence.inputs[0].images.length, 1);
    assert.equal(result.evidence.inputs[0].omittedImages.length, 0);
    const adapted = await readFile(join(result.root, 'source-fixture-images/03-fixture/相同文件名.md'), 'utf8');
    assert(adapted.includes('![math](img/nonexistent.svg)'));
    assert(adapted.includes('![code](https://example.test/code.png)'));
  }, { '03-fixture/img/nonexistent.svg': { url: 'https://example.test/credit', label: 'Must not be inserted' } });
});

test('multiple visible images are each visited once and edited in their own range', async () => {
  await fixture(`${math}\n\n![one](img/test.svg)\n\n![two](img/test.svg)\n\n![three](img/test.svg)`, async preview => {
    const result = await preview();
    assert.equal(result.evidence.inputs[0].images.length, 3);
    const article = result.manifest.articles.find(article => article.localOnly);
    assert.equal(article.resources.length, 3);
    const generated = await readFile(join(result.site, 'src/generated/writing-lab/articles/fixture-images.md'), 'utf8');
    assert.equal((generated.match(/<figure>/g) ?? []).length, 3);
  });
});

test('directly linked audit Markdown stays inert local provenance, not another article or recursive import', async () => {
  await fixture(`${math}\n\n[Audit **note**](AUDIT.md) and [[合成第三章]].`, async (preview, input, config) => {
    const note = '# Not an article\n\n![not imported](https://example.test/unlicensed.png)\n[not followed](PRIVATE.md)\n';
    await writeFile(join(input, '03-fixture/AUDIT.md'), note);
    config.sources[0].revision = commitFixture(input);
    await writeFile(join(input, '03-fixture/AUDIT.md'), 'UNCOMMITTED PRIVATE WORK');
    const result = await preview();
    const linked = result.evidence.inputs[0].linkedInputs;
    assert.equal(linked.length, 1);
    assert.equal(await readFile(join(result.site, 'public', linked[0].url), 'utf8'), note);
    assert.equal(await readFile(join(input, '03-fixture/AUDIT.md'), 'utf8'), 'UNCOMMITTED PRIVATE WORK');
    assert.equal(result.manifest.articles.filter(article => article.localOnly).length, 1);
    assert.equal(result.evidence.inputs[0].images.length, 0);
    const adapted = await readFile(join(result.root, 'source-fixture-images/03-fixture/相同文件名.md'), 'utf8');
    assert(adapted.includes(`[Audit **note**](${linked[0].url}) and [[合成第三章]].`));
    const generated = await readFile(join(result.site, 'src/generated/writing-lab/articles/fixture-images.md'), 'utf8');
    assert(generated.includes('[合成第三章](/writing/articles/fixture-images/)'));
  });
});

test('missing audit Markdown fails closed rather than silently dropping the source link', async () => {
  await fixture('[Audit](MISSING.md)', async preview => assert.rejects(preview, /ENOENT/));
});

for (const [name, image, error] of [
  ['missing visible image', '![missing](img/missing.svg)', /ENOENT/],
  ['external visible image', '![external](https://example.test/image.png)', /Local preview images must use explicit local paths/],
  ['reference image', '![ref][asset]\n\n[asset]: img/test.svg', /Reference images/],
  ['embedded HTML image', '<img src="img/test.svg">', /Embedded media/],
]) test(`preview rejects ${name} after historical math`, async () => {
  await fixture(`${math}\n\n${image}`, async preview => assert.rejects(preview, error));
});
