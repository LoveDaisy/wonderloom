import { manuscriptSources, type ManuscriptSource } from './manuscript-sources.ts';

// Identity is scoped to a trusted repository/series, never to a bare chapter.
export function manuscriptIdentity(source: ManuscriptSource, chapter: string) {
  if (!/^(?:0|[1-9]\d*)(?:\.(?:0|[1-9]\d*))?$/.test(chapter)) throw new Error(`Invalid manuscript chapter "${chapter}"`);
  const upgrade = source.guideUpgrades?.[chapter];
  return {
    id: upgrade?.routeId ?? source.routeOverrides?.[chapter] ?? `${source.routePrefix}-${chapter.replace('.', '-')}`,
    contentSourceId: upgrade?.sourceId ?? `${source.routePrefix}-${chapter.replace('.', '-')}`,
  };
}

const halo = manuscriptSources.find(source => source.id === 'ice-halos')!;
export const compatibilityRoutes = new Map(Object.entries(halo.routeOverrides ?? {}));
export function chapterToRouteId(chapter: string) { return manuscriptIdentity(halo, chapter).id; }
export function chapterToSourceId(chapter: string) { return manuscriptIdentity(halo, chapter).contentSourceId; }

export function compareChapters(left: string, right: string) {
  const a = left.split('.').map(Number);
  const b = right.split('.').map(Number);
  return (a[0] - b[0]) || ((a[1] ?? -1) - (b[1] ?? -1));
}

export const seriesAliases = new Map(manuscriptSources.flatMap(source => (source.aliases ?? []).map(alias => [alias, `/writing/${source.seriesId}/`] as const)));
