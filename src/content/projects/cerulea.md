---
title: Cerulea
subtitle: 把天空拆开，一次只加回一种物理
kind: 研究代码
summary: 先只留下空气分子，再依次加回气溶胶、臭氧与地球曲率。我想看看，从头顶的晴蓝到日落后的维纳斯带，天空的颜色究竟在哪一步变了。
media: ceruleaSky
relatedSeries: []
demo:
  url: https://cerulea.wonderloom.space/
  label: 打开在线交互演示
  experiments:
    - question: 日落后背向太阳，看见地影与维纳斯带
      params: h=-3&yaw=180&pitch=8&aod=0.05&du=300
    - question: 同一时刻关掉臭氧，暮光蓝去哪了？
      params: h=-2&yaw=90&pitch=30&aod=0.05&du=0
    - question: 把气溶胶拉高，晴空怎样发白？
      params: h=30&aod=0.25&yaw=0&pitch=15&du=300
ladder:
  - title: 只留下空气分子，蓝天能走多远？
    text: >-
      我先拿掉气溶胶与吸收气体，只留下空气分子的瑞利散射。把太阳放在 30° 高度，头顶的深蓝与贴近地平线的浅蓝白竟然一起出现了：短波蓝光更容易被分子散射到眼前，但望向地平线时视线穿过的空气厚得多，蓝光沿途先被消光，光谱逐渐变平，天空自然褪成浅蓝白——不必先给天空“涂上”蓝色。
    media: ceruleaRayleigh
  - title: 放回气溶胶，天空为什么发白？
    text: >-
      保持太阳高度、臭氧和曝光基准完全不变，只加回一层大陆气溶胶（AOD = 0.15）。气溶胶粒子比空气分子大得多，米氏散射对各波段一视同仁，且强烈向前集中；绿红波段一起被抬高之后，太阳周围立刻浮出一圈亮白晕，近地平也泛起熟悉的乳白薄雾感。
    media: ceruleaAerosol
  - title: 太阳降低后，臭氧从光谱里拿走什么？
    text: >-
      很多人以为日落后的“蓝调时刻”还是瑞利散射的功劳。把太阳降到地平线下 1.5°、在同一曝光下直接开关臭氧就能看穿：斜射阳光长距离穿过平流层时，臭氧的 Chappuis 吸收带在 500–700 nm 间挖掉一大块黄橙光。关掉臭氧，天顶会退回暗沉的黄绿灰；打开 300 DU 臭氧，深邃的暮光蓝才真正登场。
    media: ceruleaOzone
  - title: 太阳落下去，平面世界还够用吗？
    text: >-
      最后把太阳再压到地平线下 3.5°，把真实球面大气和平面近似并排摆在一起。在没有地球曲率的平面世界里，背向太阳一侧的低空亮带直贴地平线；只有真实的球壳遮挡，才会在地平线上抬起一道暗蓝的地球本影，并把红化的高空斜射阳光托举成拱形的粉红维纳斯带。
    media: ceruleaTwilight
links:
  - label: 查看 GitHub 源码
    url: https://github.com/LoveDaisy/Cerulea
---
天空从来不是一块均匀的蓝色背景。我做 Cerulea，想把头顶的深蓝、太阳周围的亮白、日落后的蓝调时刻，以及东方地平线上那道粉红的维纳斯带一一拆开，看看它们各自需要什么物理。

下面的每一步都先从第一性原理计算各方向的光谱辐亮度，再经人眼色匹配函数与色调映射变成画面。你可以先点开一个感兴趣的问题进浏览器动手试，也可以顺着四层图版，一步步把天空搭回来。

<details>
<summary>模型边界、显示约定与本机复现</summary>

### 计算模型与边界

Cerulea 采用海平面晴空标准大气（分子瑞利散射、大陆型气溶胶先验、臭氧 Chappuis 吸收带与微量 NO₂），以球面一次散射叠加多次散射（`hybrid-sos`）求解全天光谱场。模型专注拆解干净晴空与暮光的大气光学机制，不包含云层、地表反射、真实地形或直射太阳圆盘；画面下缘统一按黑色地平线截断。

### 在线演示与曝光显示约定

在线交互演示在浏览器里载入预计算的天空光谱场并实时重建任意相机视角，无需安装 Python。页面中的四组阶梯图与开场图均基于当前求解核生成，经 CIE 色匹配函数与 ACES 色调映射渲染；同组对比面板锁定一致的曝光基准，不同太阳高度场景（例如晴空日景与日落暮光）曝光各自适配，不跨组直接凭像素比较绝对物理亮度。光谱怎样成为可显示颜色，可继续阅读[《光谱渲染的几个例子》导读](/writing/articles/spectral-rendering/)与[色彩科学](/explore/topics/color-science/)。

### 在本机复现

这是使用 `uv` 管理环境的 Python 研究代码。按仓库 README 安装后，可用 `uv run python -m skycolor.cli render` 渲染任意天空视角，或用 `uv run python -m skycolor.cli chart` 查看指定方向的色度坐标。例如渲染开场低太阳天空图：

```sh
uv run python -m skycolor.cli render --sun-elevation 3 --sun-azimuth 0 \
  --preset clear --aod 0.05 --n-zenith 25 --n-azimuth 37 \
  --approximation hybrid-sos --camera perspective --size 1600x900 \
  --yaw 0 --pitch 14 --hfov 100 --exposure 0.03 --tonemap aces \
  --no-sun --no-ground --out sunset.png
```

</details>
