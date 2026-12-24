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
  standalone?: Record<string, { routeId: string; sourceId?: string; guideSourceId?: string; seriesId?: string; chapter?: string }>;
  frontmatterIdentity?: true;
  manuscripts?: Record<string, { routeId: string; sourceId: string; chapter: string }>;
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
}, {
  id: 'calendar', repository: 'https://github.com/LoveDaisy/reinvent-nongli',
  seriesId: 'calendar', routePrefix: 'calendar',
  manuscripts: {
  "01-important-periods/重要的自然周期.md": {
    "routeId": "calendar-1",
    "sourceId": "calendar-1",
    "chapter": "1"
  },
  "02-measuring-tropical-year/测算回归年长度.md": {
    "routeId": "calendar-2",
    "sourceId": "calendar-2",
    "chapter": "2"
  },
  "03-synodic-month/月的周期与置闰.md": {
    "routeId": "calendar-3",
    "sourceId": "calendar-3",
    "chapter": "3"
  },
  "04-complex-motion/天体运动复杂性.md": {
    "routeId": "calendar-4",
    "sourceId": "calendar-4",
    "chapter": "4"
  },
  "05-celestial-sphere/唯象的天球模型.md": {
    "routeId": "calendar-5",
    "sourceId": "calendar-5",
    "chapter": "5"
  }
},
  guideUpgrades: {
  "1": {
    "routeId": "calendar-1",
    "sourceId": "calendar-1"
  },
  "2": {
    "routeId": "calendar-2",
    "sourceId": "calendar-2"
  },
  "3": {
    "routeId": "calendar-3",
    "sourceId": "calendar-3"
  },
  "4": {
    "routeId": "calendar-4",
    "sourceId": "calendar-4"
  },
  "5": {
    "routeId": "calendar-5",
    "sourceId": "calendar-5"
  }
},
}, {
  id: 'writing-notes', frontmatterIdentity: true, repository: 'https://github.com/LoveDaisy/writing-notes',
  routePrefix: 'writing-notes',
  standalone: {
  "articles/camera-colour/相机拍到的颜色，是怎么和人眼吻合的？.md": {
    "routeId": "camera-colour",
    "sourceId": "camera-colour",
    "guideSourceId": "camera-colour"
  },
  "articles/drawing-light/绘光：冰晕模拟的故事.md": {
    "routeId": "drawing-light",
    "sourceId": "halo-origin",
    "guideSourceId": "halo-origin"
  },
  "articles/measure-latitude/我用一张纸一支笔，测量了当地纬度.md": {
    "routeId": "measure-latitude",
    "sourceId": "measure-latitude",
    "guideSourceId": "measure-latitude"
  },
  "articles/mie-rainbow/用米氏散射计算彩虹颜色.md": {
    "routeId": "mie-rainbow",
    "sourceId": "mie-rainbow",
    "guideSourceId": "mie-rainbow"
  },
  "articles/white-balance/色温、白平衡与色彩恒常性.md": {
    "routeId": "white-balance",
    "sourceId": "white-balance",
    "guideSourceId": "white-balance"
  },
  "series/colour-space-spectral-rendering/01-color-space-basics/色彩空间基础.md": {
    "routeId": "color-space-basics",
    "sourceId": "color-space-basics",
    "seriesId": "colour-space-spectral-rendering",
    "chapter": "1",
    "guideSourceId": "color-space-basics"
  },
  "series/colour-space-spectral-rendering/02-color-space-conversion/色彩空间表示与转换.md": {
    "routeId": "color-space-conversion",
    "sourceId": "color-space-conversion",
    "seriesId": "colour-space-spectral-rendering",
    "chapter": "2",
    "guideSourceId": "color-space-conversion"
  },
  "series/colour-space-spectral-rendering/03-spectral-rendering/光谱渲染的几个例子.md": {
    "routeId": "spectral-rendering",
    "sourceId": "spectral-rendering",
    "seriesId": "colour-space-spectral-rendering",
    "chapter": "3",
    "guideSourceId": "spectral-rendering"
  },
  "series/mountains/01-mountains-1/寻找高山（1）.md": {
    "routeId": "mountains-1",
    "sourceId": "mountains-1",
    "seriesId": "mountains",
    "chapter": "1",
    "guideSourceId": "mountains-1"
  }
},
}];
