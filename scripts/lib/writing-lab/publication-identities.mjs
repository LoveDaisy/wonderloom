import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { manuscriptIdentity } from '../../../src/data/article-identities.ts';
import { manuscriptSources } from '../../../src/data/manuscript-sources.ts';

export const migrationSnapshot = { 'ice-halos': '3189fdba3b0387564ead4c0a8bc6db9df6f97d6c', calendar: 'ba6b9523045c2a88857e41211837eb7b4914b196', 'writing-notes': 'cab61dde06c9bc3da503f80423f3be4005c5ab42' };

// Production baseline membership stays mandatory; chapter feeds may grow beyond the migration snapshot.
export async function checkPublicationIdentities(manifest, root) {
  const expected = {
    'ice-halos': ['halo-introduction', 'halo-1', 'halo-2', 'halo-3', 'halo-4', 'halo-5', 'halo-direct-integration', 'halo-7', 'halo-8', 'halo-8-1', 'halo-9', 'halo-9-1', 'halo-10'],
    folds: ['folds-1', 'folds-2', 'folds-3', 'folds-4'],
    calendar: ['calendar-1', 'calendar-2', 'calendar-3', 'calendar-4', 'calendar-5'],
    'writing-notes': ['camera-colour', 'color-space-basics', 'color-space-conversion', 'drawing-light', 'measure-latitude', 'mie-rainbow', 'mountains-1', 'spectral-rendering', 'white-balance'],
  };
  const frozenMigration = Object.entries(migrationSnapshot).every(([id, sha]) => manifest.sources.some(source => source.id === id && source.sourceSha === sha));
  // Freeze the original migration independently of the current mountain candidate.
  if (frozenMigration) assert.equal(manifest.articles.filter(article => Object.hasOwn(migrationSnapshot, article.manuscriptSourceId)).length, 27, 'fixed migration snapshot must contain exactly 27 articles');
  if (manifest.sources.find(source => source.id === 'writing-notes')?.sourceSha !== migrationSnapshot['writing-notes']) expected['writing-notes'].push('mountains-2', 'mountains-3', 'mountains-4');
  assert.deepEqual(manifest.sources.map(source => source.id).sort(), Object.keys(expected).sort());
  for (const [source, ids] of Object.entries(expected)) {
    const actual = manifest.articles.filter(article => article.manuscriptSourceId === source);
    if (!['ice-halos', 'calendar', 'folds'].includes(source)) assert.deepEqual(actual.map(article => article.id).sort(), ids.sort());
    else {
      for (const id of ids) assert(actual.some(article => article.id === id), `missing baseline ${source} article: ${id}`);
      assert.equal(new Set(actual.map(article => article.chapter)).size, actual.length, `duplicate ${source} chapter`);
      const config = manuscriptSources.find(config => config.id === source);
      for (const article of actual) {
        const identity = manuscriptIdentity(config, article.chapter);
        assert.equal(article.id, identity.id, `${source} chapter/route mismatch`);
        assert.equal(article.contentSourceId, identity.contentSourceId, `${source} chapter/source mismatch`);
        const html = await readFile(join(root, 'dist/writing/articles', article.id, 'index.html'), 'utf8');
        assert(html.includes('id="article-full"'), `${article.id}: missing full article page`);
      }
    }
  }
  for (const id of ['ice-halos', 'calendar', 'colour-space-spectral-rendering', 'mountains', 'folds']) {
    const html = await readFile(join(root, 'dist/writing', id, 'index.html'), 'utf8');
    assert(html.includes('id="chapters"') && html.includes('/writing/articles/'));
  }
}
