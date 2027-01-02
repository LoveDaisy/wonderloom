import type { WorkId } from './content-network';

// Editorial entrances, not inferred relationships or additional reading paths.
export const readerTrails: { id: string; title: string; question: string; entries: { workId: WorkId; label: string }[]; topicIds: string[] }[] = [
  { id: 'light', title: '光', question: '一束光怎样变成天空里的弧、屏幕上的颜色？', entries: [
    { workId: 'series:ice-halos', label: '读冰晶与光路' },
    { workId: 'series:colour-space-spectral-rendering', label: '读光谱与颜色' },
    { workId: 'project:cerulea', label: '拆开天空的颜色' },
    { workId: 'project:umbrelume', label: '走进月食的地影' },
  ], topicIds: ['ice-halos', 'spectral-rendering', 'color-science'] },
  { id: 'mountains', title: '山川', question: '如果让计算机寻找全世界最巍峨的山，它会找到哪里？', entries: [
    { workId: 'series:mountains', label: '读《寻找高山》四篇' },
    { workId: 'project:altiora', label: '填峡谷、改山墙、换站位' },
  ], topicIds: ['mountains'] },
  { id: 'morphogenesis', title: '万物成形', question: '核桃仁、大脑与菌类的褶皱，怎样长出来？', entries: [
    { workId: 'series:folds', label: '读《万物成形 · 褶皱》' },
    { workId: 'project:folds', label: '看展览，玩生长模型' },
  ], topicIds: ['morphogenesis'] },
  { id: 'time', title: '时间', question: '日月的周期不肯合拍，怎样编成日历？', entries: [
    { workId: 'series:calendar', label: '读《重新发明农历》' },
    { workId: 'article:measure-latitude', label: '用一张纸一支笔测纬度' },
  ], topicIds: ['time'] },
];

// One question per chapter. Section links are optional, distinct from the opening.
export type ChapterQuestion = { articleId: string; question: string; section?: string; label?: string };

export const mountainQuestions: ChapterQuestion[] = [
  { articleId: 'mountains-1', question: '贡嘎高差六千多米，为什么只露出一点山尖？', section: 'gongga-window', label: '跳到「看得见多少」' },
  { articleId: 'mountains-2', question: '把澜沧江大峡谷填平，梅里雪山会矮多少？', section: 'hidden-valley', label: '跳到「澜沧江大峡谷」' },
  { articleId: 'mountains-3', question: '如果推开家门就是一堵雪墙，人们住在哪里？' },
  { articleId: 'mountains-4', question: '拍雪山的时候，为什么我越来越舍不得把山脚下的房子裁掉了？' },
];

export const foldsQuestions: ChapterQuestion[] = [
  { articleId: 'folds-1', question: '如果把核桃壳剥早一点，褶皱还会长出来吗？' },
  { articleId: 'folds-2', question: '3 道大波浪还是 16 道细褶，谁在替木耳和大脑选尺度？' },
  { articleId: 'folds-3', question: '褶皱长到撞上自己时，怎么绕开，又怎么认出同一条折痕？' },
  { articleId: 'folds-4', question: '如果把生长写成一把非欧尺子，一张纸什么时候怎么也铺不平？' },
];
