export type SourceRecord = {
  id: string;
  title: string;
  url: string;
};

// 人工条目标题与历史 URL 的唯一权威。站内导读及系列目录只保存 sourceId。
// 新作者稿来源由 src/lib/content.ts 从 authorArticles 派生，不在本文件逐章登记；
// 既有导读升级全文时保留这里的历史记录，不以作者稿的新标题覆盖。
export const contentSources: SourceRecord[] = [
  { id: 'measure-latitude', title: '我用一张纸一支笔，测量了当地纬度', url: 'https://zhuanlan.zhihu.com/p/27776139' },
  { id: 'halo-origin', title: '绘光：冰晕模拟的故事', url: 'https://zhuanlan.zhihu.com/p/38975467' },
  { id: 'calendar-1', title: '重新发明农历 (1) - 重要的自然周期', url: 'https://zhuanlan.zhihu.com/p/16466051322' },
  { id: 'calendar-2', title: '重新发明农历 (2) - 测算回归年长度', url: 'https://zhuanlan.zhihu.com/p/17112174047' },
  { id: 'calendar-3', title: '重新发明农历 (3) - 月的周期与置闰', url: 'https://zhuanlan.zhihu.com/p/17647963472' },
  { id: 'calendar-4', title: '重新发明农历 (4) - 天体运动复杂性', url: 'https://zhuanlan.zhihu.com/p/20913174233' },
  { id: 'calendar-5', title: '重新发明农历 (5) - 唯象的天球模型', url: 'https://zhuanlan.zhihu.com/p/22831021105' },
  { id: 'mountains-1', title: '寻找高山（1）', url: 'https://zhuanlan.zhihu.com/p/666675246' },
  { id: 'color-space-basics', title: '色彩空间基础', url: 'https://zhuanlan.zhihu.com/p/24214731' },
  { id: 'color-space-conversion', title: '色彩空间表示与转换', url: 'https://zhuanlan.zhihu.com/p/24281841' },
  { id: 'spectral-rendering', title: '光谱渲染的几个例子', url: 'https://zhuanlan.zhihu.com/p/24312022' },
  { id: 'mie-rainbow', title: '用米氏散射计算彩虹颜色', url: 'https://zhuanlan.zhihu.com/p/570602471' },
  { id: 'white-balance', title: '色温、白平衡与色彩恒常性', url: 'https://zhuanlan.zhihu.com/p/27165715' },
  { id: 'camera-colour', title: '光线与数学的魔法：相机拍到的照片颜色是怎么和人眼看到的结果吻合的？', url: 'https://zhuanlan.zhihu.com/p/417012666' },
];

export const sourceIds = contentSources.map((source) => source.id) as [string, ...string[]];
export const sourceById = new Map(contentSources.map((source) => [source.id, source]));

// New identities derive from manuscripts. Explicit guide upgrades retain the
// independent historical record rather than overwriting its title/evidence.
export function withChapterSources(manual: SourceRecord[], manuscripts: { contentSourceId: string; guideSourceId?: string; title: string; historicalUrl?: string }[]): Map<string, SourceRecord> {
  const merged = new Map(manual.map((source) => [source.id, source]));
  const seen = new Set<string>();
  for (const manuscript of manuscripts) {
    const id = manuscript.contentSourceId;
    if (seen.has(id)) throw new Error(`Content sources: conflicting source id "${id}"`);
    seen.add(id);
    if (!manuscript.historicalUrl) continue;
    if (merged.has(id)) {
      if (manuscript.guideSourceId === id && merged.get(id)!.url === manuscript.historicalUrl) continue;
      throw new Error(`Content sources: conflicting source id "${id}"`);
    }
    merged.set(id, { id, title: manuscript.title, url: manuscript.historicalUrl });
  }
  return merged;
}
