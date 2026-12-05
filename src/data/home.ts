import type { WorkId } from './content-network';
import type { MediaId } from './media';

type LightPathStep = {
  id: string;
  title: string;
  description: string;
  workId: WorkId;
  sourceIds: string[];
  mediaId: MediaId;
};

const lightPath: LightPathStep[] = [
  { id: 'lumice', title: 'Lumice：让冰晶中的光路显形', description: '先从一块冰晶开始。让光折射、反射，再把许多条光路放回天空，看看弧与环怎样出现。', workId: 'project:lumice', sourceIds: ['halo-origin'], mediaId: 'crystalPath' },
  { id: 'spectrum', title: '光谱渲染：光怎样变成颜色', description: '光线不只有方向，还有不同波长的能量。把光谱经由人眼的色匹配函数，变成屏幕上能显示的颜色。', workId: 'article:spectral-rendering', sourceIds: ['spectral-rendering'], mediaId: 'spectrum' },
  { id: 'cerulea', title: 'Cerulea：一层层搭出天空', description: '换掉冰晶，先只留下空气分子。再加气溶胶、臭氧与多次散射，从晴空走向日落后的暮光。', workId: 'project:cerulea', sourceIds: [], mediaId: 'ceruleaSky' },
  { id: 'umbrelume', title: 'Umbrelume：走进地球的影子', description: '把一块均匀的中性屏放进地影。让阳光穿过地球边缘的大气，看折射与吸收怎样留下红与冷色。', workId: 'project:umbrelume', sourceIds: [], mediaId: 'umbrelumeEclipse' },
];

export const home = {
  introduction: '你好，我是佳杰。这里是我的个人网站。',
  headline: ['一些想弄明白的问题，', '一些动手做出来的东西。'],
  description: '从天空中的光环，到日月运行的周期，再到一座山的巍峨。把问题拆开，动手试试，然后从自己的视角重新理解。',
  featured: ['calendar', 'mountains', 'ice-halos'],
  reading: ['ice-halos', 'calendar', 'mountains'],
  paths: ['understand-halos', 'spectrum-to-colour'],
  about: '我喜欢研究一个问题，把它拆开，再重新组装。这里放着沿途写下的文章、做出的程序，以及还在生长的好奇心。',
  lightPath,
  // 正式首页首屏绕线板的说明与光线线索的收束句。
  stitch: {
    caption: '这里每一根线都是直的：圆周上 200 枚钉子，第 n 枚连到第 k×n 枚。弯的是它们一起围出来的形状——k = 3 时的肾形线，就是阳光照进咖啡杯、杯底那道亮弧的完整样子。划过去可以拨动它们。',
  },
  lightPathClosing: '冰晶里的光路、晴空的蓝、地影里的红：先拆开条件，再把可计算的光一点点放回去。',
};
