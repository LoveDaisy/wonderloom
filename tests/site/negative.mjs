import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import matter from 'gray-matter';
import { readingPaths } from '../../src/data/content-network.ts';
import { compareChapters } from '../../src/data/article-identities.ts';
import { isProjectLinkTarget } from '../../src/data/project-link.ts';

// All mutations live in a disposable copy, never in production dist or source.
const project = new URL('../../', import.meta.url);
const fixture = await mkdtemp(join(tmpdir(), 'wonderloom-site-gates-'));
const original = (path) => new URL(path, project);
const checker = join(fixture, 'scripts/check-site.mjs');
const designChecker = join(fixture, 'scripts/check-design-tokens.mjs');
const local = (path) => join(fixture, path);
const check = (script = checker) => spawnSync(process.execPath, [script], { encoding: 'utf8' });
let rejected = 0;
async function mustReject(path, pattern, message, replacement = '') {
  const file = local(path);
  const baseline = await readFile(file, 'utf8');
  assert.match(baseline, pattern, `fixture missing: ${message}`);
  try {
    await writeFile(file, baseline.replace(pattern, replacement));
    const result = check();
    assert.notEqual(result.status, 0, `${message}: checker accepted broken invariant`);
    assert.match(result.stderr, message, `${message}: failed for an unrelated reason`);
    rejected++;
  } finally {
    await writeFile(file, baseline);
  }
}
try {
  await mkdir(local('scripts'), { recursive: true });
  await mkdir(local('src/generated/writing-lab'), { recursive: true });
  await symlink(original('node_modules').pathname, local('node_modules'), 'dir');
  for (const path of ['dist', 'src/data', 'src/content', 'src/styles']) await cp(original(path), local(path), { recursive: true });
  for (const path of ['package.json', 'src/generated/writing-lab/manifest.json', 'scripts/check-site.mjs', 'scripts/check-design-tokens.mjs']) await cp(original(path), local(path));
  const baseline = check();
  assert.equal(baseline.status, 0, baseline.stderr);

  await mustReject('dist/about/index.html', /<h1\b[^>]*>[\s\S]*?<\/h1>/, /expected exactly one h1/);
  await mustReject('dist/about/index.html', /(<h1\b)/, /expected exactly one h1/, '<h1>Duplicate</h1>$1');
  await mustReject('dist/about/index.html', /<link rel="canonical"[^>]+>/, /unexpected canonical URL/);
  await mustReject('dist/404.html', /<meta name="robots"[^>]+>/, /must be noindex/);
  await mustReject('dist/about/index.html', /href="\/writing\/"/, /missing target/, 'href="/missing-structural-target/"');
  await mustReject('dist/about/index.html', /href="\/writing\/"/, /missing anchor/, 'href="/writing/#missing-anchor"');
  await mustReject('dist/about/index.html', /href="\/writing\/"/, /empty or placeholder link/, 'href="#"');
  await mustReject('dist/index.html', /<img\b[^>]*>/, /image needs alt text/, '<img src="/favicon.svg" width="10" height="10">');
  await mustReject('dist/index.html', /<img\b[^>]*>/, /image needs dimensions/, '<img src="/favicon.svg" alt="Probe" width="0" height="10">');
  await mustReject('dist/index.html', /(<img\b)/, /missing target/, '$1 srcset="/missing-image.webp 2x"');
  const firstPath = readingPaths[0];
  await mustReject('dist/explore/index.html', /<li><a\b[^>]*data-work="[^"]+"[^>]*>[\s\S]*?<\/a><\/li>/, new RegExp(`explore: ${firstPath.id} stations changed`));
  await mustReject('dist/explore/index.html', /<header class="cx-path[^>]*>[\s\S]*?<\/header>/, /visible reading path links changed/);
  await mustReject('dist/explore/index.html', /<section class="cx-topics\b[^>]*>[\s\S]*?<\/section>/, /visible topic links changed/);
  await mustReject('dist/projects/index.html', /<article class="loom-project-row"[\s\S]*?<\/article>/, /visible project identities\/order changed/);

  const manifestPath = local('src/generated/writing-lab/manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const articleFiles = await readdir(local('src/content/articles'));
  const externalId = articleFiles.map(file => file.replace(/\.md$/, '')).find(id => !manifest.articles.some(article => article.id === id));
  const externalPage = `dist/writing/articles/${externalId}/index.html`;
  await mustReject(externalPage, / id="article-guide"/, /article guide missing/);
  await mustReject(externalPage, /本站提供编辑导读；完整文章仍发布在知乎。/, /external source boundary missing/);
  await mustReject(externalPage, /(<section[^>]*id="article-source"[\s\S]*?<a href=")[^"]+/, /external source link differs from content/, '$1https://example.invalid/other-source');
  const author = manifest.articles.find(article => !articleFiles.includes(`${article.id}.md`));
  const authorPage = `dist/writing/articles/${author.id}/index.html`;
  await mustReject(authorPage, / id="article-full"/, /local full text missing/);
  await mustReject(authorPage, /(<p class="article-source-line">)[\s\S]*?<\/p>/, /author source boundary differs from manifest/, '$1</p>');
  const withToc = (await Promise.all(manifest.articles.map(async article => ({ id: article.id, html: await readFile(local(`dist/writing/articles/${article.id}/index.html`), 'utf8') })))).find(article => article.html.includes('class="article-toc article-toc-desktop"'));
  if (withToc) await mustReject(`dist/writing/articles/${withToc.id}/index.html`, /<nav class="article-toc article-toc-desktop"[\s\S]*?<\/nav>/, /article TOC missing/);
  if (author.resources.length) await mustReject(authorPage, /<a href="\/writing-lab-assets\/original\/[^"]+">[\s\S]*?<\/a>/, /original-image link missing/);

  // One representative of the shared project/demo template, not duplicated
  // project-specific prose or image-byte mutation inventories.
  const projectFiles = await readdir(local('src/content/projects'));
  const projectEntries = await Promise.all(projectFiles.map(async file => ({ id: file.replace(/\.md$/, ''), data: matter(await readFile(local(`src/content/projects/${file}`), 'utf8')).data })));
  const demoProject = projectEntries.find(entry => entry.data.demo);
  const projectPage = `dist/projects/${demoProject.id}/index.html`;
  const demoPage = `dist/projects/${demoProject.id}/demo/index.html`;
  const withMedia = projectEntries.find(entry => entry.data.media);
  if (withMedia) {
    const mediaPage = `dist/projects/${withMedia.id}/index.html`;
    await mustReject(mediaPage, /<figure class="research-figure[^>]*>[\s\S]*?<\/figure>/, /figures differ from content/);
    const wrongAsset = '/favicon.svg'; // An existing asset, not a missing-file counterexample.
    await mustReject(mediaPage, /(<figure class="research-figure[\s\S]*?<img\b[^>]*src=")[^"]+/, /displayed figure differs from declared media/, `$1${wrongAsset}`);
    await mustReject(mediaPage, /(<a class="figure-image" href=")[^"]+/, /original figure differs from declared media/, `$1${wrongAsset}`);
  }
  await mustReject(projectPage, /(<aside class="loom-project-resources"[\s\S]*?href=")[^"]+/, /project resources differ from content/, '$1https://example.invalid/repository');
  await mustReject(demoPage, /<iframe\b[^>]*><\/iframe>/, /expected exactly one iframe/);
  await mustReject(demoPage, /(<iframe\b[^>]*src=")[^"]+/, /iframe source differs from content/, '$1https://example.invalid/demo/');
  await mustReject(demoPage, /(<iframe\b[^>]*?) title="[^"]+"/, /iframe needs an accessible name/, '$1');
  if (demoProject.data.demo.allowFullscreen ?? true) {
    await mustReject(demoPage, / allow="fullscreen"/, /fullscreen permission differs from content/);
  } else {
    await mustReject(demoPage, /<iframe\b/, /fullscreen permission differs from content/, '<iframe allow="fullscreen"');
  }
  // Optional media and explicit fullscreen opt-out are valid data changes.
  const sourcePath = local(`src/content/projects/${demoProject.id}.md`);
  const sourceText = await readFile(sourcePath, 'utf8');
  const projectText = await readFile(local(projectPage), 'utf8');
  const demoText = await readFile(local(demoPage), 'utf8');
  try {
    const parsed = matter(sourceText);
    delete parsed.data.media;
    parsed.data.demo.allowFullscreen = false;
    await writeFile(sourcePath, matter.stringify(parsed.content, parsed.data));
    await writeFile(local(projectPage), projectText.replace(/<figure class="research-figure[^>]*>[\s\S]*?<\/figure>/, ''));
    await writeFile(local(demoPage), demoText.replace(/ allow="fullscreen"/, ''));
    const optional = check();
    assert.equal(optional.status, 0, `valid optional media/fullscreen changes rejected: ${optional.stderr}`);
  } finally {
    await writeFile(sourcePath, sourceText);
    await writeFile(local(projectPage), projectText);
    await writeFile(local(demoPage), demoText);
  }
  await mustReject(demoPage, /(<a[^>]*href=")\/projects\/[^/]+\/("[^>]*>← 返回项目)/, /fixed project return links required/, '$1/projects/$2');
  await mustReject('dist/writing/ice-halos/index.html', /(<p class="loom-chapter-count">)\d+/, /chapter count differs from source/, '$199999');
  await mustReject('dist/writing/ice-halos/index.html', /第 \d+\.\d+ 篇 · 番外/, /chapter\/supplement labels differ from source/, 'Missing supplement label');

  const retiredRoute = local('dist/directions/obsolete/index.html');
  await mkdir(local('dist/directions/obsolete'), { recursive: true });
  await cp(local('dist/about/index.html'), retiredRoute);
  try { assert.match(check().stderr, /retired artifact remains/); rejected++; }
  finally { await rm(local('dist/directions'), { recursive: true }); }

  const css = local('src/styles/site-loom-content.css');
  const baselineCss = await readFile(css, 'utf8');
  assert(baselineCss.includes('font: var(--type-body)/var(--leading-body) var(--cy-song);'));
  try {
    await writeFile(css, baselineCss.replace('font: var(--type-body)/var(--leading-body) var(--cy-song);', 'font: 17px/1.9 var(--cy-song);'));
    const result = check(designChecker);
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, /font must use semantic typography tokens/);
    rejected++;
  } finally { await writeFile(css, baselineCss); }

  // Positive evolution probe: a new chapter AND supplement must be accepted
  // without updating gate code, network membership or any manual registry.
  const changed = new Map();
  const remember = async path => { if (!changed.has(path)) changed.set(path, await readFile(path, 'utf8')); return changed.get(path); };
  const sorted = [...manifest.articles].sort((a, b) => compareChapters(a.chapter, b.chapter));
  const next = String(Number(sorted.at(-1).chapter.split('.')[0]) + 1);
  const additions = [next, `${next}.1`].map(chapter => ({ ...author, id: `halo-${chapter.replace('.', '-')}`, chapter }));
  const template = await readFile(local(`dist/writing/articles/${author.id}/index.html`), 'utf8');
  try {
    await remember(manifestPath);
    await writeFile(manifestPath, JSON.stringify({ ...manifest, articles: [...manifest.articles, ...additions] }));
    for (const article of additions) {
      const output = local(`dist/writing/articles/${article.id}`);
      await mkdir(output, { recursive: true });
      await writeFile(join(output, 'index.html'), template.replaceAll(author.id, article.id));
    }
    const seriesPage = local('dist/writing/ice-halos/index.html');
    const seriesHtml = await remember(seriesPage);
    const listItem = seriesHtml.match(/<ol class="loom-thread-list">(<li>[\s\S]*?<\/li>)/)?.[1];
    assert(listItem, 'chapter evolution fixture missing');
    const addedItems = additions.map(article => listItem.replace(/href="[^"]+"/, `href="/writing/articles/${article.id}/"`).replace(/(<span class="loom-thread-number">)[\s\S]*?<\/span>/, `$1第 ${article.chapter} 篇${article.chapter.includes('.') ? ' · 番外' : ''}</span>`)).join('');
    await writeFile(seriesPage, seriesHtml.replace(`${manifest.articles.length} 篇文章`, `${manifest.articles.length + additions.length} 篇文章`).replace(/(<ol class="loom-thread-list">[\s\S]*?)(<\/ol>)/, `$1${addedItems}$2`));
    for (const path of ['dist/index.html', 'dist/writing/index.html']) {
      const file = local(path);
      const html = await remember(file);
      await writeFile(file, html.replaceAll(`已写 ${manifest.articles.length} 篇`, `已写 ${manifest.articles.length + additions.length} 篇`));
    }
    const evolved = check();
    assert.equal(evolved.status, 0, `new chapter/supplement broke data-driven gate: ${evolved.stderr}`);
  } finally {
    for (const [path, text] of changed) await writeFile(path, text);
    for (const article of additions) await rm(local(`dist/writing/articles/${article.id}`), { recursive: true, force: true });
  }

  const config = await readFile(original('src/content.config.ts'), 'utf8');
  assert.match(config, /url: z\.string\(\)\.refine\(isProjectLinkTarget/, 'project links must use shared URL contract');
  for (const field of ['sourceUrl', 'historicalUrl']) assert.match(config, new RegExp(`${field}: publicUrl`), `${field} must stay HTTPS-only`);
  for (const accepted of ['https://example.com/demo/', 'https:/\\example.com/demo/', '/projects/example/demo/']) assert.equal(isProjectLinkTarget(accepted), true);
  for (const rejected of ['//evil.example/demo', '/\\evil.example', 'javascript:alert(1)', 'http://example.com/', '']) assert.equal(isProjectLinkTarget(rejected), false);
  assert.equal(check().status, 0, 'restored fixture failed site check');
  assert.equal(check(designChecker).status, 0, 'restored fixture failed design check');
  assert.equal(check(original('scripts/check-site.mjs').pathname).status, 0, 'production check observed fixture mutation');
  console.log(`${rejected} isolated structural counterexamples rejected; new chapter + supplement accepted; production unchanged.`);
} finally {
  await rm(fixture, { recursive: true, force: true });
}
