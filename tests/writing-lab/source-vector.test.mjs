import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { checkoutManuscriptSources } from '../../scripts/checkout-manuscript-sources.mjs';
import { isCurrent, readCurrent, sourceVector } from '../../scripts/check-deployment.mjs';
import { evaluateWithFacts, run } from '../../scripts/check-source-staleness.mjs';
const a = 'a'.repeat(40), b = 'b'.repeat(40), c = 'c'.repeat(40);
const sources = [{ id: 'ice-halos', repository: 'https://github.com/example/halo' }, { id: 'colour-history', repository: 'https://github.com/example/colour' }, { id: 'rainbow-history', repository: 'https://github.com/example/rainbow' }];
const vector = sources.map(source => ({ id: source.id, sourceRepository: source.repository, sourceSha: a }));
test('all-source checkout pins main once, checks out that SHA, and supplies the whole CI vector', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-ci-sources-')), calls = [];
  try {
    const { checkouts, snapshots } = await checkoutManuscriptSources(join(root, 'sources'), { sources, git: args => {
      calls.push(args);
      if (args[0] === 'ls-remote') return `${a}\trefs/heads/main\n`;
      if (args.includes('rev-parse')) return a;
      return '';
    } });
    assert.deepEqual(snapshots, vector);
    assert.deepEqual(Object.keys(checkouts), sources.map(source => source.id));
    assert.equal(calls.filter(args => args[0] === 'ls-remote').length, 3);
    for (const dir of Object.values(checkouts).map(checkout => checkout.directory)) {
      assert(calls.some(args => args.join(' ') === `-C ${dir} fetch --depth=1 origin ${a}`));
      assert(calls.some(args => args.join(' ') === `-C ${dir} checkout --detach ${a}`));
      assert(calls.some(args => args.join(' ') === `-C ${dir} lfs pull`));
    }
  } finally { await rm(root, { recursive: true, force: true }); }
});
test('CI checkout CLI rejects missing, empty or blank output paths before any checkout work', async () => {
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-ci-output-'));
  try {
    for (const key of ['GITHUB_ENV', 'GITHUB_OUTPUT']) for (const value of [undefined, '', '   ']) {
      const env = { ...process.env, GITHUB_ENV: join(root, 'env'), GITHUB_OUTPUT: join(root, 'outputs') };
      if (value === undefined) delete env[key]; else env[key] = value;
      const result = spawnSync(process.execPath, [new URL('../../scripts/checkout-manuscript-sources.mjs', import.meta.url).pathname, join(root, 'must-not-create')], { env, encoding: 'utf8' });
      assert.notEqual(result.status, 0);
      assert(result.stderr.includes(`CI-only checkout step requires a non-empty ${key} output path`), result.stderr);
      assert(!result.stderr.includes('ERR_INVALID_ARG_TYPE'));
      await assert.rejects(readFile(join(root, 'env')), { code: 'ENOENT' });
      await assert.rejects(readFile(join(root, 'outputs')), { code: 'ENOENT' });
    }
    await assert.rejects(readFile(join(root, 'must-not-create')), { code: 'ENOENT' });
  } finally { await rm(root, { recursive: true, force: true }); }
});
test('unchanged halo cannot conceal another source advancing; omitted, duplicate or wrong repositories fail', () => {
  const candidate = { website: a, source: a, sources: vector };
  assert(isCurrent(candidate, { ...candidate, sources: [...vector].reverse() }));
  for (const index of [1, 2]) {
    const changed = structuredClone(candidate); changed.sources[index].sourceSha = b;
    assert(!isCurrent(candidate, changed));
  }
  assert(!isCurrent(candidate, { ...candidate, sources: vector.slice(0, 1) }));
  assert.throws(() => isCurrent({ website: a, source: a }, candidate), /source vector/);
  assert.throws(() => sourceVector([...vector, vector[0]]), /duplicate/);
  assert.throws(() => sourceVector([{ ...vector[0], sourceSha: 'invalid' }]), /Malformed/);
  const called = [];
  const current = readCurrent({ sources, lsRemote: url => { called.push(url); return `${a}\trefs/heads/main\n`; } });
  assert.equal(called.length, 4); assert.deepEqual(current.sources, vector);
});
test('secondary staleness consults its own repository and requires explicit published coverage', async () => {
  const calls = [];
  const request = async url => {
    calls.push(url);
    if (url.includes('source.json')) return { ok: true, text: async () => JSON.stringify({ sourceSha: a, sources: vector.map(source => ({ ...source, sourceSha: source.id === 'colour-history' ? b : a })) }) };
    if (url.includes('/commits?')) return { ok: true, json: async () => [{ sha: c }] };
    if (url.includes('/compare/')) return { ok: true, status: 200, json: async () => ({ status: 'behind' }) };
    throw new Error('Unexpected request');
  };
  const options = { sourceId: 'colour-history', repository: sources[1].repository, request, lsRemote: () => `${a}\trefs/heads/main\n`, now: new Date('2026-12-13T00:00:00Z') };
  assert.equal((await evaluateWithFacts(options)).exit, 10);
  assert(calls.filter(url => url.includes('api.github.com')).every(url => url.includes('/repos/example/colour/')));
  assert(calls.some(url => url.includes('until=2026-12-12')));
  await assert.rejects(evaluateWithFacts({ ...options, request: async () => ({ ok: true, text: async () => JSON.stringify({ sourceSha: a }) }) }), /missing a valid sourceSha/);
  assert.equal(await run({ ...options, sources }), 10);
  const wrong = vector.map(source => ({ ...source, sourceRepository: sources[0].repository }));
  await assert.rejects(evaluateWithFacts({ ...options, request: async () => ({ ok: true, text: async () => JSON.stringify({ sourceSha: a, sources: wrong }) }) }), /wrong source/);
});
test('CI hands every source to final freshness gate and avoids fixture env contamination', async () => {
  const yaml = await readFile(new URL('../../.github/workflows/pages.yml', import.meta.url), 'utf8');
  assert(yaml.includes('source_snapshots: ${{ steps.writing_lab.outputs.sources }}'));
  assert(yaml.includes('CANDIDATE_SOURCES: ${{ needs.check.outputs.source_snapshots }}'));
  assert(yaml.indexOf('npm run test:content') < yaml.indexOf('node scripts/checkout-manuscript-sources.mjs'));
  assert(!yaml.includes('WRITING_LAB_SOURCE_DIR:'));
});

test('candidate four-source checkout, deployment and drift cover folds and unpinned writing-notes', async () => {
  const { manuscriptSources } = await import('../../src/data/manuscript-sources.ts');
  assert.deepEqual(manuscriptSources.map(source => source.id).sort(), ['calendar', 'folds', 'ice-halos', 'writing-notes']);
  const root = await mkdtemp(join(tmpdir(), 'wonderloom-four-sources-'));
  const calls = [];
  try {
    const result = await checkoutManuscriptSources(join(root, 'checkouts'), { git: args => {
      calls.push(args);
      if (args[0] === 'ls-remote') return `${a}\trefs/heads/main\n`;
      if (args.includes('rev-parse')) return a;
      return '';
    } });
    assert.equal(result.snapshots.length, 4);
    assert.equal(result.checkouts.folds.sha, a);
    assert(calls.some(args => args[0] === 'ls-remote' && args.includes('https://github.com/LoveDaisy/writing-notes')));
    const candidate = { website: a, source: a, sources: result.snapshots };
    assert(isCurrent(candidate, readCurrent({ lsRemote: () => `${a}\trefs/heads/main\n` })));
    const advanced = readCurrent({ lsRemote: url => `${url.endsWith('/folds-notes') ? b : a}\trefs/heads/main\n` });
    assert(!isCurrent(candidate, advanced), 'folds advancing must invalidate an old deployment candidate');
    assert(!isCurrent(candidate, readCurrent({ lsRemote: url => `${url.endsWith('/writing-notes') ? b : a}\trefs/heads/main\n` })), 'writing-notes advancing must invalidate the unlocked candidate');
    assert(!isCurrent(candidate, { ...candidate, sources: candidate.sources.filter(source => source.id !== 'folds') }));
    const observed = [];
    const exit = await run({ sources: manuscriptSources, now: new Date(), token: 'test', lsRemote: () => `${a}\trefs/heads/main\n`, request: async url => {
      observed.push(String(url));
      assert(String(url).includes('source.json'));
      return { ok: true, text: async () => JSON.stringify({ sourceSha: a, sources: manuscriptSources.map(source => ({ id: source.id, sourceRepository: source.repository, sourceSha: a })) }) };
    }, logger: () => {} });
    assert.equal(exit, 0);
    assert.equal(observed.length, 4, 'daily drift must observe every source, including folds');
  } finally { await rm(root, { recursive: true, force: true }); }
});
