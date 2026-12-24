import { manuscriptSources, type ManuscriptSource } from './manuscript-sources.ts';

// Identity is scoped to a trusted repository/series, never to a bare chapter.
export function manuscriptIdentity(source: ManuscriptSource, chapter: string) {
  if (!source.seriesId) {
    const entry = source.standalone?.[chapter];
    if (!entry) throw new Error(`Unknown standalone manuscript: ${chapter}`);
    if (!!entry.seriesId !== !!entry.chapter || (entry.chapter && !/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*))?$/.test(entry.chapter))) throw new Error(`Invalid collection series/chapter: ${chapter}`);
    return { id: entry.routeId, contentSourceId: entry.sourceId ?? entry.routeId };
  }
  if (!/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*))?$/.test(chapter)) throw new Error(`Invalid manuscript chapter "${chapter}"`);
  const upgrade = source.guideUpgrades?.[chapter];
  return {
    id: upgrade?.routeId ?? source.routeOverrides?.[chapter] ?? `${source.routePrefix}-${chapter.replace('.', '-')}`,
    contentSourceId: upgrade?.sourceId ?? `${source.routePrefix}-${chapter.replace('.', '-')}`,
  };
}

function haloSource() {
  const source = manuscriptSources.find(source => source.id === 'ice-halos');
  if (!source) throw new Error('Missing primary manuscript source: ice-halos');
  return source;
}
export function chapterToRouteId(chapter: string) { return manuscriptIdentity(haloSource(), chapter).id; }
export function chapterToSourceId(chapter: string) { return manuscriptIdentity(haloSource(), chapter).contentSourceId; }

export function compareChapters(left: string, right: string) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  return (a[0] - b[0]) || ((a[1] ?? -1) - (b[1] ?? -1));
}
