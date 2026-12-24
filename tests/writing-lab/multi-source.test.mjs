import assert from 'node:assert/strict';
import test from 'node:test';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { syncWritingLab } from '../../scripts/sync-writing-lab.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { contentSources, withChapterSources } from '../../src/data/content-sources.ts';
import { colourFixtureSource, commitFixture, createSource, fixtureGit, spectralUrl, writeChapter } from './fixtures.mjs';

const halo = manuscriptSources.find(source => source.id === 'ice-halos');
async function setup(run) {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-multisource-'));
  const haloDir = join(root, 'halo'), colourDir = join(root, 'colour'), outputRoot = join(root, 'output');
  try {
    const haloSha = await createSource(haloDir, halo, [{ title: '相同标题', url: 'https://example.test/halo/3', body: '冰晕专属正文。[[相同文件名]]\n\n![图](img/test.svg)\n' }]);
    const colourSha = await createSource(colourDir, colourFixtureSource, [{ title: '相同标题', url: spectralUrl, imageColour: '#b5412f' }]);
    const options = { trustedSources: [halo, colourFixtureSource], checkouts: { [halo.id]: { directory: haloDir, sha: haloSha }, [colourFixtureSource.id]: { directory: colourDir, sha: colourSha } }, outputRoot };
    await run({ root, haloDir, colourDir, outputRoot, options, haloSha, colourSha });
  } finally { await rm(root, { recursive: true, force: true }); }
}

test('03 is scoped by source; guide upgrade keeps identity, historical evidence and independent commits/assets', async () => setup(async ({ options, outputRoot, colourDir, haloSha, colourSha }) => {
  const manifest = await syncWritingLab(options);
  assert.deepEqual(manifest.articles.map(article => [article.id, article.chapter, article.seriesId]), [
    ['halo-3', '3', 'ice-halos'], ['spectral-rendering', '3', 'fixture-colour-series'],
  ]);
  const [ice, colour] = manifest.articles;
  assert.equal(ice.sourceSha, haloSha); assert.equal(colour.sourceSha, colourSha);
  assert.notEqual(ice.sourceSha, colour.sourceSha);
  assert.equal(colour.historicalUrl, spectralUrl);
  assert.equal(colour.guideSourceId, 'spectral-rendering');
  assert.match(colour.sourceUrl, new RegExp(`/blob/${colourSha}/03-fixture/`));
  assert.equal(ice.resources[0].sourcePath, colour.resources[0].sourcePath);
  assert.notEqual(ice.resources[0].sha256, colour.resources[0].sha256);
  assert.match(ice.resources[0].original, /^\/writing-lab-assets\/original\//);
  assert.match(colour.resources[0].original, /^\/writing-lab-assets\/fixture-colour\//);
  const generated = id => readFile(join(outputRoot, 'src/generated/writing-lab/articles', `${id}.md`), 'utf8');
  const iceText = await generated('halo-3'), colourText = await generated('spectral-rendering');
  assert.match(iceText, /\[相同文件名\]\(\/writing\/articles\/halo-3\/\)/);
  assert.match(colourText, /\[相同文件名\]\(\/writing\/articles\/spectral-rendering\/\)/);
  assert.match(colourText, /\[Synthetic Colour Notes\]\(\/writing\/fixture-colour-series\/\)/);
  assert.match(colourText, /\$x_i \+ y_i\$/);
  assert.match(colourText, /\$\$\nL = \\int/);
  const merged = withChapterSources(contentSources, manifest.articles);
  assert.deepEqual(merged.get('spectral-rendering'), contentSources.find(source => source.id === 'spectral-rendering'), 'historical title/evidence is not replaced by a new manuscript title');
  const before = await readFile(join(outputRoot, 'src/generated/writing-lab/manifest.json'), 'utf8');
  await syncWritingLab(options);
  assert.equal(await readFile(join(outputRoot, 'src/generated/writing-lab/manifest.json'), 'utf8'), before);
  await writeChapter(colourDir, { title: '更新后的合成正文', url: spectralUrl, imageColour: '#b5412f' });
  const nextSha = commitFixture(colourDir);
  const next = await syncWritingLab({ ...options, checkouts: { ...options.checkouts, [colourFixtureSource.id]: { directory: colourDir, sha: nextSha } } });
  assert.deepEqual(next.articles[0], ice, 'updating the second source must not update halo provenance');
  assert.equal(await generated('halo-3'), iceText);
  assert.equal(next.articles[1].sourceSha, nextSha);
  const provenance = JSON.parse(await readFile(join(outputRoot, 'public/writing-lab/source.json'), 'utf8'));
  assert.deepEqual(provenance.sources.map(source => [source.id, source.articleCount, source.resourceCount]), [['ice-halos', 1, 1], ['fixture-colour', 1, 1]]);
}));

test('without the second source, no synthetic article is generated or registered', async () => setup(async ({ options, outputRoot }) => {
  const manifest = await syncWritingLab({ ...options, trustedSources: [halo], checkouts: { [halo.id]: options.checkouts[halo.id] } });
  assert.equal(manifest.articles.length, 1);
  assert.equal(manifest.articles[0].id, 'halo-3');
  await assert.rejects(access(join(outputRoot, 'src/generated/writing-lab/articles/spectral-rendering.md')));
  assert(!manuscriptSources.some(source => source.id === colourFixtureSource.id), 'Synthetic fixture must never be registered in production');
}));

test('unknown sources, wrong origins, wrong revisions and malformed registries fail closed', async () => setup(async ({ options, colourDir, outputRoot }) => {
  const manifestPath = join(outputRoot, 'src/generated/writing-lab/manifest.json');
  const reject = async (overrides, pattern) => {
    await syncWritingLab(options);
    await assert.rejects(syncWritingLab({ ...options, ...overrides }), pattern);
    for (const path of ['src/generated/writing-lab', 'public/writing-lab', 'public/writing-lab-assets']) await assert.rejects(access(join(outputRoot, path)), 'failed publication left stale output');
  };
  await reject({ checkouts: { ...options.checkouts, unknown: { directory: colourDir } } }, /Unknown manuscript source/);
  await reject({ checkouts: { ...options.checkouts, [colourFixtureSource.id]: { directory: colourDir, sha: 'f'.repeat(40) } } }, /SHA mismatch/);
  await reject({ trustedSources: [halo, { ...colourFixtureSource, routePrefix: 'halo' }] }, /Duplicate trusted/);
  fixtureGit(colourDir, ['remote', 'set-url', 'origin', 'https://example.test/unauthorized']);
  await assert.rejects(syncWritingLab(options), /origin mismatch/);
  await assert.rejects(access(manifestPath));
}));

test('drafts and other document types never become published content', async () => setup(async ({ options, colourDir }) => {
  for (const fields of [{ status: 'draft' }, { type: 'note' }, { status: 'unknown' }]) {
    await writeChapter(colourDir, { url: spectralUrl, ...fields });
    const sha = commitFixture(colourDir);
    await assert.rejects(syncWritingLab({ ...options, checkouts: { ...options.checkouts, [colourFixtureSource.id]: { directory: colourDir, sha } } }), /No published directors-cut/);
  }
  await writeChapter(colourDir, { chapter: '04', status: 'draft' });
  await writeChapter(colourDir, { url: spectralUrl });
  const sha = commitFixture(colourDir);
  const manifest = await syncWritingLab({ ...options, checkouts: { ...options.checkouts, [colourFixtureSource.id]: { directory: colourDir, sha } } });
  assert.equal(manifest.articles.filter(article => article.manuscriptSourceId === colourFixtureSource.id).length, 1);
}));

test('an existing guide cannot be silently replaced or attached to another historical article', async () => setup(async ({ options, colourDir }) => {
  await assert.rejects(syncWritingLab({ ...options, trustedSources: [halo, { ...colourFixtureSource, guideUpgrades: undefined, routeOverrides: { '3': 'spectral-rendering' } }] }), /Unapproved guide|Historical URL conflict/);
  for (const url of ['https://example.test/wrong-history', undefined]) {
    await writeChapter(colourDir, { url });
    const sha = commitFixture(colourDir);
    await assert.rejects(syncWritingLab({ ...options, checkouts: { ...options.checkouts, [colourFixtureSource.id]: { directory: colourDir, sha } } }), /historical identity mismatch/);
  }
}));

test('historical URL and chapter/route collisions are rejected rather than last-writer-wins', async () => setup(async ({ options, colourDir }) => {
  await writeChapter(colourDir, { chapter: '04', url: 'https://example.test/halo/3/?from=fixture#fragment', name: '另一文件名' });
  let sha = commitFixture(colourDir);
  await assert.rejects(syncWritingLab({ ...options, checkouts: { ...options.checkouts, [colourFixtureSource.id]: { directory: colourDir, sha } } }), /Historical URL conflict/);
  await rm(join(colourDir, '04-fixture'), { recursive: true });
  await writeChapter(colourDir, { chapter: '04', url: 'https://zhuanlan.zhihu.com/p/16466051322', name: '人工系列中的历史文章' });
  sha = commitFixture(colourDir);
  await assert.rejects(syncWritingLab({ ...options, checkouts: { ...options.checkouts, [colourFixtureSource.id]: { directory: colourDir, sha } } }), /Historical URL conflict/);
  await rm(join(colourDir, '04-fixture'), { recursive: true });
  await writeChapter(colourDir, { chapter: '3', url: spectralUrl, name: '重复章节' });
  sha = commitFixture(colourDir);
  await assert.rejects(syncWritingLab({ ...options, checkouts: { ...options.checkouts, [colourFixtureSource.id]: { directory: colourDir, sha } } }), /Duplicate author route/);
}));

test('repeated basenames require precise references; relative links resolve only selected manuscripts in the same source', async () => setup(async ({ options, colourDir, outputRoot }) => {
  const body = '[[04-fixture/相同文件名]] and [next](../04-fixture/相同文件名.md#section).';
  await writeChapter(colourDir, { url: spectralUrl, body });
  await writeChapter(colourDir, { chapter: '04', title: 'Fourth synthetic chapter', body: '[[03-fixture/相同文件名]]\n\n## section\n\nFourth.' });
  const sync = async () => {
    const sha = commitFixture(colourDir);
    return syncWritingLab({ ...options, checkouts: { ...options.checkouts, [colourFixtureSource.id]: { directory: colourDir, sha } } });
  };
  await sync();
  const generated = await readFile(join(outputRoot, 'src/generated/writing-lab/articles/spectral-rendering.md'), 'utf8');
  assert.match(generated, /\[04-fixture\/相同文件名\]\(\/writing\/articles\/fixture-colour-4\/\)/);
  assert.match(generated, /\[next\]\(\/writing\/articles\/fixture-colour-4\/#section\)/);
  await writeChapter(colourDir, { url: spectralUrl, body: '[[相同文件名]]' });
  await assert.rejects(sync(), /Ambiguous wiki basename/);
  await writeChapter(colourDir, { url: spectralUrl, body });
  await writeChapter(colourDir, { chapter: '04', status: 'draft', body: 'Not selected.' });
  await assert.rejects(sync(), /Unselected relative manuscript link/);
}));
