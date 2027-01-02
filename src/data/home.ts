export const home = {
  introduction: '你好，我是佳杰。这里是我的个人网站。',
  headline: ['理解一个现象，', '试着把它重新造出来。'],
  description: '我喜欢从眼前的小事开始追问：核桃仁怎么起皱，峡谷怎样衬出雪山，日月的周期又怎样拼成日历。我会写下来，也造个模型试一试，想邀你一起琢磨。',
  reading: ['ice-halos', 'colour-space-spectral-rendering', 'calendar', 'mountains', 'folds'],
  paths: ['understand-halos', 'spectrum-to-colour'],
  trails: [
    { id: 'light', summary: '不止冰晶与月食：从色觉、光谱渲染、彩虹到晴空暮光，走完光的两条完整路径。', href: '/explore/#trail-light', label: '去探索页，走完光的两条路' },
    { id: 'mountains', summary: '离开飞来寺之后：把照相机搬进 11,853 个城市和村庄，再试试贡嘎窗口与南迦巴瓦视差。', href: '/writing/articles/mountains-3/', label: '读第三篇：山脚下住了多少人' },
    { id: 'morphogenesis', summary: '剥掉核桃壳之后：从局部生长、自接触到非欧尺子，再到实验台亲手涂一段生长场。', href: '/explore/topics/morphogenesis/', label: '看万物成形的全部文章与实验' },
    { id: 'time', summary: '除了从头发明历法，还可以只用一张白纸、一支笔和一天的日影，测出当地纬度。', href: '/writing/articles/measure-latitude/', label: '读《我用一张纸一支笔，测量了当地纬度》' },
  ],
  about: '「光怪陆离的小屋」原来是我的微信公众号。搬到这里，文章和程序有了可以互相串门的地方。我把这些追问慢慢写下来，也想留个地方，认识有相似好奇心的人。',
  folds: {
    question: '核桃仁为什么长得那么像大脑？',
    summary: '我起初是被它们相似的样子吸引的。若把硬壳拿掉，褶皱还会长出来吗？先并排看看，再到模型里改变生长与厚度。',
    projectId: 'folds', seriesId: 'folds',
    mediaIds: ['foldsWalnut', 'foldsBrain'] as const,
  },
  meili: {
    question: '把澜沧江大峡谷填平，梅里雪山会矮多少？',
    summary: '我把填谷的假想放进了地形模型。人留在原地，改动的只有眼前的谷地；先猜，再来回比较看看。',
  },
  crystal: {
    question: '一块小冰晶，怎么在天空画出光环？',
    summary: '我想从一束光开始，追着它穿过冰晶。把许多光路放回天空，再看看太阳旁的亮斑和头顶的弧怎样出现。',
  },
  calendar: {
    question: '假如从没见过日历，你会怎样发明一个？',
    summary: '先观测太阳和月亮，再协调那些不肯整齐合拍的周期。我试着忘掉现成的月份与节气，从头拼出一套历法。',
  },
  eclipse: {
    question: '月亮走进地球的影子，为什么还会发红？',
    summary: '地球挡住了直射阳光，大气却给光留了一条弯路。我想沿这条路走一遍，也看看本影边缘的颜色从哪里来。',
  },
  stitch: {
    caption: '这里每一根线都是直的：圆周上 200 枚钉子，第 n 枚连到第 k×n 枚。弯的是它们一起围出来的形状。k = 3 时的肾形线，就是阳光照进咖啡杯、杯底那道亮弧的完整样子。划过去可以拨动它们。简单规则放在一起，能围出谁也没直接画过的曲线；我也喜欢这样理解问题。',
  },
};
