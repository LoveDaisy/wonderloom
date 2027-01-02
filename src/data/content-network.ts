export type WorkId = `article:${string}` | `series:${string}` | `project:${string}`;
export type Topic = { id: string; title: string; description: string; workIds: WorkId[] };
// transition belongs to the arriving station and explains the pivot from its predecessor.
export type ReadingStation = { workId: WorkId; transition?: string };
export type ReadingPath = { id: string; title: string; description: string; introduction: string; steps: ReadingStation[]; companion?: { workId: WorkId; note: string } };
export type Relation = { from: WorkId; to: WorkId; explanation: string };

export const topics: Topic[] = [
  {
    id: 'time', title: '时间',
    description: '从日影、日月的周期与地面观测出发，重新发明一套历法。',
    workIds: ['series:calendar', 'article:measure-latitude'],
  },
  {
    id: 'mountains', title: '山川',
    description: '一堵山墙为什么让人觉得巍峨？从高差、峡谷和站位，走到家门口的雪山。',
    workIds: ['series:mountains', 'project:altiora', 'article:mountains-1', 'article:mountains-2', 'article:mountains-3', 'article:mountains-4'],
  },
  {
    id: 'ice-halos', title: '冰晕',
    description: '天空中的弧和环，能否从冰晶的形状与姿态算出来？从光路的对称性，一直追到模拟噪声与直接积分。',
    workIds: ['article:drawing-light', 'article:halo-introduction', 'series:ice-halos', 'article:halo-direct-integration', 'project:lumice', 'project:lumice-integral'],
  },
  {
    id: 'spectral-rendering', title: '光谱渲染',
    description: '从光的传播、散射与吸收求出光谱，再算成图像：用冰晶、天空和地影检验物理模型。',
    workIds: ['article:drawing-light', 'article:color-space-basics', 'article:color-space-conversion', 'article:spectral-rendering', 'article:mie-rainbow', 'article:white-balance', 'project:lumice', 'project:cerulea', 'project:umbrelume'],
  },
  {
    id: 'color-science', title: '色彩科学',
    description: '同一束光，人眼、相机和屏幕会怎样表达？从色觉与色彩空间，走到白平衡和相机颜色匹配。',
    workIds: ['article:color-space-basics', 'article:color-space-conversion', 'article:spectral-rendering', 'article:mie-rainbow', 'article:white-balance', 'article:camera-colour', 'project:cerulea', 'project:umbrelume'],
  },
  {
    id: 'morphogenesis', title: '万物成形',
    description: '形状怎样从生长中出现？从核桃仁、大脑与菌类的褶皱开始，把局部规则放进模型，看看它们怎样长成眼前的样子。',
    workIds: ['series:folds', 'project:folds', 'article:folds-1', 'article:folds-2', 'article:folds-3', 'article:folds-4'],
  },
];

export const readingPaths: ReadingPath[] = [
  {
    id: 'understand-halos', title: '理解和重现冰晕',
    description: '从一次模拟的缘起进入现象与光路，再沿两种计算方法看见同一个问题的不同侧面。',
    introduction: '可以按顺序读，也可以在任何一个节点停下，顺着它连接的作品继续。',
    steps: [
      { workId: 'article:drawing-light' },
      { workId: 'article:halo-introduction', transition: '模拟能画出光环之后，还得认清哪些光路在重复描述同一件事。先从冰晶的对称性和光路分类入手。' },
      { workId: 'project:lumice', transition: '把光路与冰晶姿态变成程序的输入，就能检验这些规则是否真的生成天空中的弧和环。' },
      { workId: 'article:halo-direct-integration', transition: '蒙特卡洛能模拟复杂冰晕，噪声却要靠更多采样来压低。固定一条光路后，能否利用几何约束，把三维姿态积分降到一维？' },
      { workId: 'project:lumice-integral', transition: '降维思路还要经受数值计算的检验。转到直接积分研究代码，继续看确定性方法怎样处理同一类冰晕问题。' },
    ],
    companion: { workId: 'series:ice-halos', note: '想跟着完整推导走，可以随时回到《现代冰晕研究漫谈》；本站收录作者稿全文，按原章节顺序阅读。' },
  },
  {
    id: 'spectrum-to-colour', title: '从光谱到颜色',
    description: '从色觉、颜色表示与光谱渲染出发，动手重建天空和地影，再回到白平衡与相机。',
    introduction: '先读颜色的计算工具，也可以直接进入天空与月食的实验。',
    steps: [
      { workId: 'article:color-space-basics' },
      { workId: 'article:color-space-conversion', transition: '知道颜色怎样用坐标表示后，先分清换一种表示和换一个色彩空间分别改变了什么，免得把坐标变换当成颜色变化。' },
      { workId: 'article:spectral-rendering', transition: '坐标工具备齐了，现在从一条光谱开始计算：不同波长的能量，怎样变成屏幕上的 RGB？' },
      { workId: 'article:mie-rainbow', transition: '几何光学能给出主虹的颜色，内侧的细条纹却还等着解释。把水滴大小与波动效应放进米氏散射，再算一次彩虹。' },
      { workId: 'project:cerulea', transition: '从水滴转向空气分子，光谱到图像的链条还有另一种检验。让阳光穿过大气，逐层加入分子、气溶胶和臭氧，看晴空与暮光怎样出现。' },
      { workId: 'project:umbrelume', transition: '天空看的是散射进视线的光。转到地球的影子里，追踪阳光绕过地球大气后的折射与消光，看月食的红与边缘绿松石带怎样成形。' },
      { workId: 'article:white-balance', transition: '模型给出了光谱，画面有多蓝、多红却还受观看条件影响。回头分清光源、白点与白平衡各自做了什么。' },
      { workId: 'article:camera-colour', transition: '白平衡能调整通道增益，却不能包办相机的颜色准确性。最后看传感器的光谱响应与颜色匹配，追问相机何时能接近人眼。' },
    ],
  },
];

export const relations: Relation[] = [
  { from: 'series:mountains', to: 'project:altiora', explanation: '文章把看山的感受拆成问题；Altiora 让峡谷、山墙和站位成为可以亲手改变的条件。' },
  { from: 'series:folds', to: 'project:folds', explanation: '文章沿着生长差异、厚度与自接触拆解褶皱，项目把这些条件变成可观看的展览与可调节的模型。读到一个问题，就能去实验里换一组条件。' },
  { from: 'series:calendar', to: 'article:measure-latitude', explanation: '两处都从地面观测建立天球模型：历法用日月的轨迹测周期，测纬度则从一天的日影反推出极轴与地面的夹角。可以先动手测一测，再回到历法第五篇看三道与坐标。' },
  { from: 'project:cerulea', to: 'article:spectral-rendering', explanation: '天空模型先求各方向的光谱，再经色匹配函数与显示映射成为画面；这篇文章解释后半条链。' },
  { from: 'project:cerulea', to: 'article:white-balance', explanation: '比较臭氧或气溶胶的颜色效应时，需要分清大气改变了光谱，还是观看端改变了白点与曝光。' },
  { from: 'project:cerulea', to: 'project:lumice', explanation: '同是重建天空里的光：Lumice 追踪冰晶中的折射与反射，Cerulea 计算分子和气溶胶中的散射与吸收。' },
  { from: 'project:umbrelume', to: 'article:spectral-rendering', explanation: '地影中的每个位置都有透射光谱；从光谱积分到屏幕颜色，仍需同一套色匹配与显示工具。' },
  { from: 'project:umbrelume', to: 'article:white-balance', explanation: '月食有多红既取决于大气透射，也取决于曝光与白点；演示里可以一键切到均匀中性屏，把月面反照率剥离出来单独看。' },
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
  { from: 'article:spectral-rendering', to: 'article:mie-rainbow', explanation: '从主虹的几何光学计算继续走向波动散射，把水滴大小放进模型，比较附属虹、华与佛光的颜色。' },
  { from: 'article:spectral-rendering', to: 'article:white-balance', explanation: '白平衡把光谱渲染中的光源、白点和观看条件带回具体场景。' },
  { from: 'article:spectral-rendering', to: 'article:camera-colour', explanation: '两篇分别从显示与相机端解释光谱如何变成颜色。' },
  { from: 'article:white-balance', to: 'article:camera-colour', explanation: '一个讨论观看条件下的颜色恒常性，一个讨论相机如何接近人眼结果。' },
];
