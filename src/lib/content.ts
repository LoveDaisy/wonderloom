import { getCollection, type CollectionEntry } from 'astro:content';
import { home } from '../data/home';
import { relations, readingPaths, topics, type WorkId } from '../data/content-network';
import { contentSources, sourceById, withChapterSources, type SourceRecord } from '../data/content-sources';
import { sourceEvidence } from '../data/source-evidence';
import { compareChapters, manuscriptIdentity } from '../data/article-identities.ts';
import { manuscriptSources } from '../data/manuscript-sources.ts';

export type WorkKind = '文章' | '系列' | '项目';
export type CatalogueWork = { id: WorkId; kind: WorkKind; title: string; summary: string; href: string; topics: string[] };

export function seriesUrl(entry: CollectionEntry<'series'>) { return `/writing/${entry.id}/`; }
export function articleUrl(entry: CollectionEntry<'articles'> | CollectionEntry<'authorArticles'> | string) { return `/writing/articles/${typeof entry === 'string' ? entry : entry.id}/`; }
export function projectUrl(entry: CollectionEntry<'projects'>) { return `/projects/${entry.id}/`; }

export const topicUrl = (id: string) => `/explore/topics/${id}/`;
export const readingPathUrl = (id: string) => `/explore/paths/${id}/`;
export const workTopics = (id: WorkId) => topics.filter(topic => topic.workIds.includes(id));
export const workPaths = (id: WorkId) => readingPaths.filter(path => path.steps.some(step => step.workId === id) || path.companion?.workId === id);

export function requireEntry<T>(entries: Map<string, T>, id: string, context: string): T {
  const entry = entries.get(id);
  if (!entry) throw new Error(`${context}: missing content reference "${id}"`);
  return entry;
}

export function requireSource(id: string, context = 'Content') { return requireEntry(sourceById, id, context); }
export function sourceTitle(id: string, context?: string) { return requireSource(id, context).title; }
export function sourceUrl(id: string, context?: string) { return requireSource(id, context).url; }

export function chapterLabel(chapter: string) {
  return /^\d+\.\d+$/.test(chapter) ? `第 ${chapter} 篇 · 番外` : `第 ${chapter} 篇`;
}

export function authorArticleDescription(entry: CollectionEntry<'authorArticles'>) {
  if (entry.data.seriesId !== 'ice-halos') return entry.data.summary;
  const title = entry.data.title.replace(/^现代冰晕研究漫谈[（(][^）)]*[）)][:：]\s*/, '');
  return `《现代冰晕研究漫谈》${chapterLabel(entry.data.chapter!)}：${title}。阅读全文。`;
}

function validateSources() {
  if (new Set(contentSources.map((source) => source.id)).size !== contentSources.length) throw new Error('Content sources: duplicate source ID');
  const evidenceById = new Map(sourceEvidence.map((evidence) => [evidence.sourceId, evidence]));
  if (evidenceById.size !== sourceEvidence.length || evidenceById.size !== contentSources.length) throw new Error('Content sources: evidence must cover every source exactly once');
  for (const source of contentSources) {
    const evidence = requireEntry(evidenceById, source.id, 'Content sources evidence');
    if (evidence.title !== source.title || evidence.url !== source.url) throw new Error(`Content sources: evidence mismatch for "${source.id}"`);
  }
}

function validateNetwork(worksById: Map<WorkId, CatalogueWork>) {
  const validateWorkIds = (ids: WorkId[], context: string) => {
    if (ids.length === 0) throw new Error(`${context}: empty work list`);
    if (new Set(ids).size !== ids.length) throw new Error(`${context}: duplicate work reference`);
    for (const id of ids) requireEntry(worksById, id, context);
  };
  if (new Set(topics.map((topic) => topic.id)).size !== topics.length) throw new Error('Topics: duplicate ID');
  for (const topic of topics) validateWorkIds(topic.workIds, `Topic ${topic.id}`);
  if (new Set(readingPaths.map((path) => path.id)).size !== readingPaths.length) throw new Error('Reading paths: duplicate ID');
  for (const path of readingPaths) {
    validateWorkIds(path.steps.map(step => step.workId), `Reading path ${path.id}`);
    path.steps.forEach((step, index) => {
      if (index > 0 && !step.transition?.trim()) throw new Error(`Reading path ${path.id}: missing transition at station ${index + 1}`);
      if (index === 0 && step.transition !== undefined) throw new Error(`Reading path ${path.id}: first station has no predecessor`);
    });
    if (path.companion) {
      requireEntry(worksById, path.companion.workId, `Reading path ${path.id} companion`);
      if (!path.companion.note.trim() || path.steps.some(step => step.workId === path.companion!.workId)) throw new Error(`Reading path ${path.id}: invalid companion`);
    }
  }
  for (const relation of relations) {
    requireEntry(worksById, relation.from, 'Relation source');
    requireEntry(worksById, relation.to, 'Relation target');
    if (!relation.explanation.trim()) throw new Error('Relation: missing explanation');
    if (relation.from === relation.to) throw new Error(`Relation ${relation.from}: cannot reference itself`);
  }
}

export function relatedRelations(workId: WorkId) { return relations.filter((relation) => relation.from === workId || relation.to === workId); }

let cataloguePromise: Promise<Awaited<ReturnType<typeof buildCatalogue>>> | undefined;

export function getCatalogue() {
  return cataloguePromise ??= buildCatalogue();
}

async function buildCatalogue() {
  const [series, projects, articles, authorArticles] = await Promise.all([getCollection('series'), getCollection('projects'), getCollection('articles'), getCollection('authorArticles')]);
  validateSources();
  const sourceByIdMerged = withChapterSources(contentSources, authorArticles.map(entry => entry.data));
  const seriesById = new Map(series.map((entry) => [entry.id, entry]));
  const projectsById = new Map(projects.map((entry) => [entry.id, entry]));
  const articlesById = new Map(articles.map((entry) => [entry.id, entry]));
  const authorArticlesById = new Map(authorArticles.map((entry) => [entry.id, entry]));
  for (const author of authorArticles) {
    const source = manuscriptSources.find(source => source.id === author.data.manuscriptSourceId);
    if (!source || (source.seriesId ?? source.standalone?.[author.data.sourcePath]?.seriesId) !== author.data.seriesId) throw new Error(`Unknown author source/series: ${author.id}`);
    if (source.publicationKind !== author.data.publicationKind) throw new Error(`Publication version mismatch: ${author.id}`);
    const identity = manuscriptIdentity(source, source.seriesId ? author.data.chapter! : author.data.sourcePath);
    if (identity.id !== author.id || identity.contentSourceId !== author.data.contentSourceId || !!source.localOnly !== !!author.data.localOnly) throw new Error(`Author identity mismatch: ${author.id}`);
    const parent = author.data.seriesId ? requireEntry(seriesById, author.data.seriesId, author.id) : undefined;
    const guide = articlesById.get(author.id);
    if (guide?.data.fullText) throw new Error(`Duplicate editable article: ${author.id}`);
    const manual = sourceById.get(author.data.contentSourceId);
    if (manual && (author.data.guideSourceId !== manual.id || author.data.historicalUrl !== manual.url)) throw new Error(`Author historical identity mismatch: ${author.id}`);
    if (guide) {
      const historical = sourceById.get(guide.data.sourceId);
      if (author.data.contentSourceId !== guide.data.sourceId || (historical && (author.data.guideSourceId !== guide.data.sourceId || historical.url !== author.data.historicalUrl))) throw new Error(`Author guide identity mismatch: ${author.id}`);
    }
    if (parent && !parent.data.authorFeed && !parent.data.chapters.some(chapter => chapter.sourceId === author.data.contentSourceId)) throw new Error(`Author absent from series: ${author.id}`);
  }
  for (const entry of series) {
    const labels = entry.data.chapters.map((chapter) => chapter.label);
    if (new Set(labels).size !== labels.length) throw new Error(`Duplicate chapter labels in ${entry.id}`);
    if (entry.data.authorFeed) {
      if (!manuscriptSources.some(source => source.seriesId === entry.id || Object.values(source.standalone ?? {}).some(article => article.seriesId === entry.id))) throw new Error(`Series ${entry.id}: unknown author feed`);
      if (!authorArticles.some(author => author.data.seriesId === entry.id)) throw new Error(`Series ${entry.id}: author feed is empty`);
    } else for (const chapter of entry.data.chapters) requireSource(chapter.sourceId, entry.id);
  }
  for (const entry of projects) for (const ref of entry.data.relatedSeries) requireEntry(seriesById, ref.id, entry.id);
  if (new Set(articles.map(entry => entry.data.sourceId)).size !== articles.length) throw new Error('Articles: duplicate source ID');
  for (const entry of articles) {
    requireEntry(sourceByIdMerged, entry.data.sourceId, entry.id);
    if (entry.data.seriesId) {
      const parent = requireEntry(seriesById, entry.data.seriesId.id, entry.id);
      if (!parent.data.chapters.some(chapter => chapter.sourceId === entry.data.sourceId)) throw new Error(`Article absent from series: ${entry.id}`);
    }
  }
  const authorByRoute = new Map(authorArticles.map((entry) => [entry.id, entry]));
  const works = [
    ...articles.filter((entry) => !authorByRoute.has(entry.id)).map<CatalogueWork>((entry) => ({ id: `article:${entry.id}` as WorkId, kind: '文章', title: entry.data.title ?? sourceTitle(entry.data.sourceId, entry.id), summary: entry.data.summary, href: articleUrl(entry), topics: workTopics(`article:${entry.id}` as WorkId).map(topic => topic.id) })),
    ...authorArticles.map<CatalogueWork>((entry) => ({ id: `article:${entry.id}` as WorkId, kind: '文章', title: entry.data.title, summary: articles.find((guide) => guide.id === entry.id)?.data.summary ?? authorArticleDescription(entry), href: articleUrl(entry), topics: workTopics(`article:${entry.id}` as WorkId).map(topic => topic.id) })),
    ...series.map<CatalogueWork>((entry) => ({ id: `series:${entry.id}`, kind: '系列', title: entry.data.title, summary: entry.data.summary, href: seriesUrl(entry), topics: workTopics(`series:${entry.id}`).map(topic => topic.id) })),
    ...projects.map<CatalogueWork>((entry) => ({ id: `project:${entry.id}`, kind: '项目', title: entry.data.title, summary: entry.data.summary, href: projectUrl(entry), topics: workTopics(`project:${entry.id}`).map(topic => topic.id) })),
  ];
  const worksById = new Map(works.map((work) => [work.id, work]));
  validateNetwork(worksById);
  return {
    series, projects, articles, authorArticles, works, worksById, seriesById, projectsById, articlesById, authorArticlesById,
    reading: home.reading.map((id) => requireEntry(seriesById, id, 'Home reading')),
    homePaths: home.paths.map(id => requireEntry(new Map(readingPaths.map(path => [path.id, path])), id, 'Home paths')),
  };
}

type HostedCatalogue = Pick<Awaited<ReturnType<typeof getCatalogue>>, 'articles' | 'articlesById' | 'authorArticlesById'>;

export function articleIsHosted(id: string, catalogue: HostedCatalogue) {
  return catalogue.authorArticlesById.has(id) || catalogue.articlesById.get(id)?.data.fullText === true;
}

export function seriesIsHosted(entry: CollectionEntry<'series'>, catalogue: HostedCatalogue) {
  return entry.data.authorFeed || (entry.data.chapters.length > 0 && entry.data.chapters.every(chapter => {
    const author = [...catalogue.authorArticlesById.values()].find(article => article.data.contentSourceId === chapter.sourceId);
    const article = author ?? catalogue.articles.find(article => article.data.sourceId === chapter.sourceId);
    return article ? articleIsHosted(article.id, catalogue) : false;
  }));
}

export function seriesChapters(entry: CollectionEntry<'series'>, authorArticles: CollectionEntry<'authorArticles'>[], articles: CollectionEntry<'articles'>[]) {
  if (entry.data.authorFeed) {
    return authorArticles.filter(author => author.data.seriesId === entry.id).sort((left, right) => compareChapters(left.data.chapter!, right.data.chapter!)).map((author) => ({
      label: author.data.chapter!, chapterLabel: chapterLabel(author.data.chapter!),
      title: author.data.title, href: articleUrl(author), internal: true,
    }));
  }
  return entry.data.chapters.map((chapter) => ({ ...resolveSourceChapter(chapter, entry.id, articles, authorArticles), chapterLabel: chapterLabel(chapter.label) }));
}

export function resolveSourceChapter(chapter: { label: string; sourceId: string }, context: string, articles: CollectionEntry<'articles'>[], authors: CollectionEntry<'authorArticles'>[] = []): SourceRecord & { label: string; href: string; internal: boolean } {
  const source = requireSource(chapter.sourceId, context);
  const guide = authors.find(entry => entry.data.contentSourceId === chapter.sourceId) ?? articles.find(entry => entry.data.sourceId === chapter.sourceId);
  return { ...source, title: guide?.data.title ?? source.title, label: chapter.label, href: guide ? articleUrl(guide) : source.url, internal: !!guide };
}
