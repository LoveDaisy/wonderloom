// This is the publication allowlist, not a discovery mechanism. Add a repository
// only after its public contents and publication authority have been verified.
export type ManuscriptSource = {
  id: string;
  repository?: string;
  // Local-only sources are accepted solely by the isolated preview API, never CLI.
  localOnly?: true;
  inputRevision?: string;
  seriesId?: string;
  // Standalone identity is explicit and path-scoped; no invented chapter/series.
  standalone?: Record<string, { routeId: string; sourceId?: string; guideSourceId?: string }>;
  // Frozen public snapshots are machine-derived, never directors' cuts.
  publicationKind?: 'historical-publication';
  sectionNotes?: Record<string, { afterSection: string; paragraphs: string[]; href: string; label: string }[]>;
  routePrefix: string;
  routeOverrides?: Record<string, string>;
  // Explicit opt-in to replacing an existing guide at its established URL.
  guideUpgrades?: Record<string, { routeId: string; sourceId: string }>;
  aliases?: string[];
};

export const manuscriptSources: ManuscriptSource[] = [{
  id: 'ice-halos',
  repository: 'https://github.com/LoveDaisy/ice_halo_notes',
  seriesId: 'ice-halos',
  routePrefix: 'halo',
  routeOverrides: { '0': 'halo-introduction', '6': 'halo-direct-integration' },
  aliases: ['Halo Notes', '现代冰晕研究漫谈'],
}];

// No second public source is registered yet. The synthetic integration drill
// supplies an isolated test registry; it never changes this production list.
