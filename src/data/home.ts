import type { WorkId } from './content-network';
import type { StaticMediaId } from './media';

type LightPathStep = {
  id: string;
  title: string;
  description: string;
  workId: WorkId;
  sourceIds: string[];
  mediaId: StaticMediaId;
};

const lightPath: LightPathStep[] = [
  { id: 'lumice', title: 'Lumice：让冰晶中的光路显形', description: '先从一块冰晶开始。让光折射、反射，再把许多条光路放回天空，看看弧与环怎样出现。', workId: 'project:lumice', sourceIds: [], mediaId: 'crystalPath' },
  { id: 'spectrum', title: '光谱渲染：光怎样变成颜色', description: '光线不只有方向，还有不同波长的能量。把光谱经由人眼的色匹配函数，变成屏幕上能显示的颜色。', workId: 'article:spectral-rendering', sourceIds: ['spectral-rendering'], mediaId: 'spectrum' },
  { id: 'cerulea', title: 'Cerulea：一层层搭出天空', description: '换掉冰晶，先只留下空气分子。再逐层加回气溶胶、臭氧与地球曲率，从晴空走向日落后的暮光。', workId: 'project:cerulea', sourceIds: [], mediaId: 'ceruleaSky' },
  { id: 'umbrelume', title: 'Umbrelume：走进地球的影子', description: '让阳光绕过地球边缘的大气，折射进本影里的月面。拆开瑞利散射、臭氧吸收与气溶胶，看铜红血月与边缘的绿松石带从哪儿来。', workId: 'project:umbrelume', sourceIds: [], mediaId: 'umbrelumeEclipse' },
];

export const home = {
  introduction: '你好，我是佳杰。这里是我的个人网站。',
  headline: ['理解一个现象，', '试着把它重新造出来。'],
  description: '天空中的光环怎样形成，日月的周期怎样拼成日历？我写文章，把理解讲清楚；也写程序，把这些理解变成可计算的条件，看看能不能重现眼前的现象。',
  featured: ['calendar', 'mountains', 'ice-halos'],
  reading: ['ice-halos', 'colour-space-spectral-rendering', 'calendar', 'mountains', 'folds'],
  paths: ['understand-halos', 'spectrum-to-colour'],
  questionSummaries: {
    calendar: '假如一个外星人来到地球，对已有的历法一无所知，它会怎样设计日历？先观测太阳和月亮，再试着协调那些不肯整齐合拍的周期。',
  } as Record<string, string>,
  about: '「光怪陆离的小屋」原来是我的微信公众号。搬到这里，文章和程序有了可以互相串门的地方：一篇推导里没讲完的事，可以接着去模型里试；程序遇到的难题，也值得回来写清楚。',
  folds: {
    question: '核桃仁为什么长得那么像大脑？',
    summary: '把硬壳拿掉，褶皱还会长出来吗？从核桃仁和大脑出发，沿着生长、厚度与自接触，一边读，一边在模型里试。',
    projectId: 'folds', seriesId: 'folds',
    mediaIds: ['foldsWalnut', 'foldsBrain'] as const,
  },
  lightPath,
  // 正式首页首屏绕线板的说明与光线线索的收束句。
  stitch: {
    caption: '这里每一根线都是直的：圆周上 200 枚钉子，第 n 枚连到第 k×n 枚。弯的是它们一起围出来的形状。k = 3 时的肾形线，就是阳光照进咖啡杯、杯底那道亮弧的完整样子。划过去可以拨动它们。简单规则放在一起，能围出谁也没直接画过的曲线；我也喜欢这样理解问题。',
  },
  lightPathClosing: '冰晶里的光路、晴空的蓝、地影里的红：先拆开条件，再把可计算的光一点点放回去。',
};
