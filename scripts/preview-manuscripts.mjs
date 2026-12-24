// Explicit, local-only adapter for unpublished inputs. Never changes production
// registry, never invents an origin, never executes code from an input directory.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { cp, lstat, mkdir, open, readFile, realpath, symlink, writeFile } from 'node:fs/promises';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import matter from 'gray-matter';
import { manuscriptSources } from '../src/data/manuscript-sources.ts';
import { applyEdits, escapeHtml, rewriteLinks, selectManuscriptImages } from './lib/writing-lab/convert.mjs';
import { syncWritingLab, validateAssetBytes } from './sync-writing-lab.mjs';

const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const git = (cwd, args, encoding = 'utf8') => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', '-c', 'commit.gpgsign=false', ...args], { cwd, encoding, maxBuffer: 64 * 1024 * 1024, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } });

export async function previewManuscripts(config, outputDirectory, { verify = true, registeredSources = manuscriptSources, prepareSite } = {}) {
  const root = resolve(outputDirectory);
  const port = config.port ?? 4327;
  assert(Number.isInteger(port) && port >= 1024 && port <= 65535, 'Invalid preview port');
  const parent = await realpath(dirname(root));
  assert(parent !== project && !parent.startsWith(`${project}/`), 'Private preview must live outside the delivery tree');
  await mkdir(root); // Exclusive: no overwrite or cleanup of an existing preview.
  const site = join(root, 'site');
  await mkdir(site);
  await writeFile(join(site, '.wonderloom-local-preview'), 'local-only\n');
  const evidence = { localOnly: true, inputs: [], commands: [], sources: [] };
  const trustedSources = [...registeredSources], previewSeries = [];
  const checkouts = { ...(config.checkouts ?? {}) }, sectionNotes = {}, linkedInputs = new Map();
  assert(config.sources?.length, 'No explicit preview sources');
  for (const specification of config.sources) {
    assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(specification.id), 'Invalid preview source ID');
    assert(!trustedSources.some(source => source.id === specification.id), 'Preview source collides with registered source');
    const input = await realpath(specification.directory);
    let revision;
    if (specification.revision) {
      revision = git(input, ['rev-parse', '--verify', `${specification.revision}^{commit}`]).trim();
      assert(/^[a-f0-9]{40}$/.test(revision), 'Invalid input commit');
    }
    const readInput = async path => {
      assert(!path.startsWith('/') && !path.split('/').some(part => part === '..' || part === '.' || !part), 'Escaping input path');
      const file = resolve(input, path);
      if (revision) {
        assert.match(git(input, ['ls-tree', revision, '--', path]), /^100(?:644|755) blob /, 'Input must be a regular committed file');
        const blob = git(input, ['show', `${revision}:${path}`], null);
        if (!blob.toString().startsWith('version https://git-lfs.github.com/spec/v1')) return blob;
        // Read-only LFS hydration: use the existing original file only when its
        // bytes match this fixed commit's OID/size. Never smudge an external repo.
        assert.equal(await realpath(file), file, 'Symlinked LFS input');
        assert((await lstat(file)).isFile(), 'LFS input is not a regular file');
        const body = await readFile(file);
        validateAssetBytes(body, blob);
        return body;
      }
      assert.equal(await realpath(file), file, 'Symlinked preview input');
      assert((await lstat(file)).isFile(), 'Preview input is not a regular file');
      return readFile(file);
    };
    const snapshot = join(root, `source-${specification.id}`);
    await mkdir(snapshot);
    const standalone = {}, guideUpgrades = {}, routeOverrides = {};
    if (specification.series) {
      assert(/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(specification.series.id), 'Invalid preview series ID');
      previewSeries.push(specification.series);
    }
    assert(specification.documents?.length, 'No explicit preview documents');
    for (const document of specification.documents) {
      const bytes = await readInput(document.path), original = matter(bytes.toString());
      const inputRecord = { sourceId: specification.id, sourcePath: document.path, revision, sha256: digest(bytes), images: [], omittedImages: [], adaptation: 'preview frontmatter; normalized math fences; link-only excluded images; site notes applied only during generation' };
      const { markdown, images } = selectManuscriptImages(original.content);
      const edits = [];
      for (const node of images) {
        assert(!/^[a-z]+:|^\/\//i.test(node.url), 'Local preview images must use explicit local paths');
        const path = relative(input, resolve(input, dirname(document.path), decodeURIComponent(node.url)));
        const exclusion = document.linkOnlyImages?.[path];
        if (exclusion) {
          assert.equal(new URL(exclusion.url).protocol, 'https:', 'Excluded image must link to an HTTPS attribution page');
          edits.push({ start: node.position.start.offset, end: node.position.end.offset, value: `<aside class="article-site-note" aria-label="图片出处"><p>第三方图片暂不转载：<a href="${escapeHtml(exclusion.url)}">${escapeHtml(exclusion.label)}</a>。</p></aside>` });
          inputRecord.omittedImages.push({ path, ...exclusion });
        } else {
          const body = await readInput(path);
          await mkdir(dirname(join(snapshot, path)), { recursive: true });
          await writeFile(join(snapshot, path), body);
          inputRecord.images.push({ path, sha256: digest(body), bytes: body.length });
        }
      }
      let content = applyEdits(markdown, edits);
      // Audit notes linked by a selected candidate are source evidence, not
      // additional articles. Freeze only directly linked Markdown as inert text;
      // do not recurse through notes, import their media, or widen the registry.
      const destinations = new Set(), replacements = new Map();
      rewriteLinks(content, undefined, url => { destinations.add(url); });
      inputRecord.linkedInputs = [];
      for (const url of destinations) {
        if (/^[a-z]+:|^\/\//i.test(url)) continue;
        const target = new URL(url, `https://manuscript.invalid/${document.path}`);
        const path = decodeURIComponent(target.pathname.slice(1));
        if (!path.endsWith('.md') || specification.documents.some(document => document.path === path)) continue;
        const body = await readInput(path);
        const localUrl = `/writing-lab/preview-sources/${specification.id}/${digest(Buffer.from(path))}.txt`;
        linkedInputs.set(localUrl, body);
        inputRecord.linkedInputs.push({ path, sha256: digest(body), bytes: body.length, url: localUrl });
        replacements.set(url, localUrl + target.search + target.hash);
      }
      content = rewriteLinks(content, undefined, url => replacements.get(url));
      const data = { ...original.data, type: 'directors-cut', status: 'preview', url: original.data.url ?? document.historicalUrl };
      assert(data.url && new URL(data.url).protocol === 'https:', 'Explicit historical identity required');
      const adapted = matter.stringify(content, data);
      await mkdir(dirname(join(snapshot, document.path)), { recursive: true });
      await writeFile(join(snapshot, document.path), adapted);
      inputRecord.previewSourceSha256 = digest(Buffer.from(adapted));
      const trace = join(root, 'original-inputs', specification.id, document.path);
      await mkdir(dirname(trace), { recursive: true });
      await writeFile(trace, bytes);
      evidence.inputs.push(inputRecord);
      if (specification.series) {
        const chapter = document.chapter;
        assert(/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*))?$/.test(chapter), 'Explicit normalized preview chapter required');
        const directoryChapter = dirname(document.path).split('/').at(-1).match(/^(\d+(?:\.\d+)?)-/)?.[1];
        assert.equal(directoryChapter?.split('.').map(Number).join('.'), chapter, 'Preview chapter must match manuscript directory');
        assert(!Object.hasOwn(routeOverrides, chapter), 'Duplicate preview chapter');
        routeOverrides[chapter] = document.routeId;
        if (document.guideSourceId) {
          assert.equal(document.sourceId, document.guideSourceId, 'Series upgrade must preserve guide source identity');
          guideUpgrades[chapter] = { routeId: document.routeId, sourceId: document.guideSourceId };
        } else assert(!document.sourceId, 'New series source identity is derived, not overridden');
      } else {
        assert(!document.chapter, 'Standalone preview cannot declare a chapter');
        assert(!Object.hasOwn(standalone, document.path), 'Duplicate preview document');
        standalone[document.path] = { routeId: document.routeId, sourceId: document.sourceId, guideSourceId: document.guideSourceId };
      }
      if (document.sectionNotes) sectionNotes[document.routeId] = document.sectionNotes;
    }
    git(snapshot, ['init', '-q']);
    git(snapshot, ['config', 'user.name', 'Local Preview']);
    git(snapshot, ['config', 'user.email', 'preview@example.test']);
    git(snapshot, ['add', '.']);
    git(snapshot, ['commit', '-qm', 'Local-only preview input snapshot']);
    const sha = git(snapshot, ['rev-parse', 'HEAD']).trim();
    trustedSources.push({ id: specification.id, routePrefix: specification.id, localOnly: true, inputRevision: revision ?? evidence.inputs.filter(record => record.sourceId === specification.id).map(record => record.sha256).join(','), ...(specification.series ? { seriesId: specification.series.id, aliases: specification.series.aliases ?? [], guideUpgrades, routeOverrides } : { standalone }) });
    checkouts[specification.id] = { directory: snapshot, sha };
  }
  const omittedSeries = manuscriptSources
    .filter(source => source.seriesId && !registeredSources.some(active => active.seriesId === source.seriesId))
    .map(source => `src/content/series/${source.seriesId}.md`);
  for (const path of ['src', 'scripts', 'tests', 'docs', 'public', 'package.json', 'package-lock.json', 'astro.config.mjs', 'tsconfig.json', '.nvmrc']) {
    await cp(join(project, path), join(site, path), { recursive: true, filter: path => ![...(prepareSite ? [] : omittedSeries), 'src/generated', 'public/writing-lab', 'public/writing-lab-assets'].some(excluded => path === join(project, excluded)) });
  }
  if (prepareSite) await prepareSite(site);
  // A comparison preview may replace a site-owned publication ONLY in this
  // noindex disposable copy. Never leave two competing full bodies in a route.
  for (const specification of config.sources) for (const document of specification.documents) {
    const path = join(site, 'src/content/articles', `${document.routeId}.md`);
    const existing = await readFile(path, 'utf8').catch(error => { if (error.code === 'ENOENT') return undefined; throw error; });
    if (document.guideSourceId && (!existing || matter(existing).data.fullText)) {
      const { sourceId = document.guideSourceId, summary = '本机对照预览。' } = existing ? matter(existing).data : {};
      await writeFile(path, matter.stringify('本机对照预览。\n', { sourceId, summary }));
    }
  }
  for (const series of previewSeries) {
    const { id, aliases, ...metadata } = series;
    assert(!previewSeries.some(other => other !== series && other.id === id), 'Duplicate preview series');
    const path = join(site, 'src/content/series', `${id}.md`);
    // A private series cannot silently replace any existing editorial series.
    const handle = await open(path, 'wx');
    try { await handle.writeFile(matter.stringify('本机候选预览；未授权公开发布。\n', { ...metadata, authorFeed: true, chapters: [] })); }
    finally { await handle.close(); }
  }
  await symlink(join(project, 'node_modules'), join(site, 'node_modules'), 'dir');
  // Only this disposable copy sees local-only sources. Production CLI rejects them.
  const registry = join(site, 'src/data/manuscript-sources.ts');
  await writeFile(registry, `${await readFile(registry, 'utf8')}\n// Disposable preview only: replace the entire registry with the selected registered and local-only sources; not publishable.\nmanuscriptSources.splice(0, manuscriptSources.length, ...(${JSON.stringify(trustedSources, null, 2)} satisfies ManuscriptSource[]));\n`);
  const manifest = await syncWritingLab({ checkouts, trustedSources, outputRoot: site, localPreview: true, sectionNotes });
  evidence.sources = manifest.sources;
  for (const [url, bytes] of linkedInputs) {
    const path = join(site, 'public', url);
    await mkdir(dirname(path), { recursive: true });
    await writeFile(path, bytes);
  }
  // Normal check/build intentionally resync and reject local-only sources. The
  // preview copy has an explicit frozen-input build lane, not an env allowlist.
  const pkg = JSON.parse(await readFile(join(site, 'package.json'), 'utf8'));
  delete pkg.scripts.dev;
  pkg.scripts.check = 'astro check'; pkg.scripts.build = 'astro build';
  pkg.scripts.preview = 'node scripts/serve-local-preview.mjs --directory .';
  await writeFile(join(site, 'package.json'), JSON.stringify(pkg, null, 2) + '\n');
  // Mark every private HTML page noindex, including 404, and never contact a host.
  const layout = join(site, 'src/layouts/BaseLayout.astro');
  const layoutText = await readFile(layout, 'utf8');
  assert(layoutText.includes('noindex = false'), 'Preview noindex insertion point changed');
  await writeFile(layout, layoutText.replace('noindex = false', 'noindex = true'));
  await writeFile(join(site, 'public/robots.txt'), 'User-agent: *\nDisallow: /\n');
  if (verify) {
    const env = { ...process.env, WRITING_LAB_SOURCE_DIR: '', WRITING_LAB_SOURCE_SHA: '', WRITING_LAB_CHECKOUTS: JSON.stringify(checkouts) };
    for (const command of ['check', 'build', 'test:site:structure']) {
      const result = spawnSync('npm', ['run', command], { cwd: site, env, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
      const log = `${command.replace(':', '-')}.log`;
      await writeFile(join(root, log), result.stdout + result.stderr);
      evidence.commands.push({ command, status: result.status, log });
      await writeFile(join(root, 'evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
      assert.equal(result.status, 0, `Preview ${command} failed: ${join(root, log)}`);
    }
  }
  await writeFile(join(root, 'evidence.json'), JSON.stringify(evidence, null, 2) + '\n');
  await writeFile(join(root, 'OPEN.md'), `# Local-only preview\n\nNever deploy this directory. Sources and assets are not publication-cleared.\n\nStart from the delivery checkout with its .nvmrc Node version:\n\n\`\`\`sh\nnpm --prefix '${site}' run preview -- --port ${port}\n# Stop with Ctrl-C in the serving terminal.\n\`\`\`\n\nOpen http://127.0.0.1:${port}/writing/articles/${config.sources[0].documents[0].routeId}/\n\nThe production allowlist is unchanged. Original input bytes and evidence are beside this file.\n`);
  return { root, site, manifest, evidence };
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  assert(args.length === 4 && args[0] === '--config' && args[2] === '--output', 'Usage: node scripts/preview-manuscripts.mjs --config <private-json> --output <new-external-directory>');
  await previewManuscripts(JSON.parse(await readFile(resolve(args[1]), 'utf8')), args[3]);
}
