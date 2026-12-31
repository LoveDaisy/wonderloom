// CI checkout of the allowlist, fixed ONCE per run. No source discovery/env
// registration. Used by all check/build/site steps and the deployment vector.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { appendFile, mkdir } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { manuscriptSources } from '../src/data/manuscript-sources.ts';
import { parseMainRef } from './check-deployment.mjs';
import { pinnedSourceSha } from './lib/manuscript-revision.mjs';
export async function checkoutManuscriptSources(root, { sources = manuscriptSources, git = args => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { encoding: 'utf8', timeout: 120000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] }) } = {}) {
  assert(sources.some(source => source.id === 'ice-halos'), 'Primary source required');
  assert.equal(new Set(sources.map(source => source.id)).size, sources.length);
  await mkdir(root);
  const checkouts = {}, snapshots = [];
  for (const source of sources) {
    assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(source.id) && !source.localOnly);
    assert.match(source.repository, /^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/);
    const sha = pinnedSourceSha(source) ?? parseMainRef(git(['ls-remote', '--refs', source.repository, 'refs/heads/main']));
    const directory = join(resolve(root), source.id);
    git(['init', '-q', directory]);
    git(['-C', directory, 'remote', 'add', 'origin', source.repository]);
    git(['-C', directory, 'fetch', '--depth=1', 'origin', sha]);
    git(['-C', directory, 'checkout', '--detach', sha]);
    git(['-C', directory, 'lfs', 'pull']);
    assert.equal(git(['-C', directory, 'rev-parse', 'HEAD']).trim(), sha);
    checkouts[source.id] = { directory, sha };
    snapshots.push({ id: source.id, sourceRepository: source.repository, sourceSha: sha });
  }
  return { checkouts, snapshots };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  assert(process.argv.length === 3, 'Usage: node scripts/checkout-manuscript-sources.mjs <new directory>');
  for (const key of ['GITHUB_ENV', 'GITHUB_OUTPUT']) assert(typeof process.env[key] === 'string' && process.env[key].trim(), `CI-only checkout step requires a non-empty ${key} output path`);
  const { checkouts, snapshots } = await checkoutManuscriptSources(process.argv[2]);
  await appendFile(process.env.GITHUB_ENV, `WRITING_LAB_CHECKOUTS=${JSON.stringify(checkouts)}\n`);
  const website = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  await appendFile(process.env.GITHUB_OUTPUT, `sha=${checkouts['ice-halos'].sha}\nwebsite_sha=${website}\nsources=${JSON.stringify(snapshots)}\n`);
}
