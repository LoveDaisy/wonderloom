import { lstat, mkdir, mkdtemp, readFile, realpath, rename, rm, writeFile, readdir, cp } from 'node:fs/promises';
import { basename, dirname, extname, join, relative, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import matter from 'gray-matter';
import { parseMainRef } from './check-deployment.mjs';
import { createReadingImageGenerator, readingImageAttributes, readingAttributeHtml, visualImageInfo } from './lib/writing-lab/reading-images.mjs';
import { slug } from 'github-slugger';
import { manuscriptIdentity, compareChapters } from '../src/data/article-identities.ts';
import { manuscriptSources } from '../src/data/manuscript-sources.ts';
import { pinnedSourceSha } from './lib/manuscript-revision.mjs';
import { contentSources } from '../src/data/content-sources.ts';
import { insertSectionExperiments } from './lib/writing-lab/section-experiments.mjs';
import { enhanceArticleReading } from './lib/writing-lab/article-reading.mjs';
import { insertSectionNotes } from './lib/writing-lab/section-notes.mjs';
import { isPublishedManuscript } from './lib/writing-lab/publication.mjs';
import { applyEdits, escapeHtml, normalizeMathFences, parseMarkdown, rewriteLinks, selectManuscriptImages, richFigureCaption, stripPublicationScaffolding, tableImageEdits } from './lib/writing-lab/convert.mjs';

const projectRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const pointerHeader = 'version https://git-lfs.github.com/spec/v1';
const hash = (body) => createHash('sha256').update(body).digest('hex');
const git = (args, cwd, encoding = 'utf8') => execFileSync('git', ['-c', 'core.hooksPath=/dev/null', ...args], { cwd, encoding, maxBuffer: 64 * 1024 * 1024, timeout: 120000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_LFS_SKIP_SMUDGE: '1' }, stdio: ['ignore', 'pipe', 'pipe'] });
export function validateAssetBytes(body, committed) {
  if (body.subarray(0, 64).toString().startsWith(pointerHeader)) throw new Error('LFS pointer used as an image');
  if (committed.subarray(0, 64).toString().startsWith(pointerHeader)) {
    const text = committed.toString();
    const oid = text.match(/^oid sha256:([0-9a-f]{64})$/m)?.[1];
    const size = text.match(/^size (\d+)$/m)?.[1];
    if (!oid || !size || Number(size) !== body.length || oid !== hash(body)) throw new Error('LFS OID or size mismatch');
  } else if (!body.equals(committed)) throw new Error('Image differs from committed blob');
}
function chapterFrom(file, data) {
  const match = basename(dirname(file)).match(/^(\d+(?:\.\d+)?)-/);
  if (!match) throw new Error(`Published manuscript lacks chapter directory: ${file}`);
  const chapter = match[1].split('.').map(Number).join('.');
  const published = String(data.published ?? '').match(/漫谈\((\d+(?:\.\d+)?)/)?.[1];
  if (published && published !== chapter) throw new Error(`Chapter conflicts with published identity: ${file}`);
  return chapter;
}
async function safeFile(root, path, tracked) {
  const absolute = resolve(root, path), canonical = await realpath(absolute);
  if (!absolute.startsWith(`${root}/`) || canonical !== absolute || !tracked.has(relative(root, absolute)) || !(await lstat(absolute)).isFile()) throw new Error(`Untracked, symlinked or escaping source file: ${path}`);
  return absolute;
}
const historicalKey = (value) => {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password) throw new Error(`Invalid historical URL: ${value}`);
  url.search = ''; url.hash = '';
  return url.href.replace(/\/$/, '');
};
function setUnique(map, key, route, context) {
  if (map.has(key) && map.get(key) !== route) throw new Error(`${context} conflict: ${key}`);
  map.set(key, route);
}
function validateRegistry(sources, localPreview) {
  const ids = new Set(), series = new Set(), prefixes = new Set();
  if (!sources.some(source => source.id === 'ice-halos' && !source.localOnly && source.seriesId === 'ice-halos')) throw new Error('Missing primary manuscript source: ice-halos');
  for (const source of sources) {
    pinnedSourceSha(source);
    if (!!source.seriesId === !!source.standalone) throw new Error('Source must declare either a series or standalone manuscripts');
    const entries = Object.entries(source.standalone ?? {});
    if (source.standalone && !entries.length) throw new Error('Empty standalone source');
    if (!source.seriesId && (source.aliases?.length || source.guideUpgrades || source.routeOverrides)) throw new Error('Standalone sources cannot declare series aliases or chapter overrides');
    for (const [path] of entries) if (path.startsWith('/') || path.split('/').some(part => part === '..' || part === '.') || !path.endsWith('.md')) throw new Error('Invalid standalone source path');
    for (const value of [source.id, source.seriesId, source.routePrefix, ...Object.values(source.routeOverrides ?? {}), ...Object.values(source.guideUpgrades ?? {}).flatMap(value => [value.routeId, value.sourceId]), ...entries.flatMap(([, entry]) => [entry.routeId, entry.sourceId, entry.guideSourceId, entry.seriesId])].filter(value => value !== undefined)) {
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value)) throw new Error(`Invalid source identifier: ${value}`);
    }
    if (source.publicationKind !== undefined && source.publicationKind !== 'historical-publication') throw new Error('Invalid publication kind');
    if (source.localOnly && source.publicationKind) throw new Error('Historical publications cannot use the private preview adapter');
    if (source.localOnly) {
      if (!localPreview || source.repository) throw new Error('Local-only sources require the isolated preview API and no public repository');
    } else {
      const url = new URL(source.repository);
      if (url.protocol !== 'https:' || url.username || url.password || url.search || url.hash || source.repository.endsWith('/') || source.repository.endsWith('.git')) throw new Error('Trusted repository must be a canonical HTTPS URL');
    }
    if (ids.has(source.id) || (source.seriesId && series.has(source.seriesId)) || prefixes.has(source.routePrefix)) throw new Error('Duplicate trusted source, series or route prefix');
    ids.add(source.id); if (source.seriesId) series.add(source.seriesId); prefixes.add(source.routePrefix);
    for (const chapter of [...Object.keys(source.routeOverrides ?? {}), ...Object.keys(source.guideUpgrades ?? {})]) manuscriptIdentity(source, chapter);
  }
}

// The function is pure with respect to environment configuration. Only the CLI
// reads checkout pointers; callers cannot discover/authorize a repository via env.
export async function syncWritingLab({ sourceDirectory, expectedSha, checkouts = {}, trustedSources = manuscriptSources, outputRoot = projectRoot, localPreview = false, sectionNotes = {} } = {}) {
  outputRoot = resolve(outputRoot);
  if (localPreview) {
    const canonical = await realpath(outputRoot);
    if (canonical === projectRoot || canonical.startsWith(`${projectRoot}/`) || await readFile(join(canonical, '.wonderloom-local-preview'), 'utf8') !== 'local-only\n') throw new Error('Preview requires a marked isolated site outside the delivery tree');
  }
  const roots = ['src/generated/writing-lab', 'public/writing-lab-assets', 'public/writing-lab'].map(path => join(outputRoot, path));
  const temporarySources = [];
  let readingImages;
  let stage;
  // Failed runs cannot leave an apparently valid previous generated snapshot.
  for (const root of roots) { await rm(root, { recursive: true, force: true }); await rm(`${root}.staging`, { recursive: true, force: true }); }
  try {
    validateRegistry(trustedSources, localPreview);
    if (sourceDirectory || expectedSha) checkouts = { ...checkouts, 'ice-halos': { directory: sourceDirectory, sha: expectedSha } };
    for (const id of Object.keys(checkouts)) if (!trustedSources.some(source => source.id === id)) throw new Error(`Unknown manuscript source: ${id}`);
    const guides = [];
    for (const name of (await readdir(join(projectRoot, 'src/content/articles'))).filter(path => path.endsWith('.md'))) {
      const guide = matter(await readFile(join(projectRoot, 'src/content/articles', name), 'utf8'));
      const record = contentSources.find(source => source.id === guide.data.sourceId);
      guides.push({ id: guide.data.sourceId, ...record, routeId: basename(name, '.md') });
    }
    const candidates = [], snapshots = [];
    for (const config of trustedSources) {
      const checkout = checkouts[config.id] ?? {};
      let source = checkout.directory, expected = checkout.sha, temporary = false;
      if (expected && !/^[0-9a-f]{40}$/.test(expected)) throw new Error('Invalid source SHA');
      const pinned = pinnedSourceSha(config);
      if (pinned && expected && expected !== pinned) throw new Error(`Pinned source SHA mismatch: ${config.id}`);
      expected = pinned ?? expected;
      if (config.localOnly && (!source || !expected)) throw new Error('Preview source requires a fixed local checkout and SHA');
      if (!source) {
        if (!expected) expected = parseMainRef(git(['ls-remote', '--refs', config.repository, 'refs/heads/main'], projectRoot));
        source = await mkdtemp(join(tmpdir(), 'wonderloom-writing-lab-'));
        temporarySources.push(source); temporary = true;
        git(['init', '-q', source], projectRoot);
        git(['remote', 'add', 'origin', config.repository], source);
        git(['fetch', '--depth=1', 'origin', expected], source);
        git(['checkout', '--detach', expected], source);
      }
      source = await realpath(resolve(source));
      if (!config.localOnly) {
        let origin;
        try { origin = git(['remote', 'get-url', 'origin'], source).trim().replace(/\.git$/, ''); }
        catch { throw new Error(`Source origin missing: ${config.id}`); }
        if (origin !== config.repository) throw new Error(`Source origin mismatch: ${config.id}`);
      }
      if (git(['status', '--porcelain'], source).trim()) throw new Error('Manuscript source must be a clean checkout');
      const sourceSha = git(['rev-parse', 'HEAD'], source).trim();
      if (!/^[0-9a-f]{40}$/.test(sourceSha) || (expected && sourceSha !== expected)) throw new Error('Source SHA mismatch');
      const entries = git(['ls-tree', '-r', '-z', sourceSha], source).split('\0').filter(Boolean).map(row => { const [header, path] = row.split('\t'); return { path, mode: header.split(' ')[0] }; });
      const tracked = new Set(entries.filter(entry => entry.mode === '100644' || entry.mode === '100755').map(entry => entry.path));
      const snapshot = { config, source, sourceSha, tracked, temporary };
      snapshots.push(snapshot);
      const local = [];
      for (const path of [...tracked].filter(path => path.endsWith('.md')).sort()) {
        const file = await safeFile(source, path, tracked);
        const bytes = await readFile(file), committed = git(['show', `${sourceSha}:${path}`], source, null);
        if (!bytes.equals(committed)) throw new Error(`Manuscript differs from committed blob: ${path}`);
        const parsed = matter(bytes.toString());
        // The private adapter explicitly selects and snapshots preview inputs.
        // Production vetoes run before identity, links or any asset reads.
        if (config.localOnly
          ? parsed.data.type !== 'directors-cut' || parsed.data.status !== 'preview'
          : !isPublishedManuscript(parsed.data, config.publicationKind)) continue;
        if (config.publicationKind && (!/^[a-f0-9]{64}$/.test(parsed.data.snapshotDigest ?? '') || typeof parsed.data.historicalUpdated !== 'string' || !parsed.data.historicalUpdated.trim())) throw new Error('Historical publication lacks frozen snapshot provenance');
        if (config.standalone && !Object.hasOwn(config.standalone, path)) throw new Error(`Unregistered standalone manuscript: ${path}`);
        const chapter = config.seriesId ? chapterFrom(file, parsed.data) : config.standalone?.[path]?.chapter;
        const derived = config.seriesId ? manuscriptIdentity(config, chapter) : undefined;
        const allowed = config.standalone?.[path] ?? (derived ? { routeId: derived.id, sourceId: derived.contentSourceId, seriesId: config.seriesId, chapter } : undefined);
        if (allowed) {
          for (const key of ['routeId', 'sourceId', 'seriesId', 'chapter']) {
            const expectedValue = key === 'seriesId' ? (allowed.seriesId ?? config.seriesId) : allowed[key];
            if ((config.frontmatterIdentity || Object.hasOwn(parsed.data, key)) && parsed.data[key] !== expectedValue) throw new Error(`Manuscript ${key} mismatch: ${path}`);
          }
        }
        for (const [key, pattern] of [['firstPublished', /^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/], ['revised', /^\d{4}-\d{2}-\d{2}$/]]) {
          if (Object.hasOwn(parsed.data, key) && (typeof parsed.data[key] !== 'string' || !pattern.test(parsed.data[key]))) throw new Error(`Invalid publication metadata: ${path} (${key})`);
        }
        if ((Object.hasOwn(parsed.data, 'summary') || config.frontmatterIdentity) && (typeof parsed.data.summary !== 'string' || !parsed.data.summary.trim())) throw new Error(`Invalid publication metadata: ${path} (summary)`);
        if (config.frontmatterIdentity && !Object.hasOwn(parsed.data, 'revised')) throw new Error(`Invalid publication metadata: ${path} (revised required)`);
        const identityKey = config.seriesId ? chapter : path, title = parsed.content.match(/^#\s+(.+)$/m)?.[1]?.trim();
        if (!title) throw new Error(`Published manuscript lacks H1: ${path}`);
        local.push({ ...snapshot, file, path, raw: parsed.content, data: parsed.data, chapter, identityKey, ...manuscriptIdentity(config, identityKey), title });
      }
      if (config.seriesId) local.sort((a, b) => compareChapters(a.chapter, b.chapter));
      const selectionKind = config.localOnly ? 'preview directors-cut' : `published ${config.publicationKind ?? 'directors-cut'}`;
      if (config.standalone && Object.keys(config.standalone).some(path => !local.some(article => article.path === path))) throw new Error(`Missing standalone manuscript: ${config.id} (${selectionKind})`);
      if (!local.length) throw new Error(`No ${selectionKind} manuscripts: ${config.id}`);
      candidates.push(...local);
    }
    if (new Set(candidates.map(article => article.id)).size !== candidates.length) throw new Error('Duplicate author route');
    if (new Set(candidates.map(article => article.contentSourceId)).size !== candidates.length) throw new Error('Duplicate author source identity');
    const historic = new Map();
    for (const record of contentSources) {
      const guide = guides.find(guide => guide.id === record.id);
      setUnique(historic, historicalKey(record.url), guide ? `/writing/articles/${guide.routeId}/` : candidates.some(article => article.contentSourceId === record.id) ? `/writing/articles/${candidates.find(article => article.contentSourceId === record.id).id}/` : record.url, 'Historical URL');
    }
    for (const article of candidates) {
      const standalone = article.config.standalone?.[article.path];
      const upgrade = article.config.guideUpgrades?.[article.chapter] ?? (standalone?.guideSourceId ? { sourceId: standalone.guideSourceId } : undefined);
      const guide = guides.find(guide => guide.routeId === article.id);
      const manual = contentSources.find(source => source.id === article.contentSourceId);
      if (upgrade) {
        if (!manual || (guide && guide.id !== upgrade.sourceId) || article.contentSourceId !== upgrade.sourceId || article.data.url !== manual.url) throw new Error(`Guide upgrade historical identity mismatch: ${article.id}`);
      } else if (manual || (guide && (guide.id !== article.contentSourceId || article.config.routeOverrides?.[article.chapter] !== article.id))) throw new Error(`Unapproved guide/source replacement: ${article.id}`);
      if (article.data.url) setUnique(historic, historicalKey(article.data.url), `/writing/articles/${article.id}/`, 'Historical URL');
    }
    const wikis = new Map();
    for (const { config } of snapshots) {
      const wiki = new Map();
      for (const guide of guides) for (const alias of [guide.title, guide.routeId].filter(Boolean)) setUnique(wiki, alias, `/writing/articles/${guide.routeId}/`, 'Wiki alias');
      for (const entry of trustedSources.filter(entry => entry.seriesId)) for (const alias of entry.aliases ?? []) setUnique(wiki, alias, `/writing/${entry.seriesId}/`, 'Wiki alias');
      // Preserve the shared manual aliases after removing migrated guide shells.
      for (const article of candidates) {
        const record = contentSources.find(record => record.id === article.contentSourceId);
        if (record) for (const alias of [record.title, article.id]) setUnique(wiki, alias, `/writing/articles/${article.id}/`, 'Wiki alias');
      }
      // Unqualified manuscript names resolve only inside their owning source.
      const local = candidates.filter(article => article.config.id === config.id);
      for (const article of local) {
        for (const alias of [article.title, article.path.replace(/\.md$/, ''), String(article.data.published ?? '').replace(/^\[\[|\]\]$/g, '')]) if (alias) setUnique(wiki, alias, `/writing/articles/${article.id}/`, 'Wiki alias');
      }
      // Repeated generic filenames are legal in separate chapter directories.
      // Keep precise aliases; never resolve an ambiguous basename by scan order.
      const ambiguous = new Set();
      for (const article of local) {
        const alias = basename(article.file, '.md'), route = `/writing/articles/${article.id}/`;
        if (wiki.has(alias) && wiki.get(alias) !== route) ambiguous.add(alias);
        else wiki.set(alias, route);
      }
      wikis.set(config.id, { wiki, ambiguous });
    }
    stage = await mkdtemp(join(tmpdir(), 'wonderloom-publication-'));
    const stageRoots = ['generated', 'assets', 'provenance'].map(path => join(stage, path));
    await mkdir(join(stageRoots[0], 'articles'), { recursive: true });
    await mkdir(stageRoots[2], { recursive: true });
    const sources = snapshots.map(({ config, sourceSha }) => ({ id: config.id, ...(config.seriesId ? { seriesId: config.seriesId } : {}), ...(config.localOnly ? { localOnly: true, inputRevision: config.inputRevision } : { sourceRepository: config.repository }), sourceSha }));
    const primary = sources.find(source => source.id === 'ice-halos');
    // Keep the halo freshness/deployment protocol's top-level keys compatible.
    const manifest = { ...(primary ? { sourceRepository: primary.sourceRepository, sourceSha: primary.sourceSha } : {}), sources, articles: [] };
    for (const article of candidates) {
      const { config, source, sourceSha, tracked, temporary } = article;
      const { wiki, ambiguous } = wikis.get(config.id);
      const resolveWiki = target => {
        const [name, fragment] = target.split('#'), alias = name.replace(/\.md$/, '');
        if (ambiguous.has(alias)) throw new Error(`Ambiguous wiki basename; use a full manuscript path: ${alias}`);
        const route = wiki.get(alias);
        return route ? route + (fragment ? `#${slug(fragment)}` : '') : undefined;
      };
      const resolveExternal = url => {
        if (!/^[a-z]+:|^\/\//i.test(url)) {
          const resolved = new URL(url, `https://manuscript.invalid/${article.path}`);
          const path = decodeURIComponent(resolved.pathname.slice(1));
          if (path.endsWith('.md')) {
            const target = candidates.find(target => target.config.id === config.id && target.path === path);
            if (!target) throw new Error(`Unselected relative manuscript link: ${url}`);
            return `/writing/articles/${target.id}/${resolved.search}${resolved.hash}`;
          }
          return undefined;
        }
        let key; try { key = historicalKey(url); } catch { return undefined; }
        const route = historic.get(key), fragment = new URL(url).hash;
        // A link to this article's historical edition (e.g. an omitted figure)
        // must not turn into a circular link to the edition missing that image.
        return route && route !== `/writing/articles/${article.id}/` ? route + fragment : undefined;
      };
      let output = rewriteLinks(stripPublicationScaffolding(normalizeMathFences(article.raw)), resolveWiki, resolveExternal);
      output = insertSectionNotes(output, sectionNotes[article.id] ?? config.sectionNotes?.[article.id]);
      const experiments = config.sectionExperiments?.[article.id];
      output = insertSectionExperiments(output, experiments);
      const selection = selectManuscriptImages(output), images = selection.images, edits = [], resources = [];
      output = selection.markdown;
      readingImages ??= createReadingImageGenerator({ assetsRoot: stageRoots[1], cacheRoot: join(outputRoot, '.astro/reading-images') });
      for (const node of images) {
        if (/^[a-z]+:|^\/\//i.test(node.url)) throw new Error(`External article image must be imported to the source repository: ${node.url}`);
        const assetPath = relative(source, resolve(dirname(article.file), decodeURIComponent(node.url)));
        const file = await safeFile(source, assetPath, tracked);
        const committed = git(['show', `${sourceSha}:${assetPath}`], source, null);
        let body = await readFile(file);
        if (temporary && committed.toString().startsWith(pointerHeader)) {
          body = execFileSync('git', ['-c', 'core.hooksPath=/dev/null', 'lfs', 'smudge', '--', assetPath], { cwd: source, input: committed, maxBuffer: 64 * 1024 * 1024, timeout: 120000, env: { ...process.env, GIT_LFS_SKIP_SMUDGE: '0', GIT_TERMINAL_PROMPT: '0' }, stdio: ['pipe', 'pipe', 'pipe'] });
        }
        validateAssetBytes(body, committed);
        const sha256 = hash(body), info = await visualImageInfo(body);
        const extensions = { png: '.png', jpg: '.jpg', jpeg: '.jpg', gif: '.gif', webp: '.webp', svg: '.svg', avif: '.avif' };
        if (!extensions[info.type]) throw new Error(`Unsupported image format: ${assetPath}`);
        // Halo URLs are a published compatibility contract; reject a mismatch.
        const extension = config.id === 'ice-halos' ? extname(file).toLowerCase() : extensions[info.type];
        if (config.id === 'ice-halos' && !(extension === extensions[info.type] || info.type === 'jpg' && extension === '.jpeg')) throw new Error(`Published halo image extension mismatch: ${assetPath}`);
        if (!info.width || !info.height) throw new Error(`Invalid image dimensions: ${assetPath}`);
        // Preserve already-published halo asset URLs; new sources own a namespace.
        const path = `${config.id === 'ice-halos' ? '' : `${config.id}/`}original/${sha256}${extension}`;
        await mkdir(dirname(join(stageRoots[1], path)), { recursive: true });
        await writeFile(join(stageRoots[1], path), body);
        const url = `/writing-lab-assets/${path}`;
        const resource = { sourcePath: assetPath, original: url, sha256, bytes: body.length, width: info.width, height: info.height, type: info.type };
        Object.assign(resource, await readingImages(body, resource));
        resources.push(resource);
        const alt = node.alt?.trim() || `${article.title} · 配图 ${images.indexOf(node) + 1}`;
        const tableContext = selection.tableImages.get(node);
        if (tableContext) {
          edits.push(...tableImageEdits(node, tableContext, { url, alt, width: info.width, height: info.height, attributes: readingImageAttributes(resource, { columns: tableContext.columns }) }));
          continue;
        }
        const attributes = readingAttributeHtml(readingImageAttributes(resource));
        const caption = richFigureCaption(output, node, target => target === node.url ? url : target);
        if (caption) edits.push({ start: caption.start, end: caption.end, value: `\n\n<figure><a href="${url}"><img${attributes} alt="${escapeHtml(alt)}" width="${info.width}" height="${info.height}" loading="lazy" decoding="async" /></a><figcaption>${caption.html}</figcaption></figure>\n\n` });
        else edits.push({ start: node.position.start.offset, end: node.position.end.offset, value: `\n\n<figure><img${attributes} alt="${escapeHtml(alt)}" width="${info.width}" height="${info.height}" loading="lazy" decoding="async" /><figcaption>${node.alt ? `${escapeHtml(node.alt)} · ` : ''}<a href="${url}">查看原图</a></figcaption></figure>\n\n` });
      }
      output = applyEdits(output, edits);
      output = rewriteLinks(output, undefined, target => {
        if (/^[a-z]+:|^\//i.test(target)) return undefined;
        const resolved = new URL(target, `https://manuscript.invalid/${article.path}`);
        const path = decodeURIComponent(resolved.pathname.slice(1));
        const resource = resources.find(resource => resource.sourcePath === path);
        return resource ? resource.original + resolved.search + resolved.hash : undefined;
      });
      if (config.readerArticles?.includes(article.id)) output = enhanceArticleReading(output, { id: article.id, resources });
      const textNode = parseMarkdown(stripPublicationScaffolding(article.raw)).children.find(node => node.type === 'paragraph');
      const getText = node => node.value ?? (node.children ?? []).map(getText).join('');
      const summary = article.data.summary ?? (textNode ? getText(textNode).slice(0, 180) : '作者稿全文。');
      const localSourceUrl = `/writing-lab/preview-sources/${config.id}/${hash(Buffer.from(article.path))}.txt`;
      if (config.localOnly) {
        await mkdir(dirname(join(stageRoots[2], localSourceUrl.replace('/writing-lab/', ''))), { recursive: true });
        await writeFile(join(stageRoots[2], localSourceUrl.replace('/writing-lab/', '')), git(['show', `${sourceSha}:${article.path}`], source, null));
      }
      const record = { ...(experiments ? { sectionAnchors: experiments.map(({ heading, id }) => ({ heading, id })) } : {}), id: article.id, manuscriptSourceId: config.id, seriesId: config.seriesId ?? config.standalone?.[article.path]?.seriesId, firstPublished: article.data.firstPublished, revised: article.data.revised, contentSourceId: article.contentSourceId, guideSourceId: config.guideUpgrades?.[article.chapter]?.sourceId ?? config.standalone?.[article.path]?.guideSourceId, chapter: article.chapter, localOnly: config.localOnly, title: article.title, ...(config.publicationKind ? { publicationKind: config.publicationKind, historicalSnapshotDigest: article.data.snapshotDigest, historicalUpdated: article.data.historicalUpdated } : {}), historicalUrl: article.data.url, sourcePath: article.path, sourceDigest: hash(git(['show', `${sourceSha}:${article.path}`], source, null)), sourceUrl: config.localOnly ? localSourceUrl : `${config.repository}/blob/${sourceSha}/${article.path.split('/').map(encodeURIComponent).join('/')}`, sourceSha, summary, resources };
      manifest.articles.push(record);
      const frontmatter = Object.entries(record).filter(([, value]) => value !== undefined).map(([key, value]) => `${key}: ${JSON.stringify(value)}`).join('\n');
      await writeFile(join(stageRoots[0], 'articles', `${article.id}.md`), `---\n${frontmatter}\n---\n${output}`);
    }
    await writeFile(join(stageRoots[0], 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
    const provenance = { ...(primary ? { sourceRepository: primary.sourceRepository, sourceSha: primary.sourceSha } : {}), sources: sources.map(source => {
      const articles = manifest.articles.filter(article => article.manuscriptSourceId === source.id);
      return { ...source, articleCount: articles.length, resourceCount: new Set(articles.flatMap(article => article.resources.map(resource => resource.sha256))).size };
    }), articleCount: manifest.articles.length, resourceCount: new Set(manifest.articles.flatMap(article => article.resources.map(resource => resource.sha256))).size };
    await writeFile(join(stageRoots[2], 'source.json'), JSON.stringify(provenance, null, 2) + '\n');
    await mkdir(stageRoots[1], { recursive: true });
    for (let index = 0; index < roots.length; index++) { await mkdir(dirname(roots[index]), { recursive: true }); await cp(stageRoots[index], `${roots[index]}.staging`, { recursive: true }); await rename(`${roots[index]}.staging`, roots[index]); }
    console.log(`Writing-Lab sync: ${sources.map(source => `${source.id}@${source.sourceSha}`).join(', ')} · ${provenance.articleCount} articles · ${provenance.resourceCount} assets`);
    return manifest;
  } catch (error) {
    for (const root of roots) { await rm(root, { recursive: true, force: true }); await rm(`${root}.staging`, { recursive: true, force: true }); }
    throw error;
  } finally {
    if (stage) await rm(stage, { recursive: true, force: true });
    for (const source of temporarySources) await rm(source, { recursive: true, force: true });
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  Promise.resolve().then(() => syncWritingLab({
    sourceDirectory: process.env.WRITING_LAB_SOURCE_DIR,
    expectedSha: process.env.WRITING_LAB_SOURCE_SHA,
    checkouts: process.env.WRITING_LAB_CHECKOUTS ? JSON.parse(process.env.WRITING_LAB_CHECKOUTS) : {},
  })).catch(error => { console.error(`Writing-Lab sync failed: ${error.message}`); process.exitCode = 1; });
}
