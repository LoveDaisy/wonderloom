// Daily drift gate between the writing repository main and the deployed site.
// Exit 0 = fresh, 10 = drift (commits older than 24h are undeployed), 1 = check
// failed. Judgment is a pure function over public read-only facts; this shell
// never materializes writing-repository history locally (S_past comes from the
// GitHub commits API, ancestry from the compare API).
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseMainRef } from './check-deployment.mjs';
import { manuscriptSources } from '../src/data/manuscript-sources.ts';

const website = 'https://wonderloom.space';
const sourceRepository = 'LoveDaisy/ice_halo_notes';
const sourceCloneUrl = `https://github.com/${sourceRepository}`;
const DRIFT_WINDOW_MS = 24 * 60 * 60 * 1000;

// Explicit evaluation order over the complete observable input domain (plan §2):
// ① deployed exactly HEAD → 0; ② boundary commit unavailable → 1 (fail-closed);
// ③ S_past is an ancestor of, or equal to, the deployed sha → 0 (ancestry, not
// equality — equal-sha judgment would raise a false drift when a young commit
// is deployed but HEAD moved on); ⑤ compare 404 (deployed sha not in history) →
// 1; ④ everything else (S_past not an ancestor, including a deployed sha older
// than S_past or diverged history) → 10. Invalid input throws and lands on 1.
export function evaluateStaleness({ headSha, publishedSha, pastSha, pastAncestorOfPublished }) {
  const sha = (value, name) => { if (!/^[0-9a-f]{40}$/.test(value ?? '')) throw new Error(`Staleness: invalid ${name}`); return value; };
  sha(headSha, 'headSha');
  sha(publishedSha, 'publishedSha');
  if (publishedSha === headSha) return 0;
  if (pastSha === null || pastSha === undefined) return 1;
  sha(pastSha, 'pastSha');
  if (pastAncestorOfPublished === true) return 0;
  if (pastAncestorOfPublished === 'missing') return 1;
  if (pastAncestorOfPublished === false) return 10;
  throw new Error('Staleness: ancestry fact missing');
}

const apiHeaders = (token) => ({ Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', ...(token ? { Authorization: `Bearer ${token}` } : {}) });

async function fetchPublishedSha(request, sourceId, repository) {
  const response = await request(`${website}/writing-lab/source.json`, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Staleness: source.json HTTP ${response.status}`);
  const provenance = JSON.parse(await response.text());
  let sha;
  if (provenance.sources !== undefined) {
    if (!Array.isArray(provenance.sources) || new Set(provenance.sources.map(source => source.id)).size !== provenance.sources.length) throw new Error('Staleness: invalid source coverage');
    const source = provenance.sources.find(source => source.id === sourceId);
    if (source?.sourceRepository !== repository) throw new Error(`Staleness: missing or wrong source ${sourceId}`);
    sha = source.sourceSha;
    if (sourceId === 'ice-halos' && sha !== provenance.sourceSha) throw new Error('Staleness: primary provenance differs');
  } else if (sourceId === 'ice-halos') sha = provenance.sourceSha;
  if (!/^[0-9a-f]{40}$/.test(sha ?? '')) throw new Error('Staleness: provenance is missing a valid sourceSha');
  return sha;
}

async function fetchPastSha(request, boundary, token, sourceApi) {
  const response = await request(`${sourceApi}/commits?sha=main&until=${encodeURIComponent(boundary.toISOString())}&per_page=1`, { headers: apiHeaders(token), signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw new Error(`Staleness: commits API HTTP ${response.status}`);
  const commits = await response.json();
  return Array.isArray(commits) && commits[0]?.sha ? commits[0].sha : null;
}

async function compareAncestry(request, pastSha, publishedSha, token, sourceApi) {
  const response = await request(`${sourceApi}/compare/${pastSha}...${publishedSha}`, { headers: apiHeaders(token), signal: AbortSignal.timeout(30000) });
  if (response.status === 404) return 'missing';
  if (!response.ok) throw new Error(`Staleness: compare API HTTP ${response.status}`);
  const { status } = await response.json();
  if (status === 'ahead' || status === 'identical') return true;
  if (status === 'behind' || status === 'diverged') return false;
  throw new Error(`Staleness: unexpected compare status "${status}"`);
}

function lsRemoteMain(repository = sourceCloneUrl) {
  return execFileSync('git', ['-c', 'core.hooksPath=/dev/null', 'ls-remote', '--refs', repository, 'refs/heads/main'], { encoding: 'utf8', timeout: 30000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' }, stdio: ['ignore', 'pipe', 'pipe'] });
}

// Injection seams take explicit parameters only; ambient env is read solely at
// the CLI entry, so tests and programmatic callers stay decoupled from the
// surrounding shell (the same-shell export pollution class recorded in M4).
export async function evaluateWithFacts({ sourceId = 'ice-halos', repository = sourceCloneUrl, request = fetch, lsRemote = () => lsRemoteMain(repository), now = new Date(), drillPublishedSha, token } = {}) {
  if (!/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(repository)) throw new Error('Staleness: invalid repository');
  const sourceApi = `https://api.github.com/repos/${repository.slice('https://github.com/'.length)}`;
  if (drillPublishedSha !== undefined && !/^[0-9a-f]{40}$/.test(drillPublishedSha)) throw new Error('Staleness: drill published SHA must be a lowercase 40-hex sha');
  const headSha = parseMainRef(lsRemote());
  const publishedSha = drillPublishedSha ?? await fetchPublishedSha(request, sourceId, repository);
  const facts = { headSha, publishedSha, pastSha: null, pastAncestorOfPublished: null, drill: Boolean(drillPublishedSha) };
  if (publishedSha === headSha) return { exit: evaluateStaleness({ headSha, publishedSha }), facts };
  facts.pastSha = await fetchPastSha(request, new Date(now.getTime() - DRIFT_WINDOW_MS), token, sourceApi);
  facts.pastAncestorOfPublished = facts.pastSha ? await compareAncestry(request, facts.pastSha, publishedSha, token, sourceApi) : null;
  return { exit: evaluateStaleness(facts), facts };
}

export async function run(options = {}) {
  try {
    let result;
    if (options.sources) {
      const results = [];
      if (!options.sources.some(source => source.id === 'ice-halos') || options.sources.some(source => source.localOnly) || new Set(options.sources.map(source => source.id)).size !== options.sources.length) throw new Error('Staleness: missing primary, local-only or duplicate source registry');
      for (const source of options.sources) {
        const evaluated = await evaluateWithFacts({ ...options, sourceId: source.id, repository: source.repository, drillPublishedSha: source.id === 'ice-halos' ? options.drillPublishedSha : undefined });
        results.push({ id: source.id, repository: source.repository, ...evaluated });
      }
      const exit = results.some(result => result.exit === 1) ? 1 : results.some(result => result.exit === 10) ? 10 : 0;
      // Existing alert fields describe the source that actually needs attention;
      // full per-source evidence remains in the same stable line protocol.
      result = { exit, facts: { ...(results.find(result => result.exit === exit) ?? results[0]).facts, sources: results } };
    } else result = await evaluateWithFacts(options);
    const { exit, facts } = result;
    // The STALENESS_FACTS line protocol is a cross-file contract: the
    // source-staleness workflow extracts it with `sed -n 's/^STALENESS_FACTS //p'`
    // to build the alert issue body. Changing the prefix or shape breaks the
    // body silently — the protocol is pinned by tests/writing-lab/staleness.test.mjs.
    console.log(`STALENESS_FACTS ${JSON.stringify(facts)}`);
    if (exit === 10) console.log('Staleness: drift — the deployed site is at least 24h behind the writing repository main');
    if (exit === 0) console.log('Staleness: fresh — the deployed site matches the writing repository main');
    return exit;
  } catch (error) {
    console.error(error instanceof Error ? error.stack : String(error));
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await run({ sources: manuscriptSources, drillPublishedSha: process.env.STALENESS_DRILL_PUBLISHED_SHA || undefined, token: process.env.GITHUB_TOKEN });
}
