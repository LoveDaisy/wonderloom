import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import matter from 'gray-matter';
import { previewManuscripts } from '../../scripts/preview-manuscripts.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { contentSources } from '../../src/data/content-sources.ts';
import { commitFixture, createSource, fixtureGit } from './fixtures.mjs';

test('explicit private selection previews vetoed candidates as an ordered series, preserving guide identities and fixed input blobs', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-preview-series-'));
  try {
    const input = join(root, 'input'), halo = join(root, 'halo');
    const haloSha = await createSource(halo, manuscriptSources[0], [{ chapter: '03', body: 'Synthetic halo.' }]);
    const routes = ['color-space-basics', 'color-space-conversion', 'spectral-rendering'];
    await createSource(input, { repository: 'https://example.test/private-candidates' }, routes.map((route, index) => ({ chapter: String(index + 1).padStart(2, '0'), title: `Synthetic ${index + 1}`, name: route, url: contentSources.find(source => source.id === route).url, body: `Frozen synthetic ${index + 1}.` })));
    const documents = [];
    for (const [index, route] of routes.entries()) {
      const chapter = String(index + 1);
      const oldPath = `${chapter.padStart(2, '0')}-fixture/${route}.md`;
      const path = `${chapter.padStart(2, '0')}-fixture/published-candidate.md`;
      const parsed = matter(await readFile(join(input, oldPath), 'utf8'));
      await rm(join(input, oldPath));
      await writeFile(join(input, path), matter.stringify(parsed.content, { ...parsed.data, publish: false, authoritative: false, migration_candidate: true, migration_status: 'candidate-only' }));
      documents.push({ chapter, path, routeId: route, sourceId: route, guideSourceId: route });
    }
    const revision = commitFixture(input);
    // In-progress working prose is deliberately not the selected commit.
    await writeFile(join(input, documents[0].path), '# UNFINISHED WORKING COPY');
    const result = await previewManuscripts({ checkouts: { 'ice-halos': { directory: halo, sha: haloSha } }, sources: [{ id: 'fixture-preview-series', directory: input, revision, series: { id: 'fixture-colour-series', title: 'Synthetic series', question: 'Synthetic?', summary: 'Synthetic.', topic: 'Synthetic', media: 'spectrum', readingNote: 'Synthetic only.' }, documents }] }, join(root, 'preview'), { verify: false, registeredSources: [manuscriptSources[0]] });
    const articles = result.manifest.articles.filter(article => article.localOnly);
    assert.deepEqual(articles.map(article => [article.id, article.contentSourceId, article.guideSourceId, article.chapter, article.seriesId]), routes.map((route, index) => [route, route, route, String(index + 1), 'fixture-colour-series']));
    for (const [index, article] of articles.entries()) {
      assert.match(await readFile(join(result.site, 'src/generated/writing-lab/articles', `${article.id}.md`), 'utf8'), new RegExp(`Frozen synthetic ${index + 1}`));
      assert.equal(result.evidence.inputs[index].revision, revision);
      const original = matter(await readFile(join(result.root, 'original-inputs/fixture-preview-series', documents[index].path), 'utf8'));
      assert.equal(original.data.publish, false, 'original veto evidence must not be erased');
    }
    assert.equal(matter(await readFile(join(result.site, 'src/content/series/fixture-colour-series.md'), 'utf8')).data.authorFeed, true);
    assert.match(await readFile(join(result.root, 'OPEN.md'), 'utf8'), /127\.0\.0\.1:4327\/writing\/articles\/color-space-basics\//);
    assert.equal(fixtureGit(input, ['rev-parse', 'HEAD']), revision);
    assert.equal(await readFile(join(input, documents[0].path), 'utf8'), '# UNFINISHED WORKING COPY');
  } finally { await rm(root, { recursive: true, force: true }); }
});
