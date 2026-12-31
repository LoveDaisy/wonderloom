import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import matter from 'gray-matter';
import { syncWritingLab } from '../../scripts/sync-writing-lab.mjs';
import { checkPublicationIdentities, migrationSnapshot } from '../../scripts/lib/writing-lab/publication-identities.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { contentSources } from '../../src/data/content-sources.ts';
import { commitFixture, createSource } from './fixtures.mjs';

const halo = manuscriptSources.find(source => source.id === 'ice-halos');
const calendar = manuscriptSources.find(source => source.id === 'calendar');

test('calendar discovers chapter 6 without registry edits and keeps historical chapter URLs strict', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-calendar-growth-'));
  try {
    const haloDir = join(root, 'halo'), directory = join(root, 'calendar'), outputRoot = join(root, 'site');
    const haloSha = await createSource(haloDir, halo, [{ body: 'Synthetic halo.' }]);
    await createSource(directory, calendar, Array.from({ length: 6 }, (_, index) => ({ chapter: String(index + 1).padStart(2, '0'), title: `Synthetic chapter ${index + 1}`, body: 'Synthetic calendar.', url: index < 5 ? contentSources.find(source => source.id === `calendar-${index + 1}`).url : undefined })));
    const path = join(directory, '06-fixture/相同文件名.md');
    const original = await readFile(path, 'utf8');
    await writeFile(path, matter.stringify(matter(original).content, { ...matter(original).data, summary: 'New chapter.', revised: '2026-12-24' }));
    const sync = () => syncWritingLab({ trustedSources: [halo, calendar], outputRoot, checkouts: { 'ice-halos': { directory: haloDir, sha: haloSha }, calendar: { directory, sha: commitFixture(directory) } } });
    const manifest = await sync();
    const article = manifest.articles.find(article => article.id === 'calendar-6');
    assert.equal(article.chapter, '6'); assert.equal(article.contentSourceId, 'calendar-6');
    assert.equal(article.firstPublished, undefined); assert.equal(article.historicalUrl, undefined);
    const generated = matter(await readFile(join(outputRoot, 'src/generated/writing-lab/articles/calendar-6.md'), 'utf8'));
    assert.equal(generated.data.revised, '2026-12-24'); assert(!Object.hasOwn(generated.data, 'firstPublished'));
    assert.deepEqual(manifest.articles.filter(article => article.manuscriptSourceId === 'calendar').map(article => article.id), [1, 2, 3, 4, 5, 6].map(chapter => `calendar-${chapter}`));
    const newChapter = await readFile(path, 'utf8');
    for (const fields of [{ routeId: 'wrong-route' }, { sourceId: 'wrong-source' }, { chapter: '7' }, { seriesId: 'wrong-series' }, { firstPublished: '' }, { revised: '2026-12' }, { summary: '' }]) {
      const parsed = matter(newChapter);
      await writeFile(path, matter.stringify(parsed.content, { ...parsed.data, ...fields }));
      await assert.rejects(sync(), /Manuscript .* mismatch|Invalid publication metadata/);
    }
    await writeFile(path, newChapter);
    const historical = join(directory, '01-fixture/相同文件名.md');
    const parsed = matter(await readFile(historical, 'utf8'));
    for (const url of [undefined, 'https://example.test/wrong-history']) {
      await writeFile(historical, matter.stringify(parsed.content, Object.fromEntries(Object.entries({ ...parsed.data, url }).filter(([, value]) => value !== undefined))));
      await assert.rejects(sync(), /Guide upgrade historical identity mismatch: calendar-1/);
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('Wonderloom-first standalone accepts omitted firstPublished and rejects present malformed metadata', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-new-publication-'));
  try {
    const haloDir = join(root, 'halo'), directory = join(root, 'notes'), outputRoot = join(root, 'site');
    const path = '03-fixture/相同文件名.md';
    const config = { id: 'fixture-notes', repository: 'https://example.test/notes', routePrefix: 'fixture-notes', frontmatterIdentity: true, standalone: { [path]: { routeId: 'new-article', sourceId: 'new-article' } } };
    const haloSha = await createSource(haloDir, halo, [{ body: 'Synthetic halo.' }]);
    await createSource(directory, config, [{ body: 'New synthetic article.' }]);
    const fields = { type: 'directors-cut', status: 'published', routeId: 'new-article', sourceId: 'new-article', summary: 'New article.', revised: '2026-12-24' };
    const sync = async (changes = {}) => {
      await writeFile(join(directory, path), matter.stringify('# New article\n\nSynthetic prose.', Object.fromEntries(Object.entries({ ...fields, ...changes }).filter(([, value]) => value !== undefined))));
      return syncWritingLab({ trustedSources: [halo, config], outputRoot, checkouts: { 'ice-halos': { directory: haloDir, sha: haloSha }, [config.id]: { directory, sha: commitFixture(directory) } } });
    };
    for (const firstPublished of [undefined, '2026', '2026-01', '2026-12']) {
      const article = (await sync({ firstPublished })).articles.find(article => article.id === 'new-article');
      assert.equal(article.firstPublished, firstPublished); assert.equal(article.revised, fields.revised);
      assert.equal(article.historicalUrl, undefined);
    }
    for (const firstPublished of ['', null, 2026, false, '2026-00', '2026-13', '2026-1', '2026-12-24', ' 2026']) await assert.rejects(sync({ firstPublished }), /Invalid publication metadata/);
    for (const revised of [undefined, '', null, 2026, '2026-12', '2026-1-01']) await assert.rejects(sync({ revised }), /Invalid publication metadata/);
    for (const summary of [undefined, '', ' ', null, 123]) await assert.rejects(sync({ summary }), /Invalid publication metadata/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('calendar publication gate admits growth but rejects missing baseline, duplicate chapters, wrong identities and missing pages', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-publication-growth-'));
  try {
    const baselineIds = {
      'ice-halos': ['halo-introduction', 'halo-1', 'halo-2', 'halo-3', 'halo-4', 'halo-5', 'halo-direct-integration', 'halo-7', 'halo-8', 'halo-8-1', 'halo-9', 'halo-9-1', 'halo-10'],
      folds: [1, 2, 3, 4].map(chapter => `folds-${chapter}`),
      calendar: [1, 2, 3, 4, 5].map(chapter => `calendar-${chapter}`),
      'writing-notes': ['camera-colour', 'color-space-basics', 'color-space-conversion', 'drawing-light', 'measure-latitude', 'mie-rainbow', 'mountains-1', 'spectral-rendering', 'white-balance'],
    };
    const haloChapters = ['0', '1', '2', '3', '4', '5', '6', '7', '8', '8.1', '9', '9.1', '10'];
    const articles = Object.entries(baselineIds).flatMap(([source, ids]) => ids.map((id, index) => ({ id, contentSourceId: id === 'halo-introduction' ? 'halo-0' : id === 'halo-direct-integration' ? 'halo-6' : id, manuscriptSourceId: source, chapter: source === 'ice-halos' ? haloChapters[index] : String(index + 1) })));
    const addition = { id: 'calendar-6', contentSourceId: 'calendar-6', manuscriptSourceId: 'calendar', chapter: '6' };
    for (const article of [...articles, addition]) {
      const dir = join(root, 'dist/writing/articles', article.id); await mkdir(dir, { recursive: true });
      await writeFile(join(dir, 'index.html'), '<article id="article-full">Synthetic.</article>');
    }
    for (const id of ['ice-halos', 'calendar', 'colour-space-spectral-rendering', 'mountains', 'folds']) {
      const dir = join(root, 'dist/writing', id); await mkdir(dir, { recursive: true });
      await writeFile(join(dir, 'index.html'), '<section id="chapters"><a href="/writing/articles/example/">Synthetic</a></section>');
    }
    const manifest = { sources: Object.entries({ ...migrationSnapshot, folds: 'e'.repeat(40) }).map(([id, sourceSha]) => ({ id, sourceSha })), articles };
    await checkPublicationIdentities(manifest, root);
    await assert.rejects(checkPublicationIdentities({ ...manifest, articles: [...articles, addition] }, root), /exactly 27/);
    const grown = { sources: manifest.sources.map(source => source.id === 'calendar' ? { ...source, sourceSha: 'f'.repeat(40) } : source), articles: [...articles, addition] };
    await checkPublicationIdentities(grown, root);
    for (const [items, error] of [
      [grown.articles.filter(article => article.id !== 'calendar-1'), /missing baseline calendar/],
      [[...grown.articles, addition], /duplicate calendar chapter/],
      [[...articles, { ...addition, id: 'calendar-wrong' }], /calendar chapter\/route mismatch/],
      [[...articles, { ...addition, contentSourceId: 'wrong-source' }], /calendar chapter\/source mismatch/],
    ]) await assert.rejects(checkPublicationIdentities({ ...grown, articles: items }, root), error);
    await writeFile(join(root, 'dist/writing/articles/calendar-6/index.html'), 'Guide only.');
    await assert.rejects(checkPublicationIdentities(grown, root), /missing full article page/);
    await rm(join(root, 'dist/writing/articles/calendar-6/index.html'));
    await assert.rejects(checkPublicationIdentities(grown, root), /ENOENT/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
