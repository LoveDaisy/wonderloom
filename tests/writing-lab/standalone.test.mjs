import sharp from 'sharp';
import assert from 'node:assert/strict';
import test from 'node:test';
import { access, cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { tmpdir } from 'node:os';
import { syncWritingLab } from '../../scripts/sync-writing-lab.mjs';
import { insertSectionNotes } from '../../scripts/lib/writing-lab/section-notes.mjs';
import { isManuscriptSourceUrl } from '../../src/data/manuscript-source-link.ts';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { contentSources } from '../../src/data/content-sources.ts';
import { commitFixture, createSource, writeChapter } from './fixtures.mjs';

const halo = manuscriptSources.find(source => source.id === 'ice-halos');
const standalone = {
  id: 'fixture-single', repository: 'https://example.test/standalone', routePrefix: 'fixture-single',
  standalone: { '03-fixture/相同文件名.md': { routeId: 'fixture-single' } },
};
async function setup(run) {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-standalone-'));
  try {
    const haloDir = join(root, 'halo'), singleDir = join(root, 'single'), outputRoot = join(root, 'site');
    const haloSha = await createSource(haloDir, halo, [{ url: 'https://example.test/halo', body: '合成冰晕。[[Halo Notes]]。' }]);
    const sha = await createSource(singleDir, standalone, [{ url: 'https://example.test/single', body: '合成单篇。[[相同文件名]]。[[Halo Notes]]。\n\n![合成像素](img/test.svg)\n' }]);
    const options = { trustedSources: [halo, standalone], outputRoot, checkouts: { [halo.id]: { directory: haloDir, sha: haloSha }, [standalone.id]: { directory: singleDir, sha } } };
    await run({ root, singleDir, outputRoot, options });
  } finally { await rm(root, { recursive: true, force: true }); }
}

test('published standalone is path-scoped, needs neither series nor chapter, and keeps original identity', async () => setup(async ({ options, outputRoot }) => {
  const manifest = await syncWritingLab(options);
  const article = manifest.articles.find(article => article.id === 'fixture-single');
  assert.equal(article.chapter, undefined); assert.equal(article.seriesId, undefined);
  assert.equal(article.contentSourceId, 'fixture-single');
  assert.equal(article.historicalUrl, 'https://example.test/single');
  assert.match(article.sourceUrl, /\/blob\/[a-f0-9]{40}\/03-fixture\//);
  const text = await readFile(join(outputRoot, 'src/generated/writing-lab/articles/fixture-single.md'), 'utf8');
  assert.match(text, /\[相同文件名\]\(\/writing\/articles\/fixture-single\/\)/);
  assert.match(text, /\[Halo Notes\]\(\/writing\/ice-halos\/\)/, 'explicit series aliases are intentionally global');
  assert(!text.includes('seriesId:') && !text.includes('chapter:'));
}));

test('standalone declarations and primary source fail closed, clearing stale output', async () => setup(async ({ options, singleDir, outputRoot }) => {
  for (const sources of [[standalone], [], [halo, { ...standalone, aliases: ['Invented series'] }], [halo, { ...standalone, standalone: { 'absent.md': { routeId: 'fixture-single' } } }]]) {
    await syncWritingLab(options);
    await assert.rejects(syncWritingLab({ ...options, trustedSources: sources }), /Missing primary|Standalone sources|Unregistered standalone|Missing standalone/);
    await assert.rejects(access(join(outputRoot, 'src/generated/writing-lab')));
    await assert.rejects(access(join(outputRoot, 'public/writing-lab-assets')));
    await assert.rejects(access(join(outputRoot, 'public/writing-lab')));
  }
  await writeChapter(singleDir, { chapter: '04', url: 'https://example.test/another' });
  const sha = commitFixture(singleDir);
  await assert.rejects(syncWritingLab({ ...options, checkouts: { ...options.checkouts, [standalone.id]: { directory: singleDir, sha } } }), /Unregistered standalone/);
}));

test('registered writing-notes requires every published directors-cut and clears stale snapshots on missing admission', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-required-manuscript-'));
  try {
    // Exercise the real admission allowlist with synthetic prose/Git histories.
    // Image-bound editorial tools have their own real-byte publication tests.
    const source = { ...manuscriptSources.find(source => source.id === 'writing-notes'), readerArticles: undefined };
    const directory = join(root, 'writing-notes'), haloDir = join(root, 'halo'), outputRoot = join(root, 'site');
    const haloSha = await createSource(haloDir, halo, [{}]);
    await createSource(directory, source, [{ status: 'draft' }]);
    const manuscripts = new Map();
    for (const [path, entry] of Object.entries(source.standalone)) {
      const { guideSourceId, ...identity } = entry;
      const fields = { type: 'directors-cut', status: 'published', ...identity, summary: 'Synthetic summary.', revised: '2026-12-31', ...(guideSourceId ? { url: contentSources.find(record => record.id === guideSourceId).url } : {}) };
      const sections = (source.sectionExperiments?.[entry.routeId] ?? []).map(section => `## ${section.heading}\n\nSynthetic section.\n`).join('\n');
      const text = `---\n${Object.entries(fields).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n# Synthetic ${entry.routeId}\n\n${sections}`;
      manuscripts.set(path, text);
      await mkdir(dirname(join(directory, path)), { recursive: true });
      await writeFile(join(directory, path), text);
    }
    const sync = () => syncWritingLab({ trustedSources: [halo, source], outputRoot, checkouts: { [halo.id]: { directory: haloDir, sha: haloSha }, [source.id]: { directory, sha: commitFixture(directory) } } });
    const target = Object.keys(source.standalone).find(path => source.standalone[path].routeId === 'mountains-2');
    assert(target, 'regression must exercise a newly admitted mountain manuscript');
    const original = manuscripts.get(target);
    const assertComplete = async () => {
      const manifest = await sync();
      assert.deepEqual(manifest.articles.filter(article => article.manuscriptSourceId === source.id).map(article => article.id).sort(), Object.values(source.standalone).map(entry => entry.routeId).sort());
      await access(join(outputRoot, 'src/generated/writing-lab/manifest.json'));
      await access(join(outputRoot, 'public/writing-lab/source.json'));
    };
    for (const replacement of [null, original.replace('"published"', '"draft"'), original.replace('"directors-cut"', '"note"'), original.replace('status: "published"', 'status: "published"\npublish: false')]) {
      await assertComplete();
      if (replacement === null) await rm(join(directory, target));
      else await writeFile(join(directory, target), replacement);
      await assert.rejects(sync(), { message: 'Missing standalone manuscript: writing-notes (published directors-cut)' });
      for (const path of ['src/generated/writing-lab', 'public/writing-lab-assets', 'public/writing-lab']) {
        await assert.rejects(access(join(outputRoot, path)), { code: 'ENOENT' });
        await assert.rejects(access(join(outputRoot, `${path}.staging`)), { code: 'ENOENT' });
      }
      await writeFile(join(directory, target), original);
    }
    await assertComplete();
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('independent site provenance checker rejects removal of the primary even when registry and manifests agree', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-primary-check-'));
  try {
    for (const path of ['scripts/lib/writing-lab', 'src/data', 'src/lib', 'src/generated/writing-lab', 'dist/writing-lab']) await mkdir(join(root, path), { recursive: true });
    await cp(new URL('../../scripts/check-writing-lab.mjs', import.meta.url), join(root, 'scripts/check-writing-lab.mjs'));
    await cp(new URL('../../scripts/lib/writing-lab', import.meta.url), join(root, 'scripts/lib/writing-lab'), { recursive: true });
    await cp(new URL('../../src/lib/reading-images.mjs', import.meta.url), join(root, 'src/lib/reading-images.mjs'));
    await symlink(new URL('../../node_modules', import.meta.url).pathname, join(root, 'node_modules'), 'dir');
    await writeFile(join(root, 'src/data/manuscript-sources.ts'), 'export const manuscriptSources = [];\n');
    await writeFile(join(root, 'package.json'), '{"type":"module"}\n');
    await writeFile(join(root, 'src/generated/writing-lab/manifest.json'), JSON.stringify({ sources: [], articles: [] }));
    await writeFile(join(root, 'dist/writing-lab/source.json'), JSON.stringify({ sources: [], articleCount: 0, resourceCount: 0 }));
    const result = spawnSync(process.execPath, [join(root, 'scripts/check-writing-lab.mjs')], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /missing primary manuscript source: ice-halos/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('new-source filenames follow detected bytes, not misleading extensions', async () => setup(async ({ options, singleDir }) => {
  // A synthetic one-pixel PNG, not a scientific or third-party figure.
  const pixel = await sharp({ create: { width: 1, height: 1, channels: 4, background: '#fff' } }).png().toBuffer();
  await writeFile(join(singleDir, '03-fixture/img/test.svg'), pixel);
  const sha = commitFixture(singleDir);
  const manifest = await syncWritingLab({ ...options, checkouts: { ...options.checkouts, [standalone.id]: { directory: singleDir, sha } } });
  const resource = manifest.articles.find(article => article.id === 'fixture-single').resources[0];
  assert.equal(resource.type, 'png'); assert.match(resource.original, /\.png$/);
}));

test('private sources require explicit preview API and isolated marker; preview status is never published', async () => setup(async ({ options, singleDir, outputRoot }) => {
  const local = { ...standalone, repository: undefined, localOnly: true };
  await assert.rejects(syncWritingLab({ ...options, trustedSources: [halo, local] }), /Local-only sources require/);
  await assert.rejects(syncWritingLab({ ...options, localPreview: true }), /ENOENT|Preview requires/);
  await mkdir(outputRoot, { recursive: true });
  await writeFile(join(outputRoot, '.wonderloom-local-preview'), 'local-only\n');
  await writeChapter(singleDir, { status: 'preview', url: 'https://example.test/single', body: '仅用于预览。' });
  const sha = commitFixture(singleDir), checkouts = { ...options.checkouts, [standalone.id]: { directory: singleDir, sha } };
  await assert.rejects(syncWritingLab({ ...options, checkouts }), /Missing standalone|No published/);
  const manifest = await syncWritingLab({ ...options, checkouts, trustedSources: [halo, local], localPreview: true });
  const article = manifest.articles.find(article => article.id === 'fixture-single');
  assert.equal(article.localOnly, true);
  assert.equal(manifest.sources[1].sourceRepository, undefined, 'do not invent a public repository');
  assert.match(article.sourceUrl, /^\/writing-lab\/preview-sources\//);
  assert((await readFile(join(outputRoot, 'public', article.sourceUrl), 'utf8')).includes('status: preview'));
}));

test('source URL boundary separates HTTPS provenance from narrow local-preview traces', () => {
  const privateUrl = `/writing-lab/preview-sources/fixture/${'a'.repeat(64)}.txt`;
  assert(isManuscriptSourceUrl('https://example.test/blob/abc/file.md'));
  assert(!isManuscriptSourceUrl(privateUrl)); assert(isManuscriptSourceUrl(privateUrl, true));
  for (const bad of ['http://example.test', 'javascript:alert(1)', '//example.test', '/Users/private.md', '/writing-lab/preview-sources/../file.txt', 'https://u:p@example.test']) {
    assert(!isManuscriptSourceUrl(bad)); assert(!isManuscriptSourceUrl(bad, true));
  }
});

test('site notes follow exact section boundaries and remain separate from author text', () => {
  const source = '## 蓝天\n\n正文 $x^2$。\n\n## 彩虹\n\n彩虹正文。\n';
  const note = { afterSection: '蓝天', paragraphs: ['本站解释，不冒充原文。'], href: '/projects/cerulea/#ladder-title', label: '看分子图版' };
  const result = insertSectionNotes(source, [note]);
  assert(result.indexOf('正文 $x^2$') < result.indexOf('<aside'));
  assert(result.indexOf('</aside>') < result.indexOf('## 彩虹'));
  assert.match(result, /aria-label="本站旁注"/);
  assert.throws(() => insertSectionNotes(source, [{ ...note, afterSection: '不存在' }]), /exactly one section/);
  assert.throws(() => insertSectionNotes(source, [{ ...note, href: '//evil.test' }]), /site-relative/);
});

test('shared collection verifies frontmatter identity, metadata and historical upgrades without local shells', async () => setup(async ({ options, singleDir, outputRoot }) => {
  const path = '03-fixture/相同文件名.md';
  const entry = { routeId: 'spectral-rendering', sourceId: 'spectral-rendering', guideSourceId: 'spectral-rendering', seriesId: 'colour-space-spectral-rendering', chapter: '3' };
  const config = { ...standalone, frontmatterIdentity: true, standalone: { [path]: entry } };
  const fields = { type: 'directors-cut', status: 'published', routeId: entry.routeId, sourceId: entry.sourceId, seriesId: entry.seriesId, chapter: entry.chapter, summary: 'Explicit summary', firstPublished: '2016-12', revised: '2026-12-17', url: 'https://zhuanlan.zhihu.com/p/24312022' };
  const sync = async (changes = {}, registry = config) => {
    await writeFile(join(singleDir, path), `---\n${Object.entries({ ...fields, ...changes }).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n')}\n---\n# Shared article\n\n## Section\n\n![alt](img/test.svg)\n*[Credit **author**](https://example.test/credit) and [large](img/test.svg)*\n`);
    const sha = commitFixture(singleDir);
    return syncWritingLab({ ...options, trustedSources: [halo, registry], checkouts: { ...options.checkouts, [standalone.id]: { directory: singleDir, sha } } });
  };
  const article = (await sync()).articles.find(article => article.id === entry.routeId);
  for (const key of ['summary', 'firstPublished', 'revised', 'seriesId', 'chapter']) assert.equal(article[key], fields[key]);
  const generated = await readFile(join(outputRoot, 'src/generated/writing-lab/articles/spectral-rendering.md'), 'utf8');
  assert.match(generated, /<figure><a href="\/writing-lab-assets\/fixture-single\/original\//);
  assert.match(generated, /<figcaption><a href="https:\/\/example.test\/credit">Credit <strong>author<\/strong><\/a>/);
  for (const changes of [{ routeId: 'other' }, { sourceId: 'other' }, { seriesId: undefined }, { chapter: '4' }, { summary: undefined }, { revised: undefined }, { firstPublished: '2016-13' }, { url: 'https://example.test/wrong' }, { status: 'draft' }, { publish: false }, { authoritative: false }, { migration_candidate: true }, { migration_status: 'done' }]) {
    await assert.rejects(sync(changes), /mismatch|metadata|Missing standalone/, JSON.stringify(changes));
    await assert.rejects(access(join(outputRoot, 'src/generated/writing-lab')));
  }
  await assert.rejects(sync({}, { ...config, standalone: { [path]: { ...entry, guideSourceId: undefined } } }), /Unapproved guide/);
}));
