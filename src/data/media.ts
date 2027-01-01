import type { ImageMetadata } from 'astro';

import celestial from '../assets/celestial-sphere.png';
import mountains from '../assets/mountain-view.png';
import meili from '../../public/home/meili-0.webp';
import pyramids from '../assets/pyramid-halos.png';
import spectrum from '../assets/spectrum-blackbody-colours.jpg';
import cameraResponse from '../assets/camera-corrected-response.jpg';
import crystalPath from '../assets/ice-crystal-ray-path.png';
import ceruleaSky from '../assets/cerulea-sky-hero.png';
import umbrelumeEclipse from '../assets/umbrelume-hero-moon.png';
import ceruleaRayleigh from '../assets/cerulea-rayleigh-zh.png';
import ceruleaAerosol from '../assets/cerulea-aerosol-zh.png';
import ceruleaOzone from '../assets/cerulea-ozone-zh.png';
import ceruleaTwilight from '../assets/cerulea-twilight-zh.png';
import umbrelumeGeometry from '../assets/umbrelume-geometry-zh.png';
import umbrelumeOzoneCompare from '../assets/umbrelume-ozone-compare-zh.png';
import umbrelumeAerosolCompare from '../assets/umbrelume-aerosol-compare-zh.png';
import umbrelumeShadowProfile from '../assets/umbrelume-shadow-profile-zh.png';

import foldsWalnut from '../assets/folds-walnut-top.webp';
import foldsBrain from '../assets/folds-brain-top.webp';

export type ResearchMedium = {
  alt: string; caption: string; credit: string;
  creditUrl?: string; license?: string; licenseUrl?: string;
  sourceLinks?: readonly { label: string; url: string }[];
} & ({ image: ImageMetadata } | { articleId: string; asset: string });

export const media = {
  meili: {
    image: meili,
    alt: '飞来寺附近固定眼位的梅里原貌网格山景，近坡在前，雪峰在后。',
    caption: '去实验中填起眼前的峡谷。Altiora 原貌取样，固定机位；雪、雾与光照为示意。',
    credit: '章佳杰 · Altiora；Copernicus GLO-30 数据署名与许可',
    creditUrl: '/home/meili-notice.txt',
    license: '取样条件', licenseUrl: '/home/meili-source.json',
  },
  darjeeling: {
    articleId: 'mountains-1', asset: 'darjeeling-hills.jpg',
    alt: '从大吉岭圣保罗学校远望城镇和干城章嘉峰，近处是校舍与山坡上的屋舍。',
    caption: '从大吉岭圣保罗学校望出去。',
    credit: 'Chenu2607',
    creditUrl: 'https://commons.wikimedia.org/wiki/File:View_of_kanchenjunga_and_darjeeling_hills_from_st.pauls_school,darjeeling.jpg',
    license: 'CC BY-SA 4.0', licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
  },
  foldsWalnut: {
    image: foldsWalnut,
    alt: '核桃仁模型的俯视图，两侧各有一道横向缺口。',
    caption: '核桃仁 · 生长模拟',
    credit: 'Folds 生长模拟 · 章佳杰',
  },
  foldsBrain: {
    image: foldsBrain,
    alt: '大脑模型的俯视图，沟在两个半球上各自蜿蜒。',
    caption: '大脑 · 生长模拟',
    credit: 'Folds 生长模拟 · 章佳杰',
  },
  foldsCageCompare: {
    articleId: 'folds-1', asset: 'walnut-cage-compare.webp',
    alt: '左：无壳、无隔板的子叶向外铺展；右：有壳、有隔板的子叶遇壁折回。',
    caption: '左：无壳、无隔板，子叶向外铺展。右：有壳、有隔板，子叶遇壁折回。这是生长模拟。两组采用相同的指定生长规则，但形变会改变拥挤反馈，两组最终增长量并不相同。',
    credit: 'Folds 生长模拟 · 章佳杰',
    sourceLinks: [
      { label: '来源与版本', url: 'https://github.com/LoveDaisy/folds/blob/18280d9f057e239450b12b1c0c62951f952b0680/web/story/media/stage2/walnut-cage-compare.webp' },
      { label: '展览对照原图', url: 'https://folds.wonderloom.space/web/story/media/stage2/walnut-cage-compare.webp' },
    ],
  },
  celestial: {
    image: celestial,
    alt: '天球模型：当地地平面、天赤道与北天极；北天极高度对应当地纬度。',
    caption: '从地面上的观测，建立一个天球模型。',
    credit: '《重新发明农历》原创示意图 · 章佳杰',
  },
  mountains: {
    image: mountains,
    alt: '南迦巴瓦顶峰的模拟全景，以方位角和俯仰角呈现四周山地。',
    caption: '站到山顶，把周围的地形展开来看。',
    credit: '章佳杰计算绘图 · 基础地形数据：SRTM',
  },
  pyramids: {
    image: pyramids,
    alt: '锥晶冰晕的三组模拟全景对照，展示不同条件下的晕环结构。',
    caption: '晶体变了，天空中的图案会怎样变化？',
    credit: '《现代冰晕研究漫谈》原创模拟图 · 章佳杰',
  },
  spectrum: {
    image: spectrum,
    alt: '黑体辐射的计算颜色图：横轴为温度，纵轴为相对亮度；颜色从深红、橙黄过渡到白与蓝。',
    caption: '从光谱分布计算可显示颜色的一个例子。',
    credit: '《光谱渲染的几个例子》原文配图 · 章佳杰',
  },
  cameraResponse: {
    image: cameraResponse,
    alt: '佳能 600D 与尼康 D90 经过色彩校正后的光谱响应曲线，横轴为波长，纵轴为灵敏度。',
    caption: '校正后的相机响应，向人眼的色彩匹配结果靠近。',
    credit: '《相机拍到的照片颜色是怎么和人眼看到的结果吻合的？》原文配图 · 章佳杰',
  },
  ceruleaSky: {
    image: ceruleaSky,
    alt: 'Cerulea 的日落低太阳天空模拟图：近地平线处呈温暖的浅金黄，向上平滑过渡为清澈的暮蓝，没有太阳圆盘或地景。',
    caption: '太阳低悬时，朝向太阳的漫射天空：同一套大气模型从光谱积分到像素的结果。',
    credit: 'Cerulea 天空光谱模拟 · 章佳杰',
  },
  umbrelumeEclipse: {
    image: umbrelumeEclipse,
    alt: 'Umbrelume 模拟的月全食阶段月面图：左侧深处本影呈铜红暗部，经暖橙过渡到右侧本影边缘的一道绿松石带，表面覆盖 LRO 真实月面反照率纹理。',
    caption: '正在穿过地球本影边缘的月亮：左侧深红、右侧透出一道绿松石带。',
    credit: 'Umbrelume 月食光谱模拟 · 章佳杰',
  },
  ceruleaRayleigh: {
    image: ceruleaRayleigh,
    alt: '纯分子晴空模拟（太阳高度 30 度，无气溶胶、无臭氧）：左侧对比天顶与近地平的归一化光谱，中间为面向太阳的透视天空，右侧为全天鱼眼视图。',
    caption: '只留空气分子，头顶的深蓝与贴近地平线的浅蓝白就同时出现了。',
    credit: 'Cerulea 物理拆解 · 章佳杰',
  },
  ceruleaAerosol: {
    image: ceruleaAerosol,
    alt: '放回气溶胶前后对照（太阳高度 30 度，臭氧 300 DU）：上方为近地平太阳侧光谱对比，下方左右同曝光并排展示无气溶胶晴空与加入大陆气溶胶（AOD 0.15）后的天空。',
    caption: '加入大陆气溶胶（AOD = 0.15），同曝光下太阳周围浮出亮白晕，近地平泛起薄雾感。',
    credit: 'Cerulea 物理拆解 · 章佳杰',
  },
  ceruleaOzone: {
    image: ceruleaOzone,
    alt: '日落后蓝调时刻臭氧对照（太阳高度 -1.5 度，AOD 0.05）：上方天顶光谱标出 500 到 700 纳米的臭氧 Chappuis 吸收带，下方左右同曝光对比无臭氧（0 DU）与有臭氧（300 DU）的侧向天空。',
    caption: '臭氧在 500–700 nm 挖掉黄橙光，日落后的天空才从暗黄绿灰变成深邃暮光蓝。',
    credit: 'Cerulea 物理拆解 · 章佳杰',
  },
  ceruleaTwilight: {
    image: ceruleaTwilight,
    alt: '日落后太阳高度 -3.5 度的球面大气与平面大气四格对照：上排背向太阳，球面大气呈现出低空地影与粉红维纳斯带，平面近似则缺失；下排面向太阳，对比球壳遮蔽与无限平行层的暮光弧差异。',
    caption: '太阳落入地平线以下，只有真实地球曲率能投出地影与粉红维纳斯带。',
    credit: 'Cerulea 物理拆解 · 章佳杰',
  },
  umbrelumeGeometry: {
    image: umbrelumeGeometry,
    alt: '阳光穿过地球大气折射进地影的光学原理示意图：贴近地面的低空对流层光线经强烈瑞利散射与大幅折射，把铜红光送入本影深处；掠过高空臭氧层的光线折射较弱且黄橙光被吸收，把绿松石带投在本影边缘。',
    caption: '低空对流层送去深红，高空臭氧层送去绿松石带——穿过大气高度不同，落点与颜色都不同。',
    credit: 'Umbrelume 光学原理图 · 章佳杰',
  },
  umbrelumeOzoneCompare: {
    image: umbrelumeOzoneCompare,
    alt: '开关臭氧（0 DU 在 +8.1 EV 下对照 300 DU 在 +9.5 EV 下）的月食对照：移除臭氧后通光量增大约 2.7 倍并相应降曝以保持相近亮度与纹理，绿松石带消失、月面过渡为单一橙黄；打开 300 DU 臭氧后右侧本影边缘浮现清透绿松石带；下方为距影轴 4460 km 处的光谱透射率曲线，标出 500 到 700 纳米的 Chappuis 吸收凹槽。',
    caption: '相近亮度下开关臭氧（0 DU 降曝 1.4 EV 对照 300 DU）：600 nm 黄橙光被削弱近 80%，本影边缘才浮出绿松石带。',
    credit: 'Umbrelume 物理拆解 · 章佳杰',
  },
  umbrelumeAerosolCompare: {
    image: umbrelumeAerosolCompare,
    alt: '同一曝光（+10 EV）与 300 DU 臭氧下的三态月食水平对照：从左到右依次为纯分子大气、常规背景气溶胶（OPAC）与高气溶胶/火山灰情景，下方折线展示不同地影半径处相对纯分子基准的亮度比。',
    caption: '越靠近本影中心，光线贴地穿行越长；一旦高空多出气溶胶或火山灰，暗部几乎被一扫而空。',
    credit: 'Umbrelume 物理拆解 · 章佳杰',
  },
  umbrelumeShadowProfile: {
    image: umbrelumeShadowProfile,
    alt: '横穿地球影子的径向剖面（OPAC 背景气溶胶）：上方对数曲线比较有臭氧与无臭氧下相对满月的明视觉照度，标出默认月盘覆盖区间、本影边缘与半影边缘；下方三条色带依次展示 +10 EV 实景曝光（含臭氧、无臭氧）以及逐半径拉齐亮度的等亮度色度诊断。',
    caption: '从本影中心一路走到半影边缘：亮度跨过四个数量级，等亮度色带则把绿松石带的位置清晰标了出来。',
    credit: 'Umbrelume 物理拆解 · 章佳杰',
  },
  crystalPath: {
    image: crystalPath,
    alt: '一束光射入六角冰晶，在各个表面发生折射与反射，并分出多条可能光路的示意图。',
    caption: '追踪冰晶中所有折射和反射的光线。',
    credit: '《绘光：冰晕模拟的故事》原文示意图 · 章佳杰',
  },
} as const satisfies Record<string, ResearchMedium>;

export type MediaId = keyof typeof media;

export type StaticMediaId = { [K in MediaId]: typeof media[K] extends { image: unknown } ? K : never }[MediaId];

export const mediaIds = Object.keys(media) as [MediaId, ...MediaId[]];
