import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cp, mkdir, mkdtemp, readFile, readdir, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import matter from 'gray-matter';
import { readingPaths, relations } from '../../src/data/content-network.ts';
import { writingGroups } from '../../src/data/writing.ts';
import { compareChapters } from '../../src/data/article-identities.ts';
import { isProjectLinkTarget } from '../../src/data/project-link.ts';
import { checkPublicationIdentities, migrationSnapshot } from '../../scripts/lib/writing-lab/publication-identities.mjs';
import { demoUrl } from '../../src/lib/demo.ts';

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
  await mkdir(local('scripts/lib/writing-lab'), { recursive: true });
  await mkdir(local('src/generated/writing-lab'), { recursive: true });
  await symlink(original('node_modules').pathname, local('node_modules'), 'dir');
  for (const path of ['dist', 'src/lib', 'src/data', 'src/content', 'src/styles', 'scripts/lib', 'src/generated/writing-lab/articles']) await cp(original(path), local(path), { recursive: true });
  for (const path of ['package.json', 'src/generated/writing-lab/manifest.json', 'scripts/check-site.mjs', 'scripts/check-design-tokens.mjs']) await cp(original(path), local(path));
  const baseline = check();
  assert.equal(baseline.status, 0, baseline.stderr);

  await mustReject('dist/about/index.html', /<h1\b[^>]*>[\s\S]*?<\/h1>/, /expected exactly one h1/);
  await mustReject('dist/about/index.html', /(<h1\b)/, /expected exactly one h1/, '<h1>Duplicate</h1>$1');
  const preview = JSON.parse(await readFile(local('src/generated/writing-lab/manifest.json'), 'utf8')).sources.some(source => source.localOnly);
  if (preview) await mustReject('dist/about/index.html', /<meta name="robots"[^>]+>/, /must be noindex/);
  else await mustReject('dist/about/index.html', /<link rel="canonical"[^>]+>/, /unexpected canonical URL/);
  await mustReject('dist/404.html', /<meta name="robots"[^>]+>/, /must be noindex/);
  await mustReject('dist/about/index.html', /href="\/writing\/"/, /missing target/, 'href="/missing-structural-target/"');
  await mustReject('dist/about/index.html', /href="\/writing\/"/, /missing anchor/, 'href="/writing/#missing-anchor"');
  await mustReject('dist/about/index.html', /href="\/writing\/"/, /empty or placeholder link/, 'href="#"');
  await mustReject('dist/index.html', /<img\b[^>]*>/, /image needs alt text/, '<img src="/favicon.svg" width="10" height="10">');
  await mustReject('dist/index.html', /<img\b[^>]*>/, /image needs dimensions/, '<img src="/favicon.svg" alt="Probe" width="0" height="10">');
  await mustReject('dist/index.html', /<img\b[^>]*>/, /image needs dimensions/, '<img src="/favicon.svg" alt="K>0 与 K<0" width="0" height="10">');
  await mustReject('dist/index.html', /(<img\b)/, /missing target/, '$1 srcset="/missing-image.webp 2x"');
  await mustReject('dist/about/index.html', /<meta property="og:image"[^>]+>/, /sharing image missing/);
  await mustReject('dist/about/index.html', /(<meta property="og:image" content=")[^"]+/, /missing target/, '$1https://wonderloom.space/missing-share-image.png');
  await mustReject('dist/explore/index.html', /<article class="reader-trail" id="trail-time"[\s\S]*?<\/article>/, /explore: time entrances differ/);
  const firstPath = readingPaths[0];
  await mustReject('dist/explore/index.html', /<li><a\b[^>]*data-work="[^"]+"[^>]*>[\s\S]*?<\/a><\/li>/, new RegExp(`explore: ${firstPath.id} stations changed`));
  await mustReject('dist/explore/index.html', /<header class="cx-path[^>]*>[\s\S]*?<\/header>/, /visible reading path links changed/);
  await mustReject('dist/explore/index.html', /<section class="cx-topics\b[^>]*>[\s\S]*?<\/section>/, /visible topic links changed/);
  await mustReject('dist/explore/index.html', /(<button[^>]*data-topic=""[^>]*>)/, /topic filters must have graph nodes/, '<button data-topic="morphogenesis">万物成形</button>$1');
  await mustReject('dist/explore/topics/morphogenesis/index.html', /(<section[^>]*id="topic-works")/, /empty or missing topic paths section/, '<section id="topic-paths"></section>$1');
  for (const path of readingPaths) {
    await mustReject(`dist/explore/paths/${path.id}/index.html`, /<p class="loom-path-transition">[\s\S]*?<\/p>/, /transition missing or differs from data/);
    await mustReject(`dist/explore/paths/${path.id}/index.html`, /(<p class="loom-path-transition"><span>[^<]*<\/span>)[\s\S]*?<\/p>/, /transition missing or differs from data/, '$1Unrelated pivot</p>');
    if (path.companion) {
      await mustReject(`dist/explore/paths/${path.id}/index.html`, /<aside id="path-companion">[\s\S]*?<\/aside>/, /companion entrance missing/);
      await mustReject('dist/explore/index.html', /<p class="cx-companion">[\s\S]*?<\/p>/, /companion entrance missing/);
    }
  }
  await mustReject('dist/writing/index.html', /(<li data-reading-state="full">[\s\S]*?<a class="loom-entry-action"[^>]*>)[\s\S]*?<\/a>/, /action must distinguish hosted text from external guide/, '$1读导读与来源</a>');
  await mustReject('dist/writing/index.html', / data-reading-state="full"/, /reading states missing/);
  await mustReject('dist/writing/index.html', /本站全文/, /hosted series state missing/);
  await mustReject('dist/writing/index.html', /(<h3><a href="\/writing\/colour-space-spectral-rendering\/">[\s\S]*?<span class="loom-series-status">)[\s\S]*?<\/span>/, /hosted series state missing/, '$1已写 3 篇</span>');
  await mustReject('dist/index.html', /读本站全文/, /reading action differs from availability/, '读本站导读');
  await mustReject('dist/index.html', /(<a href="\/writing\/articles\/spectral-rendering\/"[^>]*>读本站全文：光谱渲染<\/a>)/, /sources differ from availability/, '$1<p class="cy-station-source">出处：<a href="https://zhuanlan.zhihu.com/p/24312022">旧出处</a></p>');
  await mustReject('dist/writing/articles/drawing-light/index.html', /原发于 <time[^>]*>[^<]+<\/time> · /, /publication timeline differs from content/);
  await mustReject('dist/writing/articles/drawing-light/index.html', /datetime="2018-07"/, /publication time semantics differ from content/, 'datetime="2026-12"');
  // All real series now contain multiple articles. Exercise the single-article
  // branch with a positive synthetic row, then corrupt that same row in isolation.
  const checkerText = await readFile(checker, 'utf8');
  await writeFile(checker, checkerText + `\nassertSeriesState('<span class="loom-series-status">单篇探索</span>', { data: { authorFeed: false } }, [{ href: '/synthetic-single/' }], 'synthetic single');\n`);
  assert.equal(check().status, 0, 'synthetic single-article positive control failed');
  await mustReject('scripts/check-site.mjs', /(<span class="loom-series-status">单篇探索<\/span>)/, /single exploration must not use tally strip/, '<span class="cy-ticks" aria-hidden="true"><i></i></span>$1');
  await writeFile(checker, checkerText);
  await mustReject('dist/projects/index.html', /<article class="loom-project-row"[\s\S]*?<\/article>/, /visible project identities\/order changed/);
  const localLoom = 'dist/writing/articles/spectral-rendering/index.html';
  const fullSiteArticle = matter(await readFile(local('src/generated/writing-lab/articles/spectral-rendering.md'), 'utf8')).data.revised;
  if (fullSiteArticle) {
    await mustReject(localLoom, / id="article-full"/, /local full text missing/);
    await mustReject(localLoom, /<figure>[\s\S]*?<\/figure>/, /article figure lost/);
    await mustReject(localLoom, /<figcaption>[\s\S]*?<\/figcaption>/, /rich figure caption changed/);
    await mustReject(localLoom, /<annotation encoding="application\/x-tex">[\s\S]*?<\/annotation>/, /article formula lost/);
    await mustReject(localLoom, /(<article class="article-prose">)/, /article platform or scaffolding leaked/, '$1<a href="https://zhuanlan.zhihu.com/p/24312022">阅读全文</a>');
    await mustReject(localLoom, /(<article class="article-prose">)/, /article platform or scaffolding leaked/, '$1<a href="https://zhuanlan.zhihu.com/p/25311770">阅读原文</a>');
    const referenceFile = local(localLoom);
    const referenceBaseline = await readFile(referenceFile, 'utf8');
    try {
      await writeFile(referenceFile, referenceBaseline.replace('<article class="article-prose">', '<article class="article-prose"><p>参考《<a href="https://zhuanlan.zhihu.com/p/25311770">星野摄影降噪（2）：对齐叠加</a>》中的射影变换。</p>'));
      const legitimateReference = check();
      assert.equal(legitimateReference.status, 0, legitimateReference.stderr);
    } finally {
      await writeFile(referenceFile, referenceBaseline);
    }
  }
  await mustReject('dist/about/index.html', /(<main id="main"[^>]*>)/, /platform redirect remains/, '$1<a href="https://link.zhihu.com/?target=https%3A%2F%2Fexample.test">Reference</a>');
  await mustReject('dist/about/index.html', /(<main id="main"[^>]*>)/, /platform column portal remains/, '$1<a href="https://www.zhihu.com/column/OpticPhantasm">Column</a>');
  await mustReject(localLoom, /(<li data-relation="[^"]+"[^>]*>[\s\S]*?<p>)[\s\S]*?<\/p>/, /full relationship explanation changed/, '$1Truncated reason</p>');
  await mustReject(localLoom, /(<div class="ar-row"[^>]*data-station=")\d+/, /real local station changed/, '$199');
  await mustReject(localLoom, /(<div class="ar-row" data-id=")[^"]+/, /local loom includes missing or unrelated works/, '$1project:lumice-integral');
  await mustReject(localLoom, /(<details class="ar-all") open/, /complete no-JS relation list missing/, '$1');

  const manifestPath = local('src/generated/writing-lab/manifest.json');
  const manifest = JSON.parse(await readFile(manifestPath, 'utf8'));
  const articleFiles = await readdir(local('src/content/articles'));
  // Production currently has no external-only guide. Build a fully synthetic
  // guide and provenance in this fixture, retaining the external-boundary gate.
  const unusedSource = { id: 'external-guide-source', title: 'Guide probe', url: 'https://example.test/guide' };
  const sourceData = await readFile(local('src/data/content-sources.ts'), 'utf8');
  const externalId = 'external-guide-probe';
  const externalPage = `dist/writing/articles/${externalId}/index.html`;
  const guideFile = local(`src/content/articles/${externalId}.md`);
  const writingData = await readFile(local('src/data/writing.ts'), 'utf8');
  const writingHtml = await readFile(local('dist/writing/index.html'), 'utf8');
  const guideHtml = (await readFile(local('dist/about/index.html'), 'utf8'))
    .replaceAll('https://wonderloom.space/about/', `https://wonderloom.space/writing/articles/${externalId}/`)
    .replace(/(<main id="main"[^>]*>)[\s\S]*?<\/main>/, `$1<h1>Guide probe</h1><section id="article-guide"><h2>导读</h2></section><section id="article-source"><h2>阅读原文</h2><p>本站提供编辑导读；完整文章仍发布在原出处。</p><a href="${unusedSource.url}">阅读原文</a></section></main>`);
  try {
    await writeFile(local('src/data/content-sources.ts'), sourceData.replace('export const contentSources: SourceRecord[] = [', `export const contentSources: SourceRecord[] = [\n  ${JSON.stringify(unusedSource)},`));
    await mkdir(local(`dist/writing/articles/${externalId}`), { recursive: true });
    await writeFile(guideFile, matter.stringify('A deliberately external-only guide.', { sourceId: unusedSource.id, summary: 'Guide fixture' }));
    await writeFile(local(externalPage), guideHtml);
    await writeFile(local('src/data/writing.ts'), writingData.replace(writingGroups[0].ids[0], `article:${externalId}`));
    await writeFile(local('dist/writing/index.html'), writingHtml.replace(/<li data-reading-state="full">[\s\S]*?<\/li>/, `<li data-reading-state="guide"><div><h3><a href="/writing/articles/${externalId}/">Guide probe</a></h3></div><a class="loom-entry-action" href="/writing/articles/${externalId}/">读导读与来源</a></li>`));
    const guideBaseline = check();
    assert.equal(guideBaseline.status, 0, guideBaseline.stderr);
    await mustReject(externalPage, / id="article-guide"/, /article guide missing/);
    await mustReject(externalPage, /本站提供编辑导读；完整文章仍发布在原出处。/, /external source boundary missing/);
    await mustReject(externalPage, /(<section[^>]*id="article-source"[\s\S]*?<a href=")[^"]+/, /external source link differs from content/, '$1https://example.invalid/other-source');
    await mustReject('dist/writing/index.html', /(<li data-reading-state="guide">[\s\S]*?<a class="loom-entry-action"[^>]*>)[\s\S]*?<\/a>/, /action must distinguish hosted text from external guide/, '$1开始阅读</a>');
  } finally {
    await rm(guideFile, { force: true });
    await rm(local(`dist/writing/articles/${externalId}`), { recursive: true, force: true });
    await writeFile(local('src/data/content-sources.ts'), sourceData);
    await writeFile(local('src/data/writing.ts'), writingData);
    await writeFile(local('dist/writing/index.html'), writingHtml);
  }
  // Attributed, wrapped paper figures retain the same independent image gate.
  const paperPage = 'dist/writing/articles/mountains-2/index.html';
  const paperArticle = manifest.articles.find(article => article.id === 'mountains-2');
  await mustReject(paperPage, /<figure\b[^>]*data-paper-figure[^>]*>[\s\S]*?<\/figure>/, /article figure lost/);
  await mustReject(paperPage, /(<figure\b[^>]*data-paper-figure[^>]*>[\s\S]*?<a href=")[^"]+/, /figure original differs from author resource/, `$1${paperArticle.resources[0].original}`);
  const author = manifest.articles.find(article => !articleFiles.includes(`${article.id}.md`));
  const authorPage = `dist/writing/articles/${author.id}/index.html`;
  const fallbackAuthor = manifest.articles.find(article => !relations.some(edge => edge.from === `article:${article.id}` || edge.to === `article:${article.id}`));
  assert(fallbackAuthor, 'series continuation fixture missing');
  await mustReject(`dist/writing/articles/${fallbackAuthor.id}/index.html`, /<section\b[^>]*id="related-works"[\s\S]*?<\/section>/, /series continuation missing/);
  await mustReject(`dist/writing/articles/${fallbackAuthor.id}/index.html`, /(<a\b[^>]*data-work-id=")[^"]+/, /direct relationships differ from data/, '$1project:wrong');
  await mustReject(authorPage, / id="article-full"/, /local full text missing/);
  await mustReject(authorPage, /(<article class="article-prose">)/, /version portal remains/, '$1<a href="https://example.test/">查看作者源稿</a>');
  const withToc = (await Promise.all(manifest.articles.map(async article => ({ id: article.id, html: await readFile(local(`dist/writing/articles/${article.id}/index.html`), 'utf8') })))).find(article => article.html.includes('class="article-toc article-toc-desktop"'));
  if (withToc) await mustReject(`dist/writing/articles/${withToc.id}/index.html`, /<nav class="article-toc article-toc-desktop"[\s\S]*?<\/nav>/, /article TOC missing/);
  if (author.resources.length) await mustReject(authorPage, /<a href="\/writing-lab-assets\/(?:[^/]+\/)?original\/[^"]+">[\s\S]*?<\/a>/, /original-image link missing/);

  const responsiveAuthor = manifest.articles.find(article => article.resources.some(resource => resource.variants?.length));
  const responsive = responsiveAuthor.resources.find(resource => resource.variants?.length);
  const responsivePage = `dist/writing/articles/${responsiveAuthor.id}/index.html`;
  const escapedDisplay = responsive.display.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  await mustReject(responsivePage, new RegExp(`src="${escapedDisplay}"`), /differs from author resource/, `src="${responsive.original}"`);
  await mustReject(responsivePage, / srcset="[^"]+"/, /reading srcset differs/);
  await mustReject(responsivePage, /sizes="auto, /, /actual layout/, 'sizes="');

  // One representative of the shared project/exhibit template.
  const projectFiles = await readdir(local('src/content/projects'));
  const projectEntries = await Promise.all(projectFiles.map(async file => ({ id: file.replace(/\.md$/, ''), data: matter(await readFile(local(`src/content/projects/${file}`), 'utf8')).data })));
  const homepageProject = projectEntries.find(entry => entry.data.homepage);
  if (homepageProject) {
    await mustReject(`dist/projects/${homepageProject.id}/index.html`, /<nav class="project-actions"[\s\S]*?<\/nav>/, /opening homepage missing/);
    await mustReject('dist/projects/index.html', new RegExp(`(<article class="loom-project-row" id="project-${homepageProject.id}"[\\s\\S]*?href=")${homepageProject.data.homepage.url.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`), /project index homepage missing/, '$1https://example.invalid/');
  }
  const demoProject = projectEntries.find(entry => entry.data.demo);
  const projectPage = `dist/projects/${demoProject.id}/index.html`;
  const withMedia = projectEntries.find(entry => entry.data.media);
  if (withMedia) {
    const mediaPage = `dist/projects/${withMedia.id}/index.html`;
    await mustReject(mediaPage, /<figure class="research-figure[^>]*>[\s\S]*?<\/figure>/, /figures differ from content/);
    const wrongAsset = '/favicon.svg'; // Existing asset: not a missing-file counterexample.
    await mustReject(mediaPage, /(<figure class="research-figure[\s\S]*?<img\b[^>]*src=")[^"]+/, /displayed figure differs from declared media/, `$1${wrongAsset}`);
    await mustReject(mediaPage, /(<a class="figure-image" href=")[^"]+/, /original figure differs from declared media/, `$1${wrongAsset}`);
  }
  await mustReject(projectPage, /(<aside class="loom-project-resources"[\s\S]*?href=")[^"]+/, /project resources differ from content/, '$1https://example.invalid/repository');
  await mustReject(projectPage, /<nav class="project-actions"[\s\S]*?<\/nav>/, /primary direct demo\/reading actions differ from content/);
  await mustReject(projectPage, /(<a class="project-launch" href="[^"]+)\?from=wonderloom/, /primary direct demo\/reading actions differ from content/, '$1?from=other');
  await mustReject(projectPage, /(<section class="project-experiments"[\s\S]*?<a href=")[^"]+/, /experiment deep links differ from content/, '$1https://example.invalid/?from=wonderloom');
  await mustReject(projectPage, /(<section class="project-experiments"[\s\S]*?<li>)[\s\S]*?<\/li>/, /experiment deep links differ from content/, '$1</li>');
  await mustReject(projectPage, /(<section class="project-experiments"[\s\S]*?<a\b[^>]*>)[\s\S]*?<\/a>/, /experiment questions differ from content/, '$1Different question</a>');
  await mustReject(projectPage, /<nav class="work-context"[\s\S]*?<\/nav>/, /work context differs from network/);
  await mustReject(projectPage, /(<section id="related-works"[\s\S]*?<a\b[^>]*data-work-id=")[^"]+/, /direct relationships differ from data/, '$1project:wrong');
  await mustReject(projectPage, /(<section class="physics-ladder"[\s\S]*?<h3>[\s\S]*?<\/span>)[\s\S]*?<\/h3>/, /physics ladder order differs from content/, '$1Wrong layer</h3>');
  await mustReject(projectPage, /(<a class="project-launch" href=")[^"]+/, /stale demo wrapper link/, `$1/projects/${demoProject.id}/demo/`);
  await mustReject('dist/index.html', /(<a href="https:\/\/[^"]+)\?from=wonderloom/, /home: folds missing/, '$1?from=other');

  // A missing hero and optional experiment list are valid; ladder remains intact.
  const sourcePath = local(`src/content/projects/${demoProject.id}.md`);
  const sourceText = await readFile(sourcePath, 'utf8');
  const projectText = await readFile(local(projectPage), 'utf8');
  try {
    const parsed = matter(sourceText);
    delete parsed.data.media;
    delete parsed.data.demo.experiments;
    await writeFile(sourcePath, matter.stringify(parsed.content, parsed.data));
    await writeFile(local(projectPage), projectText.replace(/<figure class="research-figure[^>]*>[\s\S]*?<\/figure>/, '').replace(/<section class="project-experiments"[\s\S]*?<\/section>/, ''));
    const optional = check();
    assert.equal(optional.status, 0, `valid optional media/experiment changes rejected: ${optional.stderr}`);
  } finally {
    await writeFile(sourcePath, sourceText);
    await writeFile(local(projectPage), projectText);
  }
  const retiredDemo = local(`dist/projects/${demoProject.id}/demo`);
  await mkdir(retiredDemo, { recursive: true });
  await cp(local(projectPage), join(retiredDemo, 'index.html'));
  try { assert.match(check().stderr, /retired demo artifact remains/); rejected++; }
  finally { await rm(retiredDemo, { recursive: true }); }
  assert.equal(demoUrl('https://example.com/demo/'), 'https://example.com/demo/?from=wonderloom');
  assert.equal(demoUrl('https://example.com/demo/?view=sky#controls', 'du=0&from=other&name=a%26b'), 'https://example.com/demo/?view=sky&from=wonderloom&du=0&name=a%26b#controls');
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
  const haloArticles = manifest.articles.filter(article => article.seriesId === 'ice-halos');
  const sorted = [...haloArticles].sort((a, b) => compareChapters(a.chapter, b.chapter));
  const next = String(Number(sorted.at(-1).chapter.split('.')[0]) + 1);
  const additions = [next, `${next}.1`].map(chapter => ({ ...author, id: `halo-${chapter.replace('.', '-')}`, contentSourceId: `halo-${chapter.replace('.', '-')}`, chapter }));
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
    await writeFile(seriesPage, seriesHtml.replace(`${haloArticles.length} 篇文章`, `${haloArticles.length + additions.length} 篇文章`).replace(/(<ol class="loom-thread-list">[\s\S]*?)(<\/ol>)/, `$1${addedItems}$2`));
    for (const path of ['dist/index.html', 'dist/writing/index.html']) {
      const file = local(path);
      const html = await remember(file);
      await writeFile(file, html.replaceAll(`已写 ${haloArticles.length} 篇`, `已写 ${haloArticles.length + additions.length} 篇`));
    }
    if (!preview) {
      const evolvedManifest = JSON.parse(await readFile(manifestPath, 'utf8'));
      evolvedManifest.sources.find(source => source.id === 'ice-halos').sourceSha = 'f'.repeat(40);
      await checkPublicationIdentities(evolvedManifest, fixture);
      await assert.rejects(checkPublicationIdentities({ ...evolvedManifest, articles: evolvedManifest.articles.filter(article => article.id !== 'halo-1') }, fixture), /missing baseline ice-halos/);
      await assert.rejects(checkPublicationIdentities({ ...evolvedManifest, articles: [...manifest.articles, { ...additions[0], id: 'halo-wrong' }] }, fixture), /ice-halos chapter\/route mismatch/);
      await assert.rejects(checkPublicationIdentities({ ...evolvedManifest, articles: evolvedManifest.articles.filter(article => article.id !== 'folds-1') }, fixture), /missing baseline folds/);
      await assert.rejects(checkPublicationIdentities({ ...evolvedManifest, articles: [...evolvedManifest.articles, { ...evolvedManifest.articles.find(article => article.id === 'folds-4'), id: 'folds-wrong', chapter: '5' }] }, fixture), /folds chapter\/route mismatch/);
      const frozen = JSON.parse(await readFile(manifestPath, 'utf8'));
      frozen.sources = frozen.sources.map(source => ({ ...source, sourceSha: migrationSnapshot[source.id] ?? source.sourceSha }));
      await assert.rejects(checkPublicationIdentities(frozen, fixture), /exactly 27 articles/);
    }
    const evolved = check();
    assert.equal(evolved.status, 0, `new chapter/supplement broke data-driven gate: ${evolved.stderr}`);
  } finally {
    for (const [path, text] of changed) await writeFile(path, text);
    for (const article of additions) await rm(local(`dist/writing/articles/${article.id}`), { recursive: true, force: true });
  }

  const config = await readFile(original('src/content.config.ts'), 'utf8');
  assert.match(config, /url: z\.string\(\)\.refine\(isProjectLinkTarget/, 'project links must use shared URL contract');
  assert.match(config, /historicalUrl: publicUrl/, 'historical URL must stay HTTPS-only');
  assert.match(config, /isManuscriptSourceUrl\(value.sourceUrl, value.localOnly\)/, 'source URL must use the shared publication/preview boundary');
  for (const accepted of ['https://example.com/demo/', 'https:/\\example.com/demo/', '/projects/example/demo/']) assert.equal(isProjectLinkTarget(accepted), true);
  for (const rejected of ['//evil.example/demo', '/\\evil.example', 'javascript:alert(1)', 'http://example.com/', '']) assert.equal(isProjectLinkTarget(rejected), false);
  assert.equal(check().status, 0, 'restored fixture failed site check');
  assert.equal(check(designChecker).status, 0, 'restored fixture failed design check');
  assert.equal(check(original('scripts/check-site.mjs').pathname).status, 0, 'production check observed fixture mutation');
  console.log(`${rejected} isolated structural counterexamples rejected; new chapter + supplement accepted; production unchanged.`);
} finally {
  await rm(fixture, { recursive: true, force: true });
}
