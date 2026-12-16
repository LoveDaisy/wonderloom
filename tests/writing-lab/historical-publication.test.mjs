import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import matter from 'gray-matter';
import { digest, prepareHistoricalPublication, restoreHistoricalBody } from '../../scripts/prepare-historical-publication.mjs';
import { drillHistoricalPublication, verifyHistoricalPackages } from '../../scripts/drill-historical-publication.mjs';
import { isPublishedManuscript } from '../../scripts/lib/writing-lab/publication.mjs';
import { syncWritingLab } from '../../scripts/sync-writing-lab.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { commitFixture, createSource, fixtureGit } from './fixtures.mjs';

const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jD1sAAAAASUVORK5CYII=', 'base64');
async function setup(run) {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-history-'));
  try {
    const snapshots = join(root, 'snapshots'); await mkdir(join(snapshots, 'articles'), { recursive: true }); await mkdir(join(snapshots, 'images'));
    const raw = '---\ntype: zhihu-article\nzhihu_id: "123"\nurl: https://zhuanlan.zhihu.com/p/123\ntitle: 合成公开快照\nupdated: 2022-01-01 12:00\n---\n\n# 合成公开快照\n\n保持原字节。\n\n$$x=1$$\n\n![](../images/one.jpg)\n\n![](../images/two.jpg)\n';
    await writeFile(join(snapshots, 'articles/snapshot.md'), raw);
    for (const name of ['one', 'two']) await writeFile(join(snapshots, 'images', `${name}.jpg`), png);
    const recipe = { version: 1, articles: [{ id: '123', routeId: 'synthetic', snapshot: 'articles/snapshot.md', snapshotSha256: digest(Buffer.from(raw)), package: 'synthetic-history', output: 'synthetic.md', figures: ['one', 'two'].map((name, i) => ({ number: i + 1, snapshotPath: `../images/${name}.jpg`, sha256: digest(png), bytes: png.length, include: i === 0, outputName: `${name}.png`, evidence: { source: 'https://example.test/rights', basis: 'Synthetic fixture, not a research image' }, credit: i === 0 ? 'Synthetic credit' : undefined, reason: i === 1 ? 'Synthetic exclusion' : undefined })) }] };
    await run({ root, snapshots, recipe, raw });
  } finally { await rm(root, { recursive: true, force: true }); }
}
test('historical export restores every snapshot byte; only approved image and article are deliverable', () => setup(async ({ root, snapshots, recipe, raw }) => {
  const output = join(root, 'export');
  const audit = await prepareHistoricalPublication({ recipe, snapshots, output });
  const article = audit.articles[0], text = await readFile(join(output, article.output), 'utf8');
  assert.match(text, /type: "historical-publication"/); assert(!text.includes('directors-cut'));
  assert.match(text, /第 2 图/); assert(text.includes('Synthetic credit'));
  assert.equal(article.originalHeader + restoreHistoricalBody(matter(text).content, article.edits), raw);
  assert.equal(article.restoredSha256, recipe.articles[0].snapshotSha256);
  assert.deepEqual(audit.files.map(file => file.path).sort(), ['packages/synthetic-history/img/one.png', 'packages/synthetic-history/synthetic.md']);
  recipe.articles[0].outputSha256 = digest(Buffer.from(text));
  assert.equal(await verifyHistoricalPackages(join(output, 'packages'), recipe), 2);
  await writeFile(join(output, 'packages/synthetic-history/private.txt'), 'FORBIDDEN');
  await assert.rejects(verifyHistoricalPackages(join(output, 'packages'), recipe), /allowlist differs/);
  await assert.rejects(prepareHistoricalPublication({ recipe, snapshots, output }), /EEXIST/);
}));
test('changed snapshots, images, symlinks, and candidates fail closed; no COMPLETE credential', () => setup(async ({ root, snapshots, recipe, raw }) => {
  const run = (suffix, r = recipe) => prepareHistoricalPublication({ recipe: r, snapshots, output: join(root, suffix) });
  const forbidden = new URL('../../public/must-not-create-publication-audit', import.meta.url).pathname;
  await assert.rejects(prepareHistoricalPublication({ recipe, snapshots, output: forbidden }), /outside the delivery tree/);
  await assert.rejects(drillHistoricalPublication({ output: forbidden }), /outside the delivery tree/);
  const escaping = structuredClone(recipe); escaping.articles[0].output = '../escape.md';
  await assert.rejects(run('escape', escaping), /Unsafe publication output/);
  await writeFile(join(snapshots, 'articles/snapshot.md'), raw + 'private addition');
  await assert.rejects(run('changed'), /snapshot changed/);
  await writeFile(join(snapshots, 'articles/snapshot.md'), raw);
  await writeFile(join(snapshots, 'images/one.jpg'), 'NOT AN IMAGE');
  await assert.rejects(run('image'), /image changed/);
  await rm(join(snapshots, 'images/one.jpg')); await symlink(join(snapshots, 'images/two.jpg'), join(snapshots, 'images/one.jpg'));
  await assert.rejects(run('symlink'), /Unsafe input/);
  const candidate = raw.replace('type: zhihu-article', 'type: directors-cut\npublish: false');
  await writeFile(join(snapshots, 'articles/snapshot.md'), candidate);
  const r = structuredClone(recipe); r.articles[0].snapshotSha256 = digest(Buffer.from(candidate));
  await assert.rejects(run('candidate', r), /Only frozen public/);
  for (const name of ['changed', 'image', 'symlink', 'candidate']) assert(!(await readdir(join(root, name))).includes('COMPLETE.json'));
}));
test('export rejects a distributed PNG mislabeled as JPG before writing that asset', () => setup(async ({ root, snapshots, recipe }) => {
  recipe.articles[0].figures[0].outputName = 'one.jpg';
  const output = join(root, 'mislabeled');
  await assert.rejects(prepareHistoricalPublication({ recipe, snapshots, output }), /123 F1: output extension must match detected png image encoding/);
  assert.deepEqual(await readdir(output), [], 'mislabeled bytes or success credential were written');
}));
test('aligned public equations change delimiters only, and withheld articles never enter packages', () => setup(async ({ root, snapshots, recipe, raw }) => {
  const original = raw.replace('保持原字节。', '$\\begin{aligned} a &= b \\\\ c &= d \\end{aligned} \\\\$紧接正文。');
  await writeFile(join(snapshots, 'articles/snapshot.md'), original);
  recipe.articles[0].snapshotSha256 = digest(Buffer.from(original));
  recipe.articles[0].package = null; recipe.articles[0].withheldReason = 'Missing essential figures';
  const output = join(root, 'withheld'); const audit = await prepareHistoricalPublication({ recipe, snapshots, output });
  assert.equal(audit.files.length, 0); assert.equal(audit.articles[0].edits.length, 1);
  assert.equal(audit.articles[0].restoredSha256, recipe.articles[0].snapshotSha256);
  await assert.rejects(readFile(join(output, 'packages/synthetic-history/synthetic.md')));
}));
test('empty sources identify the source and actual published or preview edition', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-empty-edition-'));
  const halo = manuscriptSources.find(source => source.id === 'ice-halos');
  try {
    const haloDir = join(root, 'halo'), empty = join(root, 'empty');
    const haloSha = await createSource(haloDir, halo, [{}]);
    const emptySha = await createSource(empty, { repository: 'https://example.test/empty' }, [{ status: 'draft' }]);
    for (const fields of [{}, { publicationKind: 'historical-publication' }, { localOnly: true }]) {
      const config = { id: 'empty-source', routePrefix: 'empty-source', seriesId: 'empty-series', ...(fields.localOnly ? {} : { repository: 'https://example.test/empty' }), ...fields };
      const outputRoot = join(root, fields.localOnly ? 'preview' : fields.publicationKind ?? 'directors');
      if (fields.localOnly) { await mkdir(outputRoot); await writeFile(join(outputRoot, '.wonderloom-local-preview'), 'local-only\n'); }
      const kind = fields.localOnly ? 'preview directors-cut' : `published ${fields.publicationKind ?? 'directors-cut'}`;
      await assert.rejects(syncWritingLab({ trustedSources: [halo, config], outputRoot, localPreview: Boolean(fields.localOnly), checkouts: { [halo.id]: { directory: haloDir, sha: haloSha }, [config.id]: { directory: empty, sha: emptySha } } }), { message: `No ${kind} manuscripts: empty-source` });
      await assert.rejects(readFile(join(outputRoot, 'src/generated/writing-lab/manifest.json')), { code: 'ENOENT' });
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});
test('historical identity is source-opt-in and every production veto still wins', async () => {
  const historical = { type: 'historical-publication', status: 'published' };
  assert(!isPublishedManuscript(historical));
  assert(isPublishedManuscript(historical, 'historical-publication'));
  assert(!isPublishedManuscript({ type: 'directors-cut', status: 'published' }, 'historical-publication'));
  for (const veto of [{ publish: false }, { authoritative: false }, { migration_candidate: true }, { migration_status: 'candidate-only' }, { publish: 'true' }, { authoritative: null }, { migration_candidate: 'false' }]) assert(!isPublishedManuscript({ ...historical, ...veto }, 'historical-publication'));
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-history-sync-'));
  const halo = manuscriptSources.find(source => source.id === 'ice-halos');
  const source = { id: 'synthetic-history', repository: 'https://example.test/history', routePrefix: 'synthetic-history', publicationKind: 'historical-publication', standalone: { 'article.md': { routeId: 'synthetic-history' } } };
  try {
    const haloDir = join(root, 'halo'), history = join(root, 'history');
    const haloSha = await createSource(haloDir, halo, [{}]);
    await createSource(history, { ...source, standalone: undefined, seriesId: 'synthetic' }, [{ status: 'draft' }]);
    await writeFile(join(history, 'article.md'), `---\ntype: historical-publication\nstatus: published\nsnapshotDigest: ${'a'.repeat(64)}\nhistoricalUpdated: "2022-01-01 12:00"\nurl: https://zhuanlan.zhihu.com/p/123\n---\n# Historical\n\n[original omitted image](https://zhuanlan.zhihu.com/p/123)\n\n## Next\n\nBody.\n`);
    let sha = commitFixture(history);
    const options = () => ({ trustedSources: [halo, source], outputRoot: join(root, 'output'), checkouts: { [halo.id]: { directory: haloDir, sha: haloSha }, [source.id]: { directory: history, sha } } });
    source.sectionNotes = { 'synthetic-history': [{ afterSection: 'Next', paragraphs: ['A separate site note.'], href: '/writing/', label: 'Index' }] };
    const manifest = await syncWritingLab(options());
    assert.equal(manifest.articles[1].publicationKind, 'historical-publication');
    const generated = await readFile(join(root, 'output/src/generated/writing-lab/articles/synthetic-history.md'), 'utf8');
    assert(generated.includes('[original omitted image](https://zhuanlan.zhihu.com/p/123)'));
    assert(generated.includes('本站旁注') && generated.includes('A separate site note.'));
    const frozen = await readFile(join(history, 'article.md'), 'utf8');
    await writeFile(join(history, 'article.md'), frozen.replace(/^snapshotDigest:.*\n/m, ''));
    sha = commitFixture(history);
    await assert.rejects(syncWritingLab(options()), /lacks frozen snapshot provenance/);
    await writeFile(join(history, 'article.md'), frozen.replace('status: published', 'status: published\npublish: false'));
    sha = commitFixture(history);
    await assert.rejects(syncWritingLab(options()), /Missing standalone manuscript: synthetic-history \(published historical-publication\)/);
    assert.equal(fixtureGit(history, ['status', '--porcelain']), '');
  } finally { await rm(root, { recursive: true, force: true }); }
});
