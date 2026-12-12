// Inactive integration contract. Call only AFTER independently verifying two
// real public repositories and their package file lists. No production import.
export function historicalColourSources({ colourRepository, rainbowRepository }) {
  if (!colourRepository || !rainbowRepository) throw new Error('Two verified public repository URLs are required');
  return [{
    id: 'colour-history', repository: colourRepository, publicationKind: 'historical-publication',
    seriesId: 'colour-space-spectral-rendering', routePrefix: 'colour-history',
    guideUpgrades: Object.fromEntries(['color-space-basics', 'color-space-conversion', 'spectral-rendering'].map((id, index) => [String(index + 1), { routeId: id, sourceId: id }])),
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
    id: 'rainbow-history', repository: rainbowRepository, publicationKind: 'historical-publication', routePrefix: 'rainbow-history',
    standalone: { 'mie-rainbow.md': { routeId: 'mie-rainbow' } },
    sectionNotes: { 'mie-rainbow': [{
      afterSection: '参考文献', paragraphs: ['这篇独立单篇接续早先的彩虹颜色模型；返回原文第 4 节，可对照几何光学与波动模型的图像。'],
      href: '/writing/articles/spectral-rendering/#4-彩虹的颜色', label: '返回《光谱渲染的几个例子》第 4 节',
    }] },
  }];
}
export const historicalColourSeries = `---
title: 色彩空间与光谱渲染
question: 光谱怎样变成屏幕上的颜色？
summary: 从人眼的色匹配函数出发，经过色彩空间的转换，计算黑体、蓝天和彩虹的颜色。
topic: 色彩科学
media: spectrum
readingNote: 按 01 → 02 → 03 阅读；本站收录历史公开版，保留历史表述与配图版本，不是导演剪辑版。
authorFeed: true
---
三篇历史公开文章依次讨论色彩空间基础、表示与转换、光谱渲染。站内导读与旁注独立于历史正文。
`;
