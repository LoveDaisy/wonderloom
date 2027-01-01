import assert from 'node:assert/strict';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, join, parse, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import matter from 'gray-matter';
import ts from 'typescript';
import { readingPaths, relations, topics } from '../src/data/content-network.ts';
import { home } from '../src/data/home.ts';
import { projectOrder } from '../src/data/projects.ts';
import { writingGroups } from '../src/data/writing.ts';
import { sourceById, withChapterSources } from '../src/data/content-sources.ts';
import { compareChapters } from '../src/data/article-identities.ts';
import { parseMarkdown } from './lib/writing-lab/convert.mjs';
import { visit } from 'unist-util-visit';
import katex from 'katex';
import { checkReadingImageTag } from '../src/lib/reading-images.mjs';
import { mathOptions } from './lib/writing-lab/math-options.mjs';

// Read the independent build output against its source declarations. Editorial
// text, catalogue membership and image bytes are not frozen engineering contracts.
const project = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const root = join(project, 'dist');
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (await Promise.all(entries.map((entry) => entry.isDirectory()
    ? walk(join(dir, entry.name)) : join(dir, entry.name)))).flat();
}
async function collection(name) {
  const directory = join(project, 'src/content', name);
  return Promise.all((await readdir(directory)).filter(file => file.endsWith('.md')).sort().map(async file => ({
    id: file.slice(0, -3), data: matter(await readFile(join(directory, file), 'utf8')).data,
  })));
}
const [projects, series, guides, manifest] = await Promise.all([
  collection('projects'), collection('series'), collection('articles'),
  readFile(join(project, 'src/generated/writing-lab/manifest.json'), 'utf8').then(JSON.parse),
]);
const authors = manifest.articles;
// Image modules need Astro's asset loader, so inspect their declarations rather
// than executing or transpiling media.ts. No image names or byte digests are pinned.
const mediaSource = ts.createSourceFile('media.ts', await readFile(join(project, 'src/data/media.ts'), 'utf8'), ts.ScriptTarget.Latest, true);
const imageImports = new Map(mediaSource.statements.filter(ts.isImportDeclaration).map(node => [node.importClause?.name?.text, node.moduleSpecifier.text]));
const mediaDeclaration = mediaSource.statements.filter(ts.isVariableStatement).flatMap(node => [...node.declarationList.declarations]).find(node => node.name.getText(mediaSource) === 'media');
let mediaObject = mediaDeclaration.initializer;
while (ts.isAsExpression(mediaObject) || ts.isSatisfiesExpression(mediaObject)) mediaObject = mediaObject.expression;
assert(ts.isObjectLiteralExpression(mediaObject), 'media: expected a declared media object');
const mediaAssets = new Map(mediaObject.properties.map(property => {
  const image = property.initializer.properties.find(field => field.name.getText(mediaSource) === 'image');
  if (!image) {
    const value = name => property.initializer.properties.find(field => field.name.getText(mediaSource) === name)?.initializer.text;
    const article = authors.find(article => article.id === value('articleId'));
    const matches = article?.resources.filter(resource => resource.sourcePath.endsWith('/' + value('asset')));
    assert.equal(matches?.length, 1, `media: missing or ambiguous generated original for ${property.name.getText(mediaSource)}`);
    return [property.name.getText(mediaSource), { original: matches[0].original, resource: matches[0] }];
  }
  const asset = imageImports.get(image.initializer.getText(mediaSource));
  assert(asset, `media: missing image import for ${property.name.getText(mediaSource)}`);
  return [property.name.getText(mediaSource), parse(asset)];
}));
function assertFigures(html, expected, context) {
  const figures = [...html.matchAll(/<figure class="research-figure figure-([^"]+)"[\s\S]*?<\/figure>/g)];
  assert.deepEqual(figures.map(([, id]) => id), expected, `${context}: figures differ from content`);
  for (const [figure, id] of figures) {
    const asset = mediaAssets.get(id);
    assert(asset, `${context}: unknown media ${id}`);
    const original = decode(figure.match(/<a class="figure-image" href="([^"]+)"/)?.[1] ?? '');
    const displayed = decode(figure.match(/<img\b[^>]*\bsrc="([^"]+)"/)?.[1] ?? '');
    if (asset.original) {
      assert.equal(original, asset.original, `${context}: generated original differs from author resource`);
      checkReadingImageTag(figure.match(/<img\b(?:[^"'>]|"[^"]*"|'[^']*')*>/)[0], asset.resource, context);
    } else {
      assert(original.startsWith(`/_astro/${asset.name}.`) && original.endsWith(asset.ext), `${context}: original figure differs from declared media`);
      assert(displayed.startsWith(`/_astro/${asset.name}.`), `${context}: displayed figure differs from declared media`);
    }
    assert(htmlText(figure.match(/<figcaption>([\s\S]*?)<\/figcaption>/)?.[1] ?? ''), `${context}: figure caption missing`);
  }
}
const authorsById = new Map(authors.map(article => [article.id, article]));
const sources = withChapterSources([...sourceById.values()], authors);
const workUrl = (id) => {
  const [kind, slug] = id.split(':');
  assert(['article', 'series', 'project'].includes(kind) && slug, `invalid work ID ${id}`);
  return kind === 'article' ? `/writing/articles/${slug}/` : kind === 'series' ? `/writing/${slug}/` : `/projects/${slug}/`;
};
const htmlCache = new Map();
async function page(route) {
  const file = join(root, route.endsWith('/') ? `${route}index.html` : route);
  assert((await stat(file).catch(() => null))?.isFile(), `missing content route ${route}`);
  if (!htmlCache.has(file)) htmlCache.set(file, await readFile(file, 'utf8'));
  return htmlCache.get(file);
}
const decode = (value) => value.replaceAll('&amp;', '&').replaceAll('&#38;', '&').replaceAll('&quot;', '"').replaceAll('&#39;', "'");
const links = (html) => [...html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)].map(([, href]) => decode(href));
const section = (html, id) => html.match(new RegExp(`<section\\b[^>]*\\bid="${id}"[\\s\\S]*?<\\/section>`))?.[0] ?? '';
const htmlText = (html) => decode(html.replace(/<[^>]+>/g, '')).replace(/\s+/g, ' ').trim();
const files = await walk(root);
const pages = files.filter((file) => file.endsWith('.html'));
assert(pages.length > 0, 'Build the site first');
const productionOrigin = 'https://wonderloom.space';
let checked = 0;
for (const file of files) {
  const name = relative(root, file);
  assert(!name.startsWith('article-assets/'), `retired assets remain: ${name}`);
  assert(!name.startsWith('directions/'), `retired artifact remains: ${name}`);
  assert(!/^projects\/[^/]+\/demo(?:\/|$)/.test(name), `retired demo artifact remains: ${name}`);
}
for (const file of pages) {
  const html = await readFile(file, 'utf8');
  htmlCache.set(file, html);
  const name = relative(root, file);
  assert.equal((html.match(/<h1(?:\s|>)/g) ?? []).length, 1, `${name}: expected exactly one h1`);
  assert(!html.includes('/article-assets/'), `${name}: retired article assets referenced`);
  assert(!html.includes('/Users/') && !html.includes('![['), `${name}: local path or wiki image leak`);
  assert(!/href=["'][^"']*link\.zhihu\.com/i.test(html), `${name}: platform redirect remains`);
  assert(!/href=["'][^"']*(?:zhihu\.com\/column\/|zhuanlan\.zhihu\.com\/(?:OpticPhantasm)?["'])/.test(html), `${name}: platform column portal remains`);
  assert(!/知乎发表版本|查看作者源稿|查看历史公开版输入|非导演剪辑版/.test(html), `${name}: version portal remains`);
  assert(/<html[^>]*lang="zh-CN"/.test(html), `${name}: missing language`);
  assert(/<body\b[^>]*class="[^"]*\bsite\b[^"]*"/.test(html) && /<main id="main"/.test(html), `${name}: production page must use the shared site layout`);
  assert(!/href="\/directions\//.test(html), `${name}: production navigation must not enter a retired route`);
  assert(!/class="[^"]*(?:work-card-grid|detail-grid|project-detail-grid|guide-layout|relation-map-canvas)/.test(html), `${name}: legacy layout remains`);
  const route = name === 'index.html' ? '/' : `/${name.replace(/index\.html$/, '')}`;
  const expectedCanonical = new URL(route, productionOrigin).href;
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/);
  const ogUrl = html.match(/<meta property="og:url" content="([^"]+)"/);
  if (name === '404.html' || manifest.sources.some(source => source.localOnly)) {
    assert.match(html, /<meta name="robots" content="noindex, nofollow"/, `${name}: must be noindex`);
    assert.equal(canonical, null, `${name}: noindex page must not have a canonical URL`);
    assert.equal(ogUrl, null, `${name}: noindex page must not have og:url`);
  } else {
    assert.equal(canonical?.[1], expectedCanonical, `${name}: unexpected canonical URL`);
    assert.equal(ogUrl?.[1], expectedCanonical, `${name}: unexpected og:url`);
    assert(!/<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/.test(html), `${name}: public page must be indexable`);
  }
  // A scientific alt may contain < or > inside a quoted attribute.
  for (const image of html.matchAll(/<img\b(?:[^"'>]|"[^"]*"|'[^']*')*>/g)) {
    assert(/\balt="[^"]*\S[^"]*"/.test(image[0]), `${name}: image needs alt text`);
    assert(/\bwidth="[1-9]\d*"/.test(image[0]) && /\bheight="[1-9]\d*"/.test(image[0]), `${name}: image needs dimensions`);
  }
  // srcset candidates are assets too, not merely the fallback src.
  const targets = [...html.matchAll(/\b(?:href|src)="([^"]*)"/g)].map(([, value]) => decode(value));
  for (const [, srcset] of html.matchAll(/\bsrcset="([^"]*)"/g)) targets.push(...decode(srcset).split(',').map(candidate => candidate.trim().split(/\s+/)[0]));
  for (const href of targets) {
    assert(href && href !== '#', `${name}: empty or placeholder link`);
    const url = new URL(href, `https://local.invalid${route}`);
    if (url.origin !== 'https://local.invalid' && url.origin !== productionOrigin) continue;
    const path = decodeURIComponent(url.pathname);
    assert(!/^\/projects\/[^/]+\/demo(?:\/|$)/.test(path), `${name}: stale demo wrapper link`);
    const destination = join(root, path.endsWith('/') ? `${path}index.html` : path);
    assert((await stat(destination).catch(() => null))?.isFile(), `${name}: missing target ${path}`);
    if (url.hash && destination.endsWith('.html')) {
      const target = await page(path);
      assert(target.includes(`id="${decodeURIComponent(url.hash.slice(1))}"`), `${name}: missing anchor ${url.hash}`);
    }
    checked++;
  }
}
for (const route of ['/', '/about/', '/404.html', '/writing/', '/projects/', '/explore/']) await page(route);
const headingLinks = (html) => [...html.matchAll(/<h3><a href="([^"]+)"/g)].map(([, href]) => decode(href));
for (const topic of topics) {
  const html = await page(`/explore/topics/${topic.id}/`);
  const paths = readingPaths.filter(path => path.steps.some(step => topic.workIds.includes(step.workId)) || (path.companion && topic.workIds.includes(path.companion.workId)));
  assert.equal(html.includes('id="topic-paths"'), paths.length > 0, `${topic.id}: empty or missing topic paths section`);
  assert.deepEqual(headingLinks(section(html, 'topic-works')), topic.workIds.map(workUrl), `${topic.id}: topic membership differs from data`);
}
for (const path of readingPaths) {
  const html = await page(`/explore/paths/${path.id}/`);
  const stations = section(html, 'path-steps');
  assert.deepEqual(headingLinks(stations), path.steps.map(step => workUrl(step.workId)), `${path.id}: path order differs from data`);
  const rows = [...stations.matchAll(/<li data-work-id="([^"]+)">([\s\S]*?)<\/li>/g)];
  assert.equal(rows.length, path.steps.length, `${path.id}: station structure missing`);
  rows.forEach(([, id, row], index) => {
    assert.equal(id, path.steps[index].workId, `${path.id}: station identity differs from data`);
    const transition = row.match(/<p class="loom-path-transition">([\s\S]*?)<\/p>/)?.[1];
    if (index > 0) {
      assert(path.steps[index].transition?.trim(), `${path.id}: missing authored transition`);
      assert(transition && htmlText(transition).endsWith(path.steps[index].transition), `${path.id}: transition missing or differs from data`);
    } else assert(!transition, `${path.id}: first station has no predecessor`);
  });
  if (path.companion) {
    const companion = html.match(/<aside id="path-companion">[\s\S]*?<\/aside>/)?.[0] ?? '';
    assert.deepEqual(links(companion), [workUrl(path.companion.workId)], `${path.id}: companion entrance missing`);
  }
}

const homepage = await page('/');
const stations = [...homepage.matchAll(/<li class="cy-station">([\s\S]*?)<\/li>/g)];
assert.equal(stations.length, home.lightPath.length, 'home: light path station coverage changed');
for (const [index, step] of home.lightPath.entries()) {
  assert(links(stations[index][1]).includes(workUrl(step.workId)), `home: station ${step.id} missing ${step.workId}`);
  const row = stations[index][1];
  const article = step.workId.startsWith('article:') ? guides.find(guide => `article:${guide.id}` === step.workId) : undefined;
  const author = step.workId.startsWith('article:') ? authorsById.get(step.workId.slice('article:'.length)) : undefined;
  const hosted = !!author || article?.data.fullText;
  if (article || author) {
    const actions = row.match(/<p class="cy-station-links">[\s\S]*?<\/p>/)?.[0] ?? '';
    assert(htmlText(actions).includes(hosted ? '读本站全文' : '读本站导读'), `home: station ${step.id} reading action differs from availability`);
  }
  const expectedSources = step.sourceIds.length ? step.sourceIds.filter(id => {
    const guide = guides.find(guide => guide.data.sourceId === id);
    if (authors.some(author => author.contentSourceId === id)) return false;
    return !guide || !(guide.data.fullText || authorsById.has(guide.id));
  }).map(id => sources.get(id).url) : (projects.find(project => `project:${project.id}` === step.workId)?.data.links ?? []).map(link => link.url);
  const sourceLine = row.match(/<p class="cy-station-source">[\s\S]*?<\/p>/)?.[0] ?? '';
  assert.deepEqual(links(sourceLine), expectedSources, `home: station ${step.id} sources differ from availability`);
  const demo = projects.find(project => `project:${project.id}` === step.workId)?.data.demo;
  if (demo) assert.deepEqual(links(stations[index][1]).filter(href => new URL(href, productionOrigin).origin === new URL(demo.url).origin && new URL(href, productionOrigin).pathname === new URL(demo.url).pathname), [launchTarget(demo)], `home: station ${step.id} direct demo launch differs from content`);
}
const explore = await page('/explore/');
const workColumns = [...explore.matchAll(/<ol class="cx-column[^"]*">([\s\S]*?)<\/ol>/g)];
assert.equal(workColumns.length, readingPaths.length, 'explore: each reading path needs a visible column');
for (const [index, path] of readingPaths.entries()) {
  const workLinks = [...workColumns[index][1].matchAll(/<a\b[^>]*href="([^"]+)"[^>]*data-work="([^"]+)"/g)];
  assert.deepEqual(workLinks.map(([, , id]) => id), path.steps.map(step => step.workId), `explore: ${path.id} stations changed`);
  for (const [, href, id] of workLinks) assert.equal(decode(href), workUrl(id), `explore: ${id} must link to its formal route`);
}
const pathHeaders = [...explore.matchAll(/<header class="cx-path[^"]*">([\s\S]*?)<\/header>/g)].map(([, header]) => header);
const pathLinks = pathHeaders.flatMap(header => [...header.matchAll(/<h2><a href="([^"]+)"/g)].map(([, href]) => href)).sort();
assert.deepEqual(pathLinks, readingPaths.map(({ id }) => `/explore/paths/${id}/`).sort(), 'explore: visible reading path links changed');
for (const path of readingPaths) {
  const header = pathHeaders.find(header => links(header).includes(`/explore/paths/${path.id}/`));
  if (path.companion) assert(links(header).includes(workUrl(path.companion.workId)), `explore: ${path.id} companion entrance missing`);
}
const graphWorkIds = new Set([...explore.matchAll(/data-node="([^"]+)"/g)].map(([, id]) => id));
const graphTopics = topics.filter(topic => topic.workIds.some(id => graphWorkIds.has(id)));
assert.deepEqual([...explore.matchAll(/<button[^>]*data-topic="([^"]*)"/g)].map(([, id]) => id), ['', ...graphTopics.map(topic => topic.id)], 'explore: topic filters must have graph nodes');
assert.deepEqual(links(explore.match(/<section class="cx-topics\b[^>]*>[\s\S]*?<\/section>/)?.[0] ?? '').sort(),
  topics.map(({ id }) => `/explore/topics/${id}/`).sort(), 'explore: visible topic links changed');

function launchTarget(demo, params = '') {
  // Independent expectation, not the template's URL builder. Current demo
  // bases are clean HTTPS endpoints; params are authored query fragments.
  assert.equal(new URL(demo.url).protocol, 'https:', 'demo: HTTPS endpoint required');
  assert(!new URL(demo.url).search && !new URL(demo.url).hash, 'demo: base must not contain a query or fragment');
  assert(!new URLSearchParams(params).has('from'), 'demo: experiment must not override return origin');
  return `${demo.url}?from=wonderloom${params ? `&${params}` : ''}`;
}

const projectIndex = await page('/projects/');
const projectRows = [...projectIndex.matchAll(/<article class="loom-project-row" id="project-([^"]+)"[\s\S]*?<\/article>/g)];
const orderedProjects = [...projects].sort((a, b) => (projectOrder.get(a.id) ?? projectOrder.size) - (projectOrder.get(b.id) ?? projectOrder.size) || a.id.localeCompare(b.id, 'en'));
assert.deepEqual(projectRows.map(([, id]) => id), orderedProjects.map(({ id }) => id), 'projects: visible project identities/order changed');
for (const entry of projects) {
  const { id, data } = entry;
  const html = await page(workUrl(`project:${id}`));
  const row = projectRows.find(([, rowId]) => rowId === id)?.[0] ?? '';
  assert(links(row).includes(workUrl(`project:${id}`)), `${id}: project detail entry missing`);
  if (data.homepage) {
    assert(links(row).includes(data.homepage.url), `${id}: project index homepage missing`);
    const actions = html.match(/<nav class="project-actions"[\s\S]*?<\/nav>/)?.[0] ?? '';
    assert(links(actions).includes(data.homepage.url), `${id}: opening homepage missing`);
    assert(actions.includes(data.homepage.label), `${id}: opening homepage label missing`);
    assert(actions.includes('class="project-launch"'), `${id}: homepage needs a primary action`);
  }
  if (data.demo) assert(links(row).includes(launchTarget(data.demo)), `${id}: project index direct demo missing`);
  assert.equal(htmlText(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ''), data.title, `${id}: project heading missing`);
  for (const anchor of ['project-overview', 'project-resources']) assert(html.includes(`id="${anchor}"`), `${id}: former fragment target ${anchor} missing`);
  const resources = html.match(/<aside class="loom-project-resources"[\s\S]*?<\/aside>/)?.[0] ?? '';
  const expectedResources = [...data.links.map(link => link.url), ...(data.relatedSeries ?? []).map(ref => `/writing/${typeof ref === 'string' ? ref : ref.id}/`)];
  assert.deepEqual(links(resources), expectedResources, `${id}: project resources differ from content`);
  assertFigures(html, [...(data.media ? [data.media] : []), ...(data.ladder ?? []).map(step => step.media)], `${id}: project`);
  const ladder = html.match(/<section class="physics-ladder"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.deepEqual([...ladder.matchAll(/<h3>[\s\S]*?<\/span>([\s\S]*?)<\/h3>/g)].map(([, title]) => htmlText(title)), (data.ladder ?? []).map(step => step.title), `${id}: physics ladder order differs from content`);
  const context = html.match(/<nav class="work-context"[\s\S]*?<\/nav>/)?.[0] ?? '';
  const contextTargets = [...topics.filter(topic => topic.workIds.includes(`project:${id}`)).map(topic => `/explore/topics/${topic.id}/`), ...readingPaths.filter(path => path.steps.some(step => step.workId === `project:${id}`) || path.companion?.workId === `project:${id}`).map(path => `/explore/paths/${path.id}/`)];
  assert.deepEqual(links(context).sort(), contextTargets.sort(), `${id}: work context differs from network`);
  assertRelations(html, `project:${id}`);
  if (!data.demo) continue;
  assert(!/<iframe\b/.test(html), `${id}: demo must launch directly, not in an iframe`);
  const actions = html.match(/<nav class="project-actions"[\s\S]*?<\/nav>/)?.[0] ?? '';
  const source = data.links.find(link => new URL(link.url, productionOrigin).hostname === 'github.com');
  assert.deepEqual(links(actions), [...(data.homepage ? [data.homepage.url] : []), launchTarget(data.demo), ...(source ? [source.url] : [])], `${id}: primary direct demo/source actions differ from content`);
  assert(actions.includes('class="project-launch"'), `${id}: demo needs a primary launch action`);
  const experiments = html.match(/<section class="project-experiments"[\s\S]*?<\/section>/)?.[0] ?? '';
  assert.deepEqual(links(experiments), (data.demo.experiments ?? []).map(experiment => launchTarget(data.demo, experiment.params)), `${id}: experiment deep links differ from content`);
  assert.deepEqual([...experiments.matchAll(/<li>\s*<a\b[^>]*>([\s\S]*?)<\/a>/g)].map(([, question]) => htmlText(question)), (data.demo.experiments ?? []).map(experiment => experiment.question), `${id}: experiment questions differ from content`);
}

const writing = await page('/writing/');
assert(writing.indexOf('id="series"') < writing.indexOf('id="writing-group-0"'), 'writing: series must precede individual entries');
for (const [index, group] of writingGroups.entries()) {
  const entries = section(writing, `writing-group-${index}`);
  assert.deepEqual(headingLinks(entries), group.ids.map(workUrl), `${group.title}: writing group differs from data`);
  const rows = [...entries.matchAll(/<li data-reading-state="([^"]+)">([\s\S]*?)<\/li>/g)];
  assert.equal(rows.length, group.ids.length, `${group.title}: reading states missing`);
  rows.forEach(([, state, row], index) => {
    const hosted = authorsById.has(group.ids[index].split(':')[1]) || guides.find(guide => guide.id === group.ids[index].split(':')[1])?.data.fullText;
    assert.equal(state, hosted ? 'full' : 'guide', 'writing: reading state differs from availability');
    const action = htmlText(row.match(/<a class="loom-entry-action"[^>]*>([\s\S]*?)<\/a>/)?.[1] ?? '');
    assert(hosted ? /全文/.test(action) && !/知乎/.test(action) : /导读/.test(action) && /来源/.test(action), 'writing: action must distinguish hosted text from external guide');
  });
}
function chaptersFor(entry) {
  if (entry.data.authorFeed) return authors.filter(author => author.seriesId === entry.id).sort((a, b) => compareChapters(a.chapter, b.chapter)).map(article => ({ label: article.chapter, href: workUrl(`article:${article.id}`) }));
  return entry.data.chapters.map(chapter => {
    const author = authors.find(author => author.contentSourceId === chapter.sourceId);
    const guide = guides.find(guide => guide.data.sourceId === chapter.sourceId);
    const source = sources.get(chapter.sourceId);
    assert(source, `${entry.id}: missing chapter source ${chapter.sourceId}`);
    return { label: chapter.label, href: author ? workUrl(`article:${author.id}`) : guide ? workUrl(`article:${guide.id}`) : source.url };
  });
}
function assertRelations(html, workId, excluded = new Set()) {
  const related = section(html, 'related-works');
  const expected = relations.filter(relation => (relation.from === workId || relation.to === workId) && !excluded.has(relation.from) && !excluded.has(relation.to))
    .map(relation => relation.from === workId ? relation.to : relation.from);
  const actual = [...related.matchAll(/<a\b[^>]*data-work-id="([^"]+)"/g)].map(([, id]) => id);
  assert.deepEqual(actual, expected, `${workId}: direct relationships differ from data`);
  for (const id of expected) assert(links(related).includes(workUrl(id)), `${workId}: direct relationship route missing ${id}`);
}
function assertArticleLoom(html, workId) {
  const edges = relations.filter(edge => edge.from === workId || edge.to === workId);
  const related = section(html, 'related-works');
  const ids = new Set([workId, ...edges.map(edge => edge.from === workId ? edge.to : edge.from)]);
  const located = new Map();
  // Independently reconstruct the first real path membership and original station.
  for (const path of readingPaths) for (const [index, step] of path.steps.entries()) {
    if (ids.has(step.workId) && !located.has(step.workId)) located.set(step.workId, { path, station: index + 1 });
  }
  const shouldMap = edges.length > 0 && located.has(workId) && located.size > 1;
  assert.equal(related.includes('data-article-loom'), shouldMap, `${workId}: local loom availability differs from real paths`);
  if (!shouldMap) return;
  assert(related.includes(`data-current="${workId}"`), `${workId}: loom must identify the article, not its series`);
  assert(related.includes('id="related-works-title">这篇文章的直接关联</h2>'), `${workId}: direct relation hierarchy changed`);
  const rows = [...related.matchAll(/class="ar-row" data-id="([^"]+)" data-lane="(\d+)" data-station="(\d+)"/g)];
  assert.deepEqual(rows.map(([, id]) => id), [...located.keys()], `${workId}: local loom includes missing or unrelated works`);
  const usedPaths = [...new Set([...located.values()].map(({ path }) => path))];
  for (const [, id, lane, station] of rows) {
    const actual = located.get(id);
    assert.equal(Number(station), actual.station, `${workId}: real local station changed`);
    assert.equal(Number(lane), usedPaths.indexOf(actual.path), `${workId}: local path membership changed`);
  }
  const pathNav = related.match(/<nav class="ar-paths"[\s\S]*?<\/nav>/)?.[0] ?? '';
  assert.deepEqual(links(pathNav), usedPaths.map(path => `/explore/paths/${path.id}/`), `${workId}: local path routes differ`);
  const list = related.match(/<details class="ar-all" open>[\s\S]*?<\/details>/)?.[0] ?? '';
  const items = [...list.matchAll(/<li data-relation="([^"]+)"[^>]*>([\s\S]*?)<\/li>/g)];
  assert.deepEqual(items.map(([, id]) => id), edges.map(edge => edge.from === workId ? edge.to : edge.from), `${workId}: complete no-JS relation list missing`);
  for (const [index, [, id, item]] of items.entries()) {
    assert.deepEqual(links(item), [workUrl(id)], `${workId}: fallback relationship route changed`);
    assert.equal(htmlText(item.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? ''), edges[index].explanation, `${workId}: full relationship explanation changed`);
  }
  const outside = related.match(/<div class="ar-outside">[\s\S]*?<\/ul><\/div>/)?.[0] ?? '';
  assert.deepEqual(links(outside), [...ids].filter(id => !located.has(id)).map(workUrl), `${workId}: non-path relations must stay available without invented stations`);
}
function assertSeriesState(row, entry, chapters, context) {
  const status = htmlText(row.match(/<span class="(?:loom-series-status|cy-question-count)">([\s\S]*?)<\/span>/)?.[1] ?? '');
  if (chapters.length > 1) assert(status.includes(`已写 ${chapters.length} 篇`), `${context}: count differs from source`);
  else {
    assert(status.includes('单篇探索'), `${context}: single exploration state missing`);
    assert(!row.includes('class="cy-ticks"'), `${context}: single exploration must not use tally strip`);
  }
  const hosted = entry.data.authorFeed || (chapters.length > 0 && chapters.every(chapter => {
    const guide = guides.find(guide => workUrl(`article:${guide.id}`) === chapter.href);
    return authors.some(author => workUrl(`article:${author.id}`) === chapter.href) || guide && (guide.data.fullText || authorsById.has(guide.id));
  }));
  assert.equal(status.includes('本站全文'), !!hosted, `${context}: hosted series state missing or incorrect`);
  if (context.endsWith('writing index') && hosted) assert(htmlText(row).includes('读本站全文系列'), `${context}: hosted series action missing`);
}
for (const entry of series) {
  const html = await page(workUrl(`series:${entry.id}`));
  const chapters = chaptersFor(entry);
  assertFigures(html, [entry.data.media], `${entry.id}: series`);
  const directory = section(html, 'chapters');
  assert(directory.includes('id="chapters-title"'), `${entry.id}: chapter heading missing`);
  assert.equal(htmlText(directory.match(/<p class="loom-chapter-count">([\s\S]*?)<\/p>/)?.[1] ?? ''), `${chapters.length} 篇文章`, `${entry.id}: chapter count differs from source`);
  const list = directory.match(/<ol class="loom-thread-list">([\s\S]*?)<\/ol>/)?.[1] ?? '';
  assert.deepEqual(links(list), chapters.map(chapter => chapter.href), `${entry.id}: chapter coverage/order differs from source`);
  const labels = [...list.matchAll(/<span class="loom-thread-number">([\s\S]*?)<\/span>/g)].map(([, label]) => htmlText(label));
  assert.deepEqual(labels, chapters.map(({ label }) => `第 ${label} 篇${label.includes('.') ? ' · 番外' : ''}`), `${entry.id}: chapter/supplement labels differ from source`);
  for (const [index, id] of home.reading.entries()) {
    if (id !== entry.id) continue;
    const rows = [...writing.matchAll(/<article class="loom-series-row">[\s\S]*?<\/article>/g)];
    assert(links(rows[index]?.[0] ?? '').includes(workUrl(`series:${id}`)), `${id}: writing index series entry missing`);
    assertSeriesState(rows[index]?.[0] ?? '', entry, chapters, `${id}: writing index`);
  }
  if (home.featured.includes(entry.id)) {
    const row = [...homepage.matchAll(/<article class="cy-question">[\s\S]*?<\/article>/g)].find(([html]) => links(html).includes(workUrl(`series:${entry.id}`)))?.[0] ?? '';
    assertSeriesState(row, entry, chapters, `${entry.id}: home`);
  }
  const chapterIds = new Set(chapters.filter(({ href }) => href.startsWith('/writing/articles/')).map(({ href }) => `article:${href.split('/').at(-2)}`));
  assertRelations(html, `series:${entry.id}`, chapterIds);
}
for (const id of new Set([...guides.map(guide => guide.id), ...authors.map(author => author.id)])) {
  const html = await page(workUrl(`article:${id}`));
  const author = authorsById.get(id);
  const guide = guides.find(guide => guide.id === id);
  const siteFull = guide?.data.fullText;
  if (author?.revised) {
    assert.equal(htmlText(html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/)?.[1] ?? ''), author.title, `${id}: article title differs from manuscript`);
    const opening = html.match(/<header class="loom-reading-opening">[\s\S]*?<\/header>/)?.[0] ?? '';
    assert.equal(htmlText(opening.match(/<p>([\s\S]*?)<\/p>/)?.[1] ?? ''), author.summary, `${id}: summary differs from manuscript`);
  }
  if (guide && !siteFull) assert(section(html, 'article-guide'), `${id}: article guide missing`);
  const external = section(html, 'article-source');
  if (author || siteFull) {
    assert(html.includes('id="article-full"'), `${id}: local full text missing`);
    const prose = html.match(/<article class="article-prose">[\s\S]*?<\/article>/)?.[0] ?? '';
    if (siteFull || author?.revised) {
      const document = matter(await readFile(join(project, author ? 'src/generated/writing-lab/articles' : 'src/content/articles', `${id}.md`), 'utf8'));
      assert(prose.length > document.content.length / 2, `${id}: full article truncated`);
      assert.equal((prose.match(/<figure\b[^>]*>/g) ?? []).length, (document.content.match(/<figure\b[^>]*>/g) ?? []).length, `${id}: article figure lost`);
      if (author?.revised) {
        const captions = text => [...text.matchAll(/<figcaption>([\s\S]*?)<\/figcaption>/g)].map(([, caption]) => caption.trim());
        assert.deepEqual(captions(prose), captions(document.content), `${id}: rich figure caption changed`);
        for (const [figure] of prose.matchAll(/<figure\b[^>]*>[\s\S]*?<\/figure>/g)) {
          const linked = figure.match(/<a href="([^"]+)"><img src="([^"]+)"/);
          assert(linked, `${id}: figure image must link to full size`);
          if (author) assert.equal(linked[1], author.resources.find(resource => resource.display === linked[2])?.original, `${id}: figure original differs from author resource`);
        }
      }
      const math = [];
      visit(parseMarkdown(document.content), node => { if (['math', 'inlineMath'].includes(node.type)) math.push(node); });
      for (const node of math) katex.renderToString(node.value, { ...mathOptions, displayMode: node.type === 'math', throwOnError: true });
      assert.equal((prose.match(/<annotation encoding="application\/x-tex">/g) ?? []).length, math.length, `${id}: article formula lost`);
      assert(!/未收录|缺图|待补|导演剪辑|历史公开版|migration_candidate|publish:\s*false/.test(prose), `${id}: article platform or scaffolding leaked`);
      // A real reference to an unmigrated work is legitimate. What must not
      // return is an external full-text portal or a historical URL for work
      // which is already readable here. Redirects/column portals are checked
      // on every page above, independently of this reference-level gate.
      for (const [anchor, href] of prose.matchAll(/<a\b[^>]*\bhref="([^"]+)"[^>]*>[\s\S]*?<\/a>/g)) {
        const url = new URL(decode(href), productionOrigin);
        if (!/(^|\.)zhihu\.com$/.test(url.hostname)) continue;
        const target = guides.find(guide => sources.get(guide.data.sourceId)?.url === url.href);
        const hosted = target && (target.data.fullText || authorsById.has(target.id));
        assert(!hosted && !/^(?:阅读|查看|打开)?(?:全文|原文|专栏)$|关注|点赞|三连/.test(htmlText(anchor)), `${id}: article platform or scaffolding leaked`);
      }
    }
    const headings = [...prose.matchAll(/<h([1-6])\b[^>]*\bid="([^"]+)"/g)];
    if (headings.length) {
      const expectedToc = headings.filter(([, depth]) => Number(depth) <= 3).map(([, , slug]) => `#${decode(slug)}`);
      const desktop = html.match(/<nav class="article-toc article-toc-desktop"[\s\S]*?<\/nav>/)?.[0];
      const mobile = html.match(/<details class="article-toc article-toc-mobile"[\s\S]*?<\/details>/)?.[0];
      assert(desktop && mobile, `${id}: article TOC missing`);
      for (const toc of [desktop, mobile]) assert.deepEqual(links(toc), expectedToc, `${id}: article TOC differs from headings`);
    }
    for (const resource of author?.resources ?? []) assert(links(prose).includes(resource.original), `${id}: manuscript original-image link missing`);
    if (author) {
      const images = [...prose.matchAll(/<img\b(?:[^"'>]|"[^"]*"|'[^']*')*>/g)];
      assert.equal(images.length, author.resources.length, `${id}: reading image count differs`);
      author.resources.forEach((resource, index) => checkReadingImageTag(images[index][0], resource, id));
    }
    assert(!prose.includes('附：成稿前提纲存档'), `${id}: conversion scaffolding leaked`);
    assert(!external && !html.includes('完整文章仍发布在知乎'), `${id}: full text must not claim external-only publication`);
    const sourceLine = html.match(/<p class="article-source-line">[\s\S]*?<\/p>/)?.[0] ?? '';
    assert.deepEqual(links(sourceLine), [], `${id}: version portal remains`);
    if (siteFull || author?.revised) {
      const expected = `${(author ?? guide.data).firstPublished ? `原发于 ${(author ?? guide.data).firstPublished} · ` : ''}修订于 ${(author ?? guide.data).revised}`;
      assert.equal(htmlText(sourceLine), expected, `${id}: publication timeline differs from content`);
      const dates = [...sourceLine.matchAll(/<time datetime="([^"]+)">([^<]+)<\/time>/g)].map(([, date, text]) => [date, text]);
      const expectedDates = [(author ?? guide.data).firstPublished, (author ?? guide.data).revised].filter(Boolean).map(date => [date, date]);
      assert.deepEqual(dates, expectedDates, `${id}: publication time semantics differ from content`);
    }
    const seriesId = author?.seriesId ?? guide?.data.seriesId;
    if (seriesId) assert(links(html).includes(`/writing/${seriesId}/#chapters`), `${id}: return-to-series link missing`);
    else {
      assert(!html.includes('article-series-return') && !html.includes('article-pagination'), `${id}: standalone must not invent series/chapter navigation`);
      assert(html.includes('href="/writing/"'), `${id}: standalone has no writing index return`);
    }
    if (!guide && !author?.revised) {
      assert(!/<header class="loom-reading-opening">[\s\S]*?<h1>[\s\S]*?<\/h1><p>/.test(html), `${id}: automatic summary precedes manuscript`);
      const description = decode(html.match(/<meta name="description" content="([^"]*)"/)?.[1] ?? '');
      if (author.seriesId === 'ice-halos') assert.equal((description.match(/现代冰晕研究漫谈/g) ?? []).length, 1, `${id}: metadata must not repeat the series title`);
    }
  } else {
    assert(!html.includes('id="article-full"'), `${id}: external guide must not claim local full text`);
    assert(external.includes('本站提供编辑导读；完整文章仍发布在原出处。'), `${id}: external source boundary missing`);
    assert.deepEqual(links(external), [sources.get(guide.data.sourceId)?.url], `${id}: external source link differs from content`);
  }
  const direct = relations.some(relation => relation.from === `article:${id}` || relation.to === `article:${id}`);
  const parentSeriesId = author?.seriesId ?? guide?.data.seriesId;
  const relationId = parentSeriesId && !direct ? `series:${parentSeriesId}` : `article:${id}`;
  if ((author || siteFull) && !direct && relations.some(relation => relation.from === relationId || relation.to === relationId)) assert(section(html, 'related-works'), `${id}: series continuation missing`);
  assertRelations(html, relationId);
  if (relationId === `article:${id}`) assertArticleLoom(html, relationId);
  else assert(!section(html, 'related-works').includes('data-article-loom'), `${id}: borrowed series relations must not be plotted as article edges`);
}
console.log(`Checked ${pages.length} pages and ${checked} local links/assets; data-driven catalogue, ${authors.length} author chapters, source boundaries and demos passed.`);
