export type WorkId = `article:${string}` | `series:${string}` | `project:${string}`;
export type Topic = { id: string; title: string; description: string; workIds: WorkId[] };
export type ReadingPath = { id: string; title: string; description: string; introduction: string; steps: WorkId[] };
export type Relation = { from: WorkId; to: WorkId; explanation: string };

export const topics: Topic[] = [
  {
    id: 'ice-halos', title: '冰晕',
    description: '从天空中的弧和环出发，追问冰晶、光路、对称与数值计算怎样彼此照亮。',
    workIds: ['article:drawing-light', 'article:halo-introduction', 'series:ice-halos', 'article:halo-direct-integration', 'project:lumice', 'project:lumice-integral'],
  },
  {
    id: 'spectral-rendering', title: '光谱渲染',
    description: '把光谱、视觉与显示连接为一条可计算的链，重建冰晕、天空与地影里的颜色。',
    workIds: ['article:drawing-light', 'article:color-space-basics', 'article:color-space-conversion', 'article:spectral-rendering', 'article:white-balance', 'project:lumice', 'project:cerulea', 'project:umbrelume'],
  },
  {
    id: 'color-science', title: '色彩科学',
    description: '从人眼如何把光谱投影为颜色，走到色彩空间、相机与白平衡的具体问题。',
    workIds: ['article:color-space-basics', 'article:color-space-conversion', 'article:spectral-rendering', 'article:white-balance', 'article:camera-colour', 'project:cerulea', 'project:umbrelume'],
  },
];

export const readingPaths: ReadingPath[] = [
  {
    id: 'understand-halos', title: '理解和重现冰晕',
    description: '从一次模拟的缘起进入现象与光路，再沿两种计算方法看见同一个问题的不同侧面。',
    introduction: '可以按顺序读，也可以在任何一个节点停下，顺着它连接的作品继续。',
    steps: ['article:drawing-light', 'article:halo-introduction', 'series:ice-halos', 'project:lumice', 'article:halo-direct-integration', 'project:lumice-integral'],
  },
  {
    id: 'spectrum-to-colour', title: '从光谱到颜色',
    description: '从色觉、颜色表示与光谱渲染出发，动手重建天空和地影，再回到白平衡与相机。',
    introduction: '先读颜色的计算工具，也可以直接进入天空与月食的实验。',
    steps: ['article:color-space-basics', 'article:color-space-conversion', 'article:spectral-rendering', 'project:cerulea', 'project:umbrelume', 'article:white-balance', 'article:camera-colour'],
  },
];

export const relations: Relation[] = [
  { from: 'project:cerulea', to: 'article:spectral-rendering', explanation: '天空模型先求各方向的光谱，再经色匹配函数与显示映射成为画面；这篇文章解释后半条链。' },
  { from: 'project:cerulea', to: 'article:white-balance', explanation: '比较臭氧或气溶胶的颜色效应时，需要分清大气改变了光谱，还是观看端改变了白点与曝光。' },
  { from: 'project:cerulea', to: 'project:lumice', explanation: '同是重建天空里的光：Lumice 追踪冰晶中的折射与反射，Cerulea 计算分子和气溶胶中的散射与吸收。' },
  { from: 'project:umbrelume', to: 'article:spectral-rendering', explanation: '地影中的每个位置都有透射光谱；从光谱积分到屏幕颜色，仍需同一套色匹配与显示工具。' },
  { from: 'project:umbrelume', to: 'article:white-balance', explanation: '月食有多红既涉及大气透射，也涉及曝光与观看条件；中性月面屏把月壤因素暂时剥离。' },
  { from: 'project:umbrelume', to: 'project:lumice', explanation: '冰晕与月食都从光的传播重建现象，但前者依靠冰晶几何，后者关注地球大气的折射、消光与地影。' },
  { from: 'project:cerulea', to: 'project:umbrelume', explanation: '两处都能把臭氧与气溶胶单独开关：一个看散射到眼前的天光，一个看穿过大气到达地影的光。' },
  { from: 'article:drawing-light', to: 'project:lumice', explanation: '从冰晕模拟的缘起，回到可以实际运行的光线追踪器。' },
  { from: 'article:drawing-light', to: 'article:spectral-rendering', explanation: '两篇都把光的物理描述转成可计算、可观看的图像。' },
  { from: 'article:halo-introduction', to: 'series:ice-halos', explanation: '第 0 篇说明系列的问题意识，是进入整组文章的入口。' },
  { from: 'article:halo-introduction', to: 'project:lumice', explanation: '文章里的光路分类问题也在模拟器的研究语境中出现。' },
  { from: 'series:ice-halos', to: 'article:halo-direct-integration', explanation: '第 6 篇把模拟问题推向蒙特卡洛与直接积分的比较。' },
  { from: 'series:ice-halos', to: 'project:lumice', explanation: '系列把冰晶光路、姿态与数值方法逐步拆开；Lumice 让这些条件成为可设置、计算和观察的模拟。' },
  { from: 'article:halo-direct-integration', to: 'project:lumice-integral', explanation: 'Lumice Integral 从第 6 篇涉及的直接积分问题继续发展。' },
  { from: 'project:lumice', to: 'project:lumice-integral', explanation: '两者计算同一类冰晕问题：一个以蒙特卡洛模拟为主，另一个是确定性积分研究代码。' },
  { from: 'article:color-space-basics', to: 'article:color-space-conversion', explanation: '后者以色彩空间基础为前提，继续讨论同一空间的不同表示。' },
  { from: 'article:color-space-conversion', to: 'article:spectral-rendering', explanation: '色匹配与转换提供了从光谱计算到屏幕颜色的工具。' },
  { from: 'article:spectral-rendering', to: 'article:white-balance', explanation: '白平衡把光谱渲染中的光源、白点和观看条件带回具体场景。' },
  { from: 'article:spectral-rendering', to: 'article:camera-colour', explanation: '两篇分别从显示与相机端解释光谱如何变成颜色。' },
  { from: 'article:white-balance', to: 'article:camera-colour', explanation: '一个讨论观看条件下的颜色恒常性，一个讨论相机如何接近人眼结果。' },
];
