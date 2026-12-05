import celestial from '../assets/celestial-sphere.png';
import mountains from '../assets/mountain-view.png';
import pyramids from '../assets/pyramid-halos.png';
import spectrum from '../assets/spectrum-blackbody-colours.jpg';
import cameraResponse from '../assets/camera-corrected-response.jpg';
import crystalPath from '../assets/ice-crystal-ray-path.jpg';
import ceruleaSky from '../assets/cerulea-sky.png';
import umbrelumeEclipse from '../assets/umbrelume-eclipse.png';
import ceruleaRayleigh from '../assets/cerulea-rayleigh-v3.png';
import ceruleaAerosol from '../assets/cerulea-aerosol-v3.png';
import ceruleaOzone from '../assets/cerulea-ozone-v3.png';
import ceruleaTwilight from '../assets/cerulea-twilight-v3.png';
import umbrelumeMolecular from '../assets/umbrelume-molecular.png';
import umbrelumeFreeTroposphere from '../assets/umbrelume-free-troposphere.png';
import umbrelumeShadowProfile from '../assets/umbrelume-shadow-profile.png';

export const media = {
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
    alt: 'Cerulea 的低太阳高度天空模拟图，中央近地平线处呈橙黄，向上渐变为暗灰蓝；没有太阳圆盘或地景。',
    caption: '太阳将落时，朝向太阳的漫射天空。此图为修复前存档，未据当前核重算。',
    credit: 'Cerulea 公开存档 sky_03.png · 章佳杰',
  },
  umbrelumeEclipse: {
    image: umbrelumeEclipse,
    alt: 'Umbrelume 的中性月面屏模拟图：月盘从左侧橙红渐变为右侧浅白与淡蓝，原图保留统一 +12 EV 和距影轴 2860 km 的说明。',
    caption: '在自由对流层之上加入平流层背景，继续用同一曝光看地影中的光。固定先验仍留下观测残差。',
    credit: 'Umbrelume 公开生产图 l25_stratosphere.png · 章佳杰',
  },
  ceruleaRayleigh: {
    image: ceruleaRayleigh,
    alt: '瑞利散射基线：左上对数坐标比较天顶与向日侧近地平光谱，左下为透视天空，右侧为同场 180 度等距鱼眼。',
    caption: '只留下分子散射，蓝天与地平白化已有了起点。谱线解释颜色，两个视图帮助定位方向。',
    credit: 'Cerulea 公开图 layer_story_rayleigh_v3.png · 章佳杰',
  },
  ceruleaAerosol: {
    image: ceruleaAerosol,
    alt: '气溶胶实验：左上比较同一近地平方向的纯分子与加入气溶胶的光谱，左下和右侧只显示加入气溶胶后的透视及鱼眼天空。',
    caption: '加入气溶胶后，绿红端相对抬升，天空发白。两态比较在谱图中，天空视图只显示加入后的状态。',
    credit: 'Cerulea 公开图 layer_story_aerosol_v3.png · 章佳杰',
  },
  ceruleaOzone: {
    image: ceruleaOzone,
    alt: '臭氧实验：左上比较太阳高度 3 度时加入臭氧与 NO₂ 前后的天顶光谱，绿红波段出现吸收凹槽，下方及右侧为另一次同场增补求解的天空视图。',
    caption: '臭氧在绿红区留下吸收凹槽。谱线与天空来自分别记录的求解，完整来源见展开说明。',
    credit: 'Cerulea 公开图 layer_story_ozone_v3.png · 章佳杰',
  },
  ceruleaTwilight: {
    image: ceruleaTwilight,
    alt: '太阳在地平下 4 度的暮光三态对照：球面一次散射、加入球面 Monte Carlo 高阶项、平面世界，各配透视和鱼眼视图。',
    caption: '同一暮光场景，比较球面一次散射、MC 高阶项与平面近似。此为修复前存档，MC 只作定性对照。',
    credit: 'Cerulea 公开存档 layer_story_twilight_v3.png · 章佳杰',
  },
  umbrelumeMolecular: {
    image: umbrelumeMolecular,
    alt: '分子大气基线的中性月面屏：内部偏暖，外侧偏浅冷色；原图保留全局 +12 EV、影轴距 2860 km 与显示边界说明。',
    caption: '分子大气已能给出暖色内部与浅冷色外缘。这个基线保留臭氧，还没有气溶胶。',
    credit: 'Umbrelume 公开图 figures/mainline/l1_molecular.png · 章佳杰',
  },
  umbrelumeFreeTroposphere: {
    image: umbrelumeFreeTroposphere,
    alt: '加入自由对流层气溶胶的中性月面屏，靠影轴一侧变暗；全局 +12 EV，与分子及双层图同几何、同曝光。',
    caption: '只加入自由对流层气溶胶，靠影轴一侧变暗。与分子态同几何、同曝光，比较消光带来的增量。',
    credit: 'Umbrelume 公开图 figures/mainline/l2_free_troposphere.png · 章佳杰',
  },
  umbrelumeShadowProfile: {
    image: umbrelumeShadowProfile,
    alt: '双层背景下的径向剖面：横轴为影轴距，曲线为相对食外太阳的明视觉照度；下方依次为共同曝光臭氧开关色带和逐半径等亮的色度诊断。',
    caption: '沿影轴距离，把亮度曲线与颜色变化分开看。最后一条等亮色带已去掉亮度，只诊断色度。',
    credit: 'Umbrelume 公开图 figures/mainline/shadow_profile.png · 章佳杰',
  },
  crystalPath: {
    image: crystalPath,
    alt: '一束光射入六角冰晶，在各个表面发生折射与反射，并分出多条可能光路的示意图。',
    caption: '追踪冰晶中所有折射和反射的光线。',
    credit: '《绘光：冰晕模拟的故事》原文示意图 · 章佳杰',
  },
} as const;

export type MediaId = keyof typeof media;

export const mediaIds = Object.keys(media) as [MediaId, ...MediaId[]];
