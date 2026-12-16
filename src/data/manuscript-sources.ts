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
}, {
  id: 'colour-history', repository: 'https://github.com/LoveDaisy/colour-history', publicationKind: 'historical-publication',
  seriesId: 'colour-space-spectral-rendering', routePrefix: 'colour-history',
  guideUpgrades: {
    '1': { routeId: 'color-space-basics', sourceId: 'color-space-basics' },
    '2': { routeId: 'color-space-conversion', sourceId: 'color-space-conversion' },
    '3': { routeId: 'spectral-rendering', sourceId: 'spectral-rendering' },
  },
  sectionNotes: {
    'spectral-rendering': [{
      afterSection: '3 蓝天的颜色',
      paragraphs: [
        '刚才我们换了几颗恒星，看看天空会是什么颜色。现在把太阳固定下来，只把目光从头顶移向地平线。还是同一片晴空，为什么越往远处看，蓝色就越淡了？',
        '原图用黑体光谱乘瑞利散射的波长权重，比较不同母星温度下的代表色。Cerulea 进一步计算各视线方向的光谱辐亮度。两图的输入、归一化和显示方式不同，不能直接拿 RGB 值验算彼此。',
      ], href: '/projects/cerulea/#ladder-title', label: '只留下空气分子，看看天顶和地平线的光谱有什么不同。',
    }, {
      afterSection: '4 彩虹的颜色',
      paragraphs: ['如果想把水滴大小也放进模型，可以继续看独立单篇；它从米氏散射出发，计算虹、霓、华与佛光。'],
      href: '/writing/articles/mie-rainbow/', label: '读《用米氏散射计算彩虹颜色》',
    }],
  },
}, {
  id: 'rainbow-history', repository: 'https://github.com/LoveDaisy/rainbow-history', publicationKind: 'historical-publication', routePrefix: 'rainbow-history',
  standalone: { 'mie-rainbow.md': { routeId: 'mie-rainbow' } },
  sectionNotes: { 'mie-rainbow': [{
    afterSection: '参考文献', paragraphs: ['这篇独立单篇接续早先的彩虹颜色模型；返回原文第 4 节，可对照几何光学与波动模型的图像。'],
    href: '/writing/articles/spectral-rendering/#4-彩虹的颜色', label: '返回《光谱渲染的几个例子》第 4 节',
  }] },
}];
