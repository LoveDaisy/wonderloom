import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import matter from 'gray-matter';
import { syncWritingLab } from '../../scripts/sync-writing-lab.mjs';
import { isPublishedManuscript } from '../../scripts/lib/writing-lab/publication.mjs';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { commitFixture, createSource, writeChapter } from './fixtures.mjs';

const vetoes = [
  { publish: false }, { migration_status: 'candidate-only' },
  { migration_candidate: true }, { authoritative: false },
  { publish: 'false' }, { authoritative: 'false' },
  { migration_candidate: 'true' }, { migration_status: 'in-progress' },
  { publish: null }, { authoritative: null }, { migration_candidate: null },
  { publish: false, migration_status: 'candidate-only', migration_candidate: true, authoritative: false },
];
const published = { type: 'directors-cut', status: 'published' };
test('publication authority never overrides a veto; legacy and explicit affirmative manuscripts remain eligible', () => {
  assert(isPublishedManuscript(published));
  assert(isPublishedManuscript({ ...published, publish: true, authoritative: true, migration_candidate: false }));
  for (const veto of vetoes) assert.equal(isPublishedManuscript({ ...published, ...veto }), false, JSON.stringify(veto));
  for (const change of [{ type: 'migration-candidate' }, { status: 'preview' }, { status: 'draft' }]) assert(!isPublishedManuscript({ ...published, ...change }));
});

async function files(root) {
  const result = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) result.push(...await files(path)); else result.push(path);
  }
  return result;
}

test('production skips forbidden prose AND unique assets, removes a previously generated candidate, and never reads excluded images', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-publication-veto-'));
  const source = join(root, 'source'), outputRoot = join(root, 'output');
  const halo = manuscriptSources[0];
  try {
    await createSource(source, halo, [{ chapter: '03', title: 'Eligible legacy chapter', body: 'Legacy publication.\n\n![eligible](img/test.svg)' }]);
    const rejected = [];
    for (const [index, veto] of vetoes.entries()) {
      const chapter = String(index + 4), marker = `FORBIDDEN-CANDIDATE-${index}`;
      const path = await writeChapter(source, { chapter, title: marker, name: marker, body: `${marker}\n\n![private](img/test.svg)`, imageColour: `#${String(index + 1).padStart(6, '0')}` });
      rejected.push({ path, veto, marker, image: await readFile(join(source, chapter + '-fixture/img/test.svg')) });
    }
    let sha = commitFixture(source);
    const sync = () => syncWritingLab({ sourceDirectory: source, expectedSha: sha, outputRoot, trustedSources: [halo] });
    assert.equal((await sync()).articles.length, 1 + vetoes.length, 'establish removable stale output');
    for (const record of rejected) {
      const parsed = matter(await readFile(join(source, record.path), 'utf8'));
      await writeFile(join(source, record.path), matter.stringify(parsed.content, { ...parsed.data, ...record.veto }));
    }
    // No image exists here: exclusion must precede media validation or copying.
    const unread = await writeChapter(source, { chapter: '99', title: 'FORBIDDEN-MISSING-ASSET', body: '![must not read](not-present.png)' });
    const parsed = matter(await readFile(join(source, unread), 'utf8'));
    await writeFile(join(source, unread), matter.stringify(parsed.content, { ...parsed.data, publish: false }));
    sha = commitFixture(source);
    const manifest = await sync();
    assert.deepEqual(manifest.articles.map(article => article.id), ['halo-3']);
    assert.equal(manifest.articles[0].resources.length, 1);
    const outputFiles = await files(outputRoot);
    assert.equal(outputFiles.filter(path => path.includes('writing-lab-assets')).length, 1);
    for (const path of outputFiles) {
      const bytes = await readFile(path);
      for (const record of rejected) {
        assert(!bytes.includes(Buffer.from(record.marker)), `forbidden prose in ${path}`);
        assert(!bytes.equals(record.image), `forbidden image in ${path}`);
      }
    }
    // An all-veto source must fail closed and remove every old output root.
    const legacy = manifest.articles[0];
    const original = matter(await readFile(join(source, legacy.sourcePath), 'utf8'));
    await writeFile(join(source, legacy.sourcePath), matter.stringify(original.content, { ...original.data, publish: false }));
    sha = commitFixture(source);
    await assert.rejects(sync(), /No published directors-cut/);
    assert.deepEqual(await readdir(join(outputRoot, 'src/generated')), []);
    assert.deepEqual(await readdir(join(outputRoot, 'public')), []);
  } finally { await rm(root, { recursive: true, force: true }); }
});
