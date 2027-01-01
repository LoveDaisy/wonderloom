import type { WorkId } from './content-network';

// 展示分组只引用内容 ID；题名、导读、来源及关联仍从 catalogue 读取。
export const writingGroups: { title: string; note: string; ids: WorkId[] }[] = [
  {
    title: '观测与历法',
    note: '从一天的日影测出身在何处，再从日月的周期追问日历怎样编成。',
    ids: ['article:measure-latitude'],
  },
  {
    title: '冰晶中的光',
    note: '冰晶能生成光环，程序又怎样认出重复的光路、算清弧上的亮度？从模拟缘起到第 0、6 篇，全文都在本站。',
    ids: ['article:drawing-light', 'article:halo-introduction', 'article:halo-direct-integration'],
  },
  {
    title: '光怎样成为颜色',
    note: '沿着光谱、人眼与屏幕，重新理解我们看到的颜色。',
    ids: ['article:color-space-basics', 'article:color-space-conversion', 'article:spectral-rendering', 'article:white-balance', 'article:camera-colour', 'article:mie-rainbow'],
  },
];

export const writingSeriesOrder = ['ice-halos', 'colour-space-spectral-rendering', 'mountains', 'folds', 'calendar'];
