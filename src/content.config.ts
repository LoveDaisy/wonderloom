import { defineCollection, reference } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';
import { mediaIds } from './data/media';
import { sourceIds } from './data/content-sources';
import { isManuscriptSourceUrl } from './data/manuscript-source-link';
import { isProjectLinkTarget } from './data/project-link';

const publicUrl = z.url().refine((value) => new URL(value).protocol === 'https:', 'Use an HTTPS public source');
const mediaId = z.enum(mediaIds);
const sourceId = z.enum(sourceIds);

const series = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/series' }),
  schema: z.object({
    title: z.string(),
    question: z.string(),
    summary: z.string(),
    topic: z.string(),
    media: mediaId,
    // The guide may show a different experiment from its sharing image.
    overviewMedia: mediaId.optional(),
    afterFigureLinks: z.array(z.object({
      label: z.string().min(1),
      url: z.string().refine(isProjectLinkTarget, 'Use HTTPS or a site-relative destination'),
      note: z.string().optional(),
    })).optional(),
    readingNote: z.string(),
    historicalNote: z.object({ text: z.string(), url: publicUrl, label: z.string() }).optional(),
    chapters: z.array(z.object({ label: z.string(), sourceId })).default([]),
    authorFeed: z.boolean().default(false),
  }).superRefine((value, context) => {
    if (value.authorFeed === (value.chapters.length > 0)) context.addIssue({ code: 'custom', message: 'Series must use exactly one chapter source' });
  }),
});

const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: z.object({
    title: z.string(),
    subtitle: z.string(),
    kind: z.enum(['本地软件', '研究代码']).default('本地软件'),
    summary: z.string(),
    media: mediaId.optional(),
    relatedSeries: z.array(reference('series')).default([]),
    homepage: z.object({ url: publicUrl, label: z.string().min(1) }).optional(),
    demo: z.object({
      url: publicUrl,
      label: z.string().min(1).optional(),
      experiments: z.array(z.object({ question: z.string().min(1), hint: z.string().optional(), params: z.string().min(1) })).optional(),
    }).optional(),
    ladder: z.array(z.object({ title: z.string().min(1), text: z.string().min(1), media: mediaId })).optional(),
    // Project resources may also point to a restricted site-relative path.
    links: z.array(z.object({ label: z.string(), url: z.string().refine(isProjectLinkTarget, 'Project links must use an HTTPS source or a restricted site-relative path') })).min(1),
  }),
});

const articles = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/articles' }),
  schema: z.object({
    sourceId: z.string(),
    summary: z.string(),
    // Site-edited publications have one authoritative body here, not in a feed.
    fullText: z.literal(true).optional(),
    title: z.string().optional(),
    firstPublished: z.string().regex(/^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/).optional(),
    revised: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    seriesId: reference('series').optional(),
  }).superRefine((value, context) => {
    if (value.fullText && (!value.title || !value.revised)) context.addIssue({ code: 'custom', message: 'Full article requires title and revision date' });
    if (!value.fullText && (value.title || value.firstPublished || value.revised || value.seriesId)) context.addIssue({ code: 'custom', message: 'Publication fields require full text' });
  }),
});

const authorArticles = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/generated/writing-lab/articles' }),
  schema: z.object({
    id: z.string(), manuscriptSourceId: z.string(), seriesId: z.string().optional(), contentSourceId: z.string(), guideSourceId: z.string().optional(),
    chapter: z.string().regex(/^\d+(?:\.\d+)?$/).optional(), title: z.string(), historicalUrl: publicUrl.optional(), sourcePath: z.string(),
    localOnly: z.literal(true).optional(),
    publicationKind: z.literal('historical-publication').optional(),
    historicalSnapshotDigest: z.string().regex(/^[a-f0-9]{64}$/).optional(),
    historicalUpdated: z.string().optional(),
    sourceUrl: z.string(), firstPublished: z.string().regex(/^\d{4}(?:-(?:0[1-9]|1[0-2]))?$/).optional(), revised: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    sourceSha: z.string().regex(/^[0-9a-f]{40}$/), summary: z.string(),
    resources: z.array(z.object({ sourcePath: z.string(), original: z.string(), display: z.string(), recipe: z.string().regex(/^[a-f0-9]{64}$/).optional(), candidates: z.array(z.object({ url: z.string(), width: z.number().int().positive(), height: z.number().int().positive(), bytes: z.number().int().positive(), sha256: z.string().length(64) })).optional(), variants: z.array(z.object({ url: z.string(), width: z.number().int().positive(), height: z.number().int().positive(), bytes: z.number().int().positive(), sha256: z.string().length(64) })), sha256: z.string().length(64), width: z.number().int().positive(), height: z.number().int().positive(), type: z.string() })),
  }).superRefine((value, context) => {
    if (value.publicationKind && (!value.historicalSnapshotDigest || !value.historicalUpdated)) context.addIssue({ code: 'custom', message: 'Historical edition requires frozen snapshot provenance' });
    if (!!value.seriesId !== !!value.chapter) context.addIssue({ code: 'custom', message: 'Chapter and series must be present together' });
    if (!isManuscriptSourceUrl(value.sourceUrl, value.localOnly)) context.addIssue({ code: 'custom', message: 'Invalid manuscript source URL' });
  }),
});

export const collections = { series, projects, articles, authorArticles };
