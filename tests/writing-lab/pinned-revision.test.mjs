import assert from 'node:assert/strict';
import test from 'node:test';
import { access, chmod, cp, mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { manuscriptSources } from '../../src/data/manuscript-sources.ts';
import { checkoutManuscriptSources } from '../../scripts/checkout-manuscript-sources.mjs';
import { freshnessGate, isCurrent, readCurrent } from '../../scripts/check-deployment.mjs';
import { run as staleness } from '../../scripts/check-source-staleness.mjs';
import { syncWritingLab } from '../../scripts/sync-writing-lab.mjs';
import { commitFixture, createSource, fixtureGit, writeChapter } from './fixtures.mjs';

const a = 'a'.repeat(40), b = 'b'.repeat(40), c = 'c'.repeat(40);
const halo = { ...manuscriptSources.find(source => source.id === 'ice-halos'), repository: 'https://github.com/example/fixture-halo' };
const single = { id: 'fixture-single', repository: 'https://github.com/example/fixture-single', routePrefix: 'fixture-single', standalone: { '03-fixture/相同文件名.md': { routeId: 'fixture-single' } } };
const sources = [halo, { ...single, pinnedSha: a }];

test('production allowlist locks only writing-notes at the reviewed public commit', () => {
  assert.deepEqual(manuscriptSources.filter(source => source.pinnedSha !== undefined).map(({ id, repository, pinnedSha }) => ({ id, repository, pinnedSha })), [{ id: 'writing-notes', repository: 'https://github.com/LoveDaisy/writing-notes', pinnedSha: 'cab61dde06c9bc3da503f80423f3be4005c5ab42' }]);
});

test('CI and both deployment observations share the pin; unlocked sources and website still advance', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-pinned-ci-'));
  try {
    const calls = [];
    const { snapshots } = await checkoutManuscriptSources(join(root, 'sources'), { sources, git: args => {
      calls.push(args);
      if (args[0] === 'ls-remote') return `${b}\trefs/heads/main\n`;
      if (args.includes('rev-parse')) return args[1].endsWith(single.id) ? a : b;
      return '';
    } });
    assert.deepEqual(calls.filter(args => args[0] === 'ls-remote').map(args => args[2]), [halo.repository]);
    assert(calls.some(args => args.includes('fetch') && args.at(-1) === a));
    const observation = (sha, website = b, registry = sources, pinnedMain = b) => readCurrent({ sources: registry, lsRemote: url => `${url.endsWith('/wonderloom') ? website : url === single.repository ? pinnedMain : sha}\trefs/heads/main\n` });
    const candidate = { website: b, source: b, sources: snapshots };
    const requests = [];
    const request = async (...args) => { requests.push(args); return { ok: true }; };
    assert(isCurrent(candidate, observation(b)));
    // Pinned repository main can advance before or during deploy without a
    // self-triggering refresh loop. No API request is made in either phase.
    for (const pinnedMain of [b, c]) assert(await freshnessGate({ candidate, current: observation(b, b, sources, pinnedMain), token: 'test', request }));
    assert.equal(requests.length, 0);
    assert(!await freshnessGate({ candidate, current: observation(c), token: 'test', request }));
    assert.equal(requests.length, 1, 'an unlocked source advancing still requests convergence');
    assert(!isCurrent(candidate, observation(b, c)), 'website main still guards stale artifacts');
    const released = [halo, single];
    assert(!isCurrent(candidate, observation(b, b, released)));
    assert.equal(observation(c, b, released, c).sources[1].sourceSha, c, 'removing the field restores main');
    for (const change of [{ sourceSha: c }, { sourceRepository: halo.repository }]) {
      const wrong = structuredClone(candidate); Object.assign(wrong.sources[1], change);
      assert(!isCurrent(wrong, observation(b)));
    }
    for (const [index, pinnedSha] of ['', 'main', a.slice(1), a.toUpperCase(), null].entries()) {
      const bad = [halo, { ...single, pinnedSha }];
      assert.throws(() => observation(b, b, bad), /Invalid pinned source SHA/);
      await assert.rejects(checkoutManuscriptSources(join(root, `invalid-${index}`), { sources: bad, git: args => args.includes('rev-parse') ? b : args[0] === 'ls-remote' ? `${b}\trefs/heads/main\n` : '' }), /Invalid pinned source SHA/);
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('daily watch still observes real main drift for pinned repositories', async () => {
  const result = await staleness({ sources, lsRemote: () => `${b}\trefs/heads/main\n`, request: async url => {
    if (url.includes('source.json')) return { ok: true, text: async () => JSON.stringify({ sourceSha: b, sources: sources.map(source => ({ id: source.id, sourceRepository: source.repository, sourceSha: source.id === single.id ? a : b })) }) };
    if (url.includes('/commits?')) return { ok: true, json: async () => [{ sha: b }] };
    if (url.includes('/compare/')) return { ok: true, json: async () => ({ status: 'behind' }) };
    throw new Error(`Unexpected URL ${url}`);
  } });
  assert.equal(result, 10);
});

test('independent provenance guard rejects matching generated/public metadata at the wrong pinned SHA', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-pinned-provenance-'));
  try {
    for (const path of ['scripts/lib', 'src/data', 'src/generated/writing-lab', 'dist/writing-lab']) await mkdir(join(root, path), { recursive: true });
    await cp(new URL('../../scripts/check-writing-lab.mjs', import.meta.url), join(root, 'scripts/check-writing-lab.mjs'));
    await cp(new URL('../../scripts/lib/writing-lab', import.meta.url), join(root, 'scripts/lib/writing-lab'), { recursive: true });
    await symlink(new URL('../../node_modules', import.meta.url).pathname, join(root, 'node_modules'), 'dir');
    await writeFile(join(root, 'package.json'), '{"type":"module"}');
    await writeFile(join(root, 'src/data/manuscript-sources.ts'), `export const manuscriptSources = ${JSON.stringify([{ ...halo, pinnedSha: a }])};`);
    const source = { id: halo.id, seriesId: halo.seriesId, sourceRepository: halo.repository, sourceSha: b };
    await writeFile(join(root, 'src/generated/writing-lab/manifest.json'), JSON.stringify({ sources: [source], articles: [] }));
    await writeFile(join(root, 'dist/writing-lab/source.json'), JSON.stringify({ sources: [source] }));
    const result = spawnSync(process.execPath, [join(root, 'scripts/check-writing-lab.mjs')], { encoding: 'utf8' });
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /pinned provenance differs: ice-halos/);
  } finally { await rm(root, { recursive: true, force: true }); }
});

test('default sync fetches the pinned commit after real main moves; release follows main and strict admission resumes', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-pinned-sync-'));
  try {
    const haloDir = join(root, 'halo'), singleDir = join(root, 'single'), outputRoot = join(root, 'output');
    await createSource(haloDir, halo, [{ url: 'https://example.test/halo', body: 'Synthetic halo.' }]);
    const oldSha = await createSource(singleDir, single, [{ url: 'https://example.test/single', body: 'Old published body.' }]);
    fixtureGit(haloDir, ['branch', '-M', 'main']);
    fixtureGit(singleDir, ['branch', '-M', 'main']);
    await writeChapter(singleDir, { url: 'https://example.test/single', body: 'Updated published body.' });
    const nextSha = commitFixture(singleDir);
    const pinned = { ...single, pinnedSha: oldSha };
    // A child-only Git transport shim routes the two synthetic remotes to
    // local fixtures, preserving the canonical origin seen by the real guard.
    // No shared configuration or real author repository is touched.
    const bin = join(root, 'bin');
    await mkdir(bin);
    const realGit = spawnSync('which', ['git'], { encoding: 'utf8' }).stdout.trim();
    const transport = `#!${process.execPath}
import { execFileSync } from 'node:child_process';
const git = ${JSON.stringify(realGit)}, remotes = ${JSON.stringify({ [halo.repository]: haloDir, [single.repository]: singleDir })};
const args = process.argv.slice(2);
const ls = args.indexOf('ls-remote'), fetch = args.indexOf('fetch');
if (ls >= 0) for (let i = ls + 1; i < args.length; i++) if (remotes[args[i]]) args[i] = remotes[args[i]];
if (fetch >= 0) {
  const origin = execFileSync(git, ['remote', 'get-url', 'origin'], { encoding: 'utf8' }).trim();
  if (!remotes[origin]) throw new Error('Unexpected fixture remote');
  args[args.indexOf('origin', fetch)] = remotes[origin];
}
try { process.stdout.write(execFileSync(git, args, { stdio: ['ignore', 'pipe', 'pipe'] })); }
catch (error) { process.stderr.write(error.stderr ?? error.message); process.exit(error.status || 1); }
`;
    await writeFile(join(bin, 'git'), transport);
    await chmod(join(bin, 'git'), 0o755);
    const env = { ...process.env, PATH: `${bin}:${process.env.PATH}` };
    const sync = registry => {
      const code = `import { syncWritingLab } from ${JSON.stringify(new URL('../../scripts/sync-writing-lab.mjs', import.meta.url).href)}; await syncWritingLab(${JSON.stringify({ trustedSources: registry, outputRoot })});`;
      return spawnSync(process.execPath, ['--input-type=module', '-e', code], { env, encoding: 'utf8', timeout: 120000 });
    };
    let result = sync([halo, pinned]);
    assert.equal(result.status, 0, result.stderr);
    const manifest = JSON.parse(await readFile(join(outputRoot, 'src/generated/writing-lab/manifest.json')));
    const article = manifest.articles.find(article => article.id === single.id);
    assert.equal(article.sourceSha, oldSha);
    assert(article.sourceUrl.includes(`/blob/${oldSha}/`));
    const text = await readFile(join(outputRoot, 'src/generated/writing-lab/articles/fixture-single.md'), 'utf8');
    assert(text.includes('Old published body.') && !text.includes('Updated published body.'));
    const provenance = JSON.parse(await readFile(join(outputRoot, 'public/writing-lab/source.json')));
    assert.equal(provenance.sources[1].sourceSha, oldSha);
    result = sync([halo, single]);
    assert.equal(result.status, 0, result.stderr);
    assert.equal(JSON.parse(await readFile(join(outputRoot, 'public/writing-lab/source.json'))).sources[1].sourceSha, nextSha);
    await writeChapter(singleDir, { chapter: '04', body: 'Unregistered published article.' });
    commitFixture(singleDir);
    assert.equal(sync([halo, pinned]).status, 0, 'pin isolates incompatible additions');
    result = sync([halo, single]);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /Unregistered standalone/);
    await assert.rejects(access(join(outputRoot, 'src/generated/writing-lab')));
    const base = { trustedSources: [halo, pinned], outputRoot, checkouts: { [halo.id]: { directory: haloDir }, [single.id]: { directory: singleDir, sha: nextSha } } };
    await assert.rejects(syncWritingLab(base), /Pinned source SHA mismatch/);
    await assert.rejects(syncWritingLab({ ...base, checkouts: { ...base.checkouts, [single.id]: { directory: singleDir } } }), /Source SHA mismatch/);
    fixtureGit(singleDir, ['checkout', '--detach', oldSha]);
    fixtureGit(singleDir, ['remote', 'set-url', 'origin', halo.repository]);
    await assert.rejects(syncWritingLab({ ...base, checkouts: { ...base.checkouts, [single.id]: { directory: singleDir, sha: oldSha } } }), /origin mismatch/);
    result = sync([halo, { ...single, pinnedSha: 'f'.repeat(40) }]);
    assert.notEqual(result.status, 0, 'a nonexistent pin must fail its actual fetch');
    for (const pinnedSha of ['', 'main', oldSha.slice(1), oldSha.toUpperCase(), null]) await assert.rejects(syncWritingLab({ ...base, trustedSources: [halo, { ...single, pinnedSha }] }), /Invalid pinned source SHA/);
    await assert.rejects(syncWritingLab({ ...base, trustedSources: [halo, { ...pinned, localOnly: true, repository: undefined }] }), /Invalid pinned source SHA/);
  } finally { await rm(root, { recursive: true, force: true }); }
});
