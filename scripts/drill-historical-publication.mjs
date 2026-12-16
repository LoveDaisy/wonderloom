import assert from 'node:assert/strict';
import { cp, mkdir, readFile, readdir, realpath, writeFile } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { digest, confinedFile } from './prepare-historical-publication.mjs';
import { manuscriptSources } from '../src/data/manuscript-sources.ts';
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const json = value => JSON.stringify(value, null, 2) + '\n';
export async function verifyHistoricalPackages(packages, recipe) {
  const expected = new Map();
  for (const article of recipe.articles.filter(article => article.package)) {
    expected.set(`${article.package}/${article.output}`, article.outputSha256);
    for (const figure of article.figures.filter(figure => figure.include)) expected.set(`${article.package}/${dirname(article.output) === '.' ? '' : dirname(article.output) + '/'}img/${figure.outputName}`, figure.sha256);
  }
  const actual = [];
  async function walk(path = '') {
    for (const entry of await readdir(join(packages, path), { withFileTypes: true })) {
      const key = path ? `${path}/${entry.name}` : entry.name;
      assert(!entry.isSymbolicLink(), 'Package symlink forbidden');
      if (entry.isDirectory()) await walk(key); else { assert(entry.isFile()); actual.push(key); }
    }
  }
  await walk();
  assert.deepEqual(actual.sort(), [...expected.keys()].sort(), 'Package file allowlist differs');
  for (const [path, hash] of expected) {
    assert.match(hash ?? '', /^[a-f0-9]{64}$/, 'An independently pinned digest is required');
    assert.equal(digest(await confinedFile(packages, path)), hash, `Package digest differs: ${path}`);
  }
  return expected.size;
}
export async function drillHistoricalPublication({ packages, haloDirectory, haloSha, output }) {
  output = resolve(output);
  const parent = await realpath(dirname(output));
  assert(parent !== project && !parent.startsWith(project + '/'), 'Publication drill must stay outside the delivery tree');
  const recipe = JSON.parse(await readFile(join(project, 'ops/historical-colour.json'), 'utf8'));
  const fileCount = await verifyHistoricalPackages(packages, recipe);
  await mkdir(output);
  // Reserved origins exist ONLY in the isolated formal-integration drill, never
  // in the production allowlist; every checkout is supplied, so no network fetch.
  const ids = new Set(recipe.articles.map(article => article.package).filter(Boolean));
  const sources = manuscriptSources.filter(source => ids.has(source.id))
    .map(source => ({ ...source, repository: `https://example.test/${source.id}` }));
  assert.equal(sources.length, ids.size, 'Every historical package must have a registered source');
  const run = async (command, args, cwd, env, log) => {
    const result = spawnSync(command, args, { cwd, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
    if (log) await writeFile(join(output, log), result.stdout + result.stderr);
    assert.equal(result.status, 0, `${command} ${args.join(' ')} failed: ${result.stderr?.slice(-1500)}`);
    return result.stdout.trim();
  };
  const checkouts = { 'ice-halos': { directory: resolve(haloDirectory), sha: haloSha } };
  for (const source of sources) {
    const dir = join(output, source.id);
    await cp(join(packages, source.id), dir, { recursive: true });
    const git = args => run('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args], dir, { ...process.env, GIT_AUTHOR_DATE: '2026-12-13T00:00:00Z', GIT_COMMITTER_DATE: '2026-12-13T00:00:00Z' });
    await git(['init', '-q']); await git(['remote', 'add', 'origin', source.repository]);
    await git(['add', '.']);
    await git(['-c', 'user.name=Publication export', '-c', 'user.email=export@example.test', 'commit', '-qm', 'Frozen public historical input (local integration drill)\n\nCo-Authored-By: Claude Code <noreply@anthropic.com>']);
    checkouts[source.id] = { directory: dir, sha: await git(['rev-parse', 'HEAD']) };
  }
  const site = join(output, 'site'); await mkdir(site);
  for (const path of ['.github', 'src', 'scripts', 'tests', 'ops', 'docs', 'public', 'package.json', 'package-lock.json', 'astro.config.mjs', 'tsconfig.json', '.nvmrc']) await cp(join(project, path), join(site, path), { recursive: true, filter: path => !['src/generated', 'public/writing-lab', 'public/writing-lab-assets'].some(excluded => path === join(project, excluded)) });
  await writeFile(join(output, 'checkouts.json'), json(checkouts));
  const base = { ...process.env };
  for (const key of ['WRITING_LAB_SOURCE_DIR', 'WRITING_LAB_SOURCE_SHA', 'WRITING_LAB_CHECKOUTS']) delete base[key];
  await run('npm', ['ci'], site, base, 'ci.log');
  const registry = join(site, 'src/data/manuscript-sources.ts');
  // Substitute only the origins in the disposable copy. Keep the real section notes and series.
  const origins = Object.fromEntries(sources.map(source => [source.id, source.repository]));
  await writeFile(registry, `${await readFile(registry, 'utf8')}\nconst drillOrigins: Record<string, string> = ${JSON.stringify(origins)};\nfor (const source of manuscriptSources) if (Object.hasOwn(drillOrigins, source.id)) source.repository = drillOrigins[source.id];\n`);
  await run('npm', ['run', 'test:content'], site, base, 'test-content.log');
  for (const command of ['check', 'build', 'test:site']) {
    const env = { ...base, WRITING_LAB_CHECKOUTS: JSON.stringify(checkouts) };
    await run('npm', ['run', command], site, env, `${command.replace(':', '-')}.log`);
  }
  const manifest = JSON.parse(await readFile(join(site, 'src/generated/writing-lab/manifest.json'), 'utf8'));
  const historical = manifest.articles.filter(article => article.publicationKind === 'historical-publication');
  assert.deepEqual(historical.map(article => article.id), ['color-space-basics', 'color-space-conversion', 'spectral-rendering', 'mie-rainbow']);
  assert.deepEqual(historical.map(article => article.resources.length), [4, 11, 13, 8]);
  const halo = manifest.articles.filter(article => article.manuscriptSourceId === 'ice-halos');
  assert.equal(halo.length, 13); assert.equal(new Set(halo.flatMap(article => article.resources.map(image => image.sha256))).size, 84);
  const html = id => readFile(join(site, 'dist/writing/articles', id, 'index.html'), 'utf8');
  for (const article of historical) {
    const text = await html(article.id);
    assert(text.includes('历史公开版 · 非导演剪辑版') && !text.includes('preview-sources'));
    assert(!/\/Users\/|file:\/\/|obsidian:|migration_status|待审|审核|候选/.test(text));
  }
  assert((await html('color-space-conversion')).includes('0.71514'));
  assert((await html('spectral-rendering')).includes('ESO/M. Kornmesser'));
  for (const id of ['white-balance', 'camera-colour']) assert(!(await html(id)).includes('id="article-full"'), `${id} must remain a guide`);
  const publicFiles = [];
  async function scan(path = '') {
    for (const entry of await readdir(join(site, 'dist', path), { withFileTypes: true })) {
      const key = join(path, entry.name);
      if (entry.isDirectory()) await scan(key); else publicFiles.push(key);
    }
  }
  await scan();
  assert(!publicFiles.some(path => /audit\.json|\.txt$|checkouts\.json|published-candidate|preview-sources|\.meta\//.test(path)), 'Private process file in final dist');
  const evidence = { localOnlyDrill: true, previewAdapterUsed: false, publicRepositoriesVerified: false, fileCount, checkouts, articles: historical.map(article => ({ id: article.id, sourceDigest: article.sourceDigest, images: article.resources.length })), halo: { articles: 13, assets: 84 }, commands: ['npm ci', 'npm run test:content', 'npm run check', 'npm run build', 'npm run test:site'] };
  await writeFile(join(output, 'evidence.json'), json(evidence));
  return evidence;
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const options = {}, args = process.argv.slice(2);
  for (let i = 0; i < args.length; i += 2) { assert(['--packages', '--halo-directory', '--halo-sha', '--output'].includes(args[i]) && args[i + 1]); options[args[i].slice(2)] = args[i + 1]; }
  await drillHistoricalPublication({ packages: options.packages, haloDirectory: options['halo-directory'], haloSha: options['halo-sha'], output: options.output });
}
