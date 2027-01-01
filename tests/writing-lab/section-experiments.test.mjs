import assert from 'node:assert/strict';
import test from 'node:test';
import { createMarkdownProcessor } from '@astrojs/markdown-remark';
import { insertSectionExperiments, remarkSectionAnchors } from '../../scripts/lib/writing-lab/section-experiments.mjs';

const prose = '## Exact heading\n\nAuthor **emphasis** and $x$.\n\n## Next heading\n\nEnd.\n';
const section = { heading: 'Exact heading', id: 'stable-section', conditions: 'Finite sampled viewpoints & a specific DSM.', links: [{ label: 'Try it', url: 'https://example.test/?mode=eyes' }] };

test('site experiments append at the section boundary and leave author prose intact', () => {
  const result = insertSectionExperiments(prose, [section]);
  assert(result.includes('Author **emphasis** and $x$.'));
  assert(result.indexOf('<aside') > result.indexOf('Author **emphasis**'));
  assert(result.indexOf('</aside>') < result.indexOf('## Next heading'));
  assert(result.includes('viewpoints &amp; a specific DSM.'));
  assert.equal(insertSectionExperiments(prose), prose);
});

test('renamed/ambiguous headings, duplicate identities, unsafe links or missing conditions fail closed', () => {
  for (const [body, sections, error] of [
    [prose, [{ ...section, heading: 'Renamed' }], /exactly one section/],
    [prose + prose, [section], /exactly one section/],
    [prose, [section, section], /duplicate/],
    [prose, [{ ...section, id: 'bad" id' }], /identity/],
    [prose, [{ ...section, conditions: ' ' }], /conditions/],
    [prose, [{ ...section, links: [] }], /conditions/],
    ...['javascript:alert(1)', 'http://example.test', 'https://user:password@example.test'].map(url => [prose, [{ ...section, links: [{ label: 'bad', url }] }], /HTTPS/]),
  ]) assert.throws(() => insertSectionExperiments(body, sections), error);
});

test('explicit headings and Astro TOCs use the same stable IDs; absent targets fail', async () => {
  const processor = await createMarkdownProcessor({ remarkPlugins: [remarkSectionAnchors], smartypants: false });
  const result = await processor.render(prose, { frontmatter: { sectionAnchors: [section] } });
  assert(result.code.includes('<h2 id="stable-section">Exact heading</h2>'));
  assert.equal(result.metadata.headings[0].slug, 'stable-section');
  await assert.rejects(processor.render(prose, { frontmatter: { sectionAnchors: [{ ...section, heading: 'Absent' }] } }), /absent/);
});

test('an experiment heading mismatch invalidates the whole generated snapshot', async () => {
  const { mkdtemp, rm, access } = await import('node:fs/promises');
  const { tmpdir } = await import('node:os');
  const { join } = await import('node:path');
  const { syncWritingLab } = await import('../../scripts/sync-writing-lab.mjs');
  const { manuscriptSources } = await import('../../src/data/manuscript-sources.ts');
  const { createSource } = await import('./fixtures.mjs');
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-section-failure-'));
  try {
    const source = { ...manuscriptSources.find(source => source.id === 'ice-halos'), sectionExperiments: { 'halo-3': [section] } };
    const directory = join(root, 'source'), outputRoot = join(root, 'site');
    const sha = await createSource(directory, source, [{ url: 'https://example.test/halo', body: prose }]);
    const options = { trustedSources: [source], outputRoot, checkouts: { 'ice-halos': { directory, sha } } };
    await syncWritingLab(options);
    await access(join(outputRoot, 'src/generated/writing-lab/manifest.json'));
    await assert.rejects(syncWritingLab({ ...options, trustedSources: [{ ...source, sectionExperiments: { 'halo-3': [{ ...section, heading: 'Renamed' }] } }] }), /exactly one section/);
    for (const path of ['src/generated/writing-lab', 'public/writing-lab-assets', 'public/writing-lab']) await assert.rejects(access(join(outputRoot, path)));
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('method-only notes invite reading methods, not pretending to be an operation', () => {
  const result = insertSectionExperiments(prose, [{ ...section, kind: 'methods' }]);
  assert(result.includes('比较前，先看方法与条件'));
  assert(!result.includes('到实验里试一试'));
  assert(result.includes('aria-label="方法与条件"'));
  assert.throws(() => insertSectionExperiments(prose, [{ ...section, kind: 'unknown' }]), /kind/);
});
