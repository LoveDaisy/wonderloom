# 内容与素材来源

## 本轮内容网络（2026-10-19）

公开文章分两轨。写作仓《现代冰晕研究漫谈》的章节（halo-N）不做人工登记：title/url 的唯一权威是写作仓 frontmatter，构建时由 [`src/lib/content.ts`](../src/lib/content.ts) 从 `authorArticles` collection 运行时派生（无发表 URL 的稿件不产生来源记录）。其余人工条目（写作仓之外的公开文章）的稳定 `sourceId`、核验后的标题和 URL 仅维护在 [`src/data/content-sources.ts`](../src/data/content-sources.ts)。系列目录和单篇导读只引用 `sourceId`，不在多处手写标题或链接。

独立核验映射在 [`src/data/source-evidence.ts`](../src/data/source-evidence.ts)：原有 13 条人工条目均独立读取已发表快照的标题与 URL，保存快照相对定位、核验日期和 SHA-256；2026-12-17 新增测纬度的独立快照证据，现共 14 条。构建会对照两份数据，缺失来源或不一致的标题/URL 会失败。作者稿章节不进入该映射——其来源由生成 manifest 的 source SHA 追溯（公网 `/writing-lab/source.json` 可查），知乎标题/URL 仅是历史发表证据。

历史核验日期为 2026-10-17／19，独立彩虹于 2026-12-16 补入人工历史记录。导读不冒充全文。当前六篇色彩文章与《绘光》均在本站独立读完，唯一编辑正文、旧文修订、新图条件与配图署名见[正式稿说明](colour-publication.md)；历史标题、URL 与快照散列保留在后台来源记录，不作为制式页面入口。Writing-Lab 的候选、私有稿和机器快照保持原有身份，只读取选定材料整理站点稿。

## 内容

- Lumice：公开仓库 <https://github.com/LoveDaisy/Lumice> README；来源版本 `661f6814adafc3ae410096f9f67ed0cbcfe37403`。下载入口指向 Releases 列表，不固定一个容易过期的最新版本。`https://lovedaisy.github.io/Lumice/bench/` 是性能看板，不是在线模拟器。
- Lumice Integral：公开仓库 <https://github.com/LoveDaisy/Lumice-Integral> README 与本地只读 `docs/overview_zh.md` 核验。它是与 Lumice 相互对照的研究/参考代码；不把阶段性研究状态或未来整合说成已经提供的产品能力。
- Cerulea：公开仓库 <https://github.com/LoveDaisy/Cerulea>。开场图保留原公开取件提交 `ffe0132e343b02e37512851d2711f508c6c3e5e1`；本轮阶梯图片与公开物理叙事固定在 `17858a87b10f7971529874bd187bf4e400c0c74f`。另只读核查较新的本地科学说明，保留 2026-11-17 球面一次散射视线积分修复后的旧图边界，来源身份详见下文。运行入口为 `uv run python -m skycolor.cli render` / `chart`；现象展示不是精度认证。项目页直接链接 <https://cerulea.wonderloom.space/>，附准确的参数实验入口，不再经站内 iframe 包裹页；演示载入预计算天空总场并重建视图，不是在浏览器里重跑完整光谱求解器，也不替代离线 Python 流程。
- Umbrelume：公开仓库 <https://github.com/LoveDaisy/Umbrelume>。开场图原取件提交为 `ca318806bf8df03edf16c57a76708d740e907e8f`，本轮三态月面屏及剖面图固定在 `5995fd06f04e39463e235296814451aed89033b8`，其中双层图字节与既有开场图完全相同，复用同一资产。依据 `docs/MAINLINE.zh.md`、`figures/mainline/README.md` 与 `metadata.json` 编写实验叙事；运行入口为 `uv run lunar-eclipse simulate`。中性屏不代表真实月壤或已获验证的完整月食颜色。项目页直接链接 <https://umbrelume.wonderloom.space/>，附准确的参数实验入口，不再经站内 iframe 包裹页；演示在浏览器里即时计算并响应交互，不替代离线 Python 生产流程。
- 现代冰晕研究漫谈：`Writing-Lab/现代冰晕研究漫谈/README.md`，版本 `b7784b8c96c742ee4f49f2277fe424bfda213ae4`。首版列出 0—9 与 8.1 番外的已发表文章，不列未发表提纲。
- 重新发明农历：`Writing-Lab/日月运行与历法/`，版本 `5c1a5d0c1e15189dc4e5c17a45e568d22392ba4e`，公开快照确认五篇文章。
- 寻找高山：第一篇保留 <https://zhuanlan.zhihu.com/p/666675246> 的历史证据。2026-12-31 隔离演练使用 writing-notes `423222b` 的四篇定稿与原图，以及 Altiora 研究仓固定提交 `87ba11d`；这些 SHA 不代表将来的公开 main。二至四篇以本站为第一发表平台，来源、研究契约及正式发布取证顺序见[专题发布说明](mountains-altiora-preview.md)，该记录不作为上线凭据。
- 作者姓名与网站介绍：作者本人在本次建站讨论中的陈述；GitHub 用户名来自已登录账号与公开项目。

## 图片

| 网站文件 | 原始相对位置 | 生成依据 / 说明 |
|---|---|---|
| `src/assets/celestial-sphere.png` | `Writing-Lab/日月运行与历法/img/celestial_sphere_01.png` | 同目录 `plot_celestial_sphere.nb`，第五篇正文引用的原创示意图 |
| `src/assets/mountain-view.png` | `Writing-Lab/Interesting Applications of DEM/imgs/view-height-map.png` | `codes/matlab/main_plot_Namjagbarwa_range_map.m` 生成；基础数据 SRTM 90 m；文章第一篇引用 |
| `src/assets/pyramid-halos.png` | `Writing-Lab/现代冰晕研究漫谈/09-pyramid/img/panorama_triptych.png` | 同章 `code/fig_panorama_triptych.py`，Lumice 渲染与作者排版 |

高山图片来源版本：`475a2faa23de10e14e492a7dafc60823ad4740ae`。图片原件随网站保存，展示时只缩放和合理压缩；无裁剪坐标轴、滤色或重新解释计算结果。点击图可查看完整原图。

来源仓库版本是定位上下文，复制文件的 SHA-256 另记于 `asset-checksums.txt`，以覆盖源仓库存在未提交素材的情况。

### 天空与月食生产图（2026-11-16）

以下两图直接下载自公开固定提交，不取本地工作树，也未运行源仓脚本。下载原件与本站资产分别计算 SHA-256，并以 `cmp` 逐字节核对；未裁剪、滤色或重编码。页面由 `ResearchFigure` 等比展示，原图入口保留所有标注。

| 网站文件 | 固定公开原件与同版本说明 | 尺寸 / 原件 SHA-256 |
|---|---|---|
| `src/assets/cerulea-sky.png` | [Cerulea / figures/sky_03.png](https://github.com/LoveDaisy/Cerulea/blob/ffe0132e343b02e37512851d2711f508c6c3e5e1/figures/sky_03.png)；[同提交图录](https://github.com/LoveDaisy/Cerulea/blob/ffe0132e343b02e37512851d2711f508c6c3e5e1/figures/README.md) | 640×320，48865 bytes；`d967e14e97397435b4098adfd784b6a6992612376ff62dce807fe34f82b63160` |
| `src/assets/umbrelume-eclipse.png` | [Umbrelume / figures/mainline/l25_stratosphere.png](https://github.com/LoveDaisy/Umbrelume/blob/ca318806bf8df03edf16c57a76708d740e907e8f/figures/mainline/l25_stratosphere.png)；[同提交读图约定](https://github.com/LoveDaisy/Umbrelume/blob/ca318806bf8df03edf16c57a76708d740e907e8f/figures/mainline/README.md)及[metadata](https://github.com/LoveDaisy/Umbrelume/blob/ca318806bf8df03edf16c57a76708d740e907e8f/figures/mainline/metadata.json) | 929×1098；`64f33271fece2fa90cc32886ab51c39b2d0d09a9cc98aefa8e7c138ec63e1954`，与源 metadata 的 `figures.l25_stratosphere.png.sha256` 一致 |

- **Cerulea 口径**：图录标记生成版本 `6627c00`（与 `7d7ce15` 的 `skycolor/` 相同）；这里的完整 SHA 是公开取件版本，不冒充生成时版本。晴空 `clear`、海平面、AOD550=0.05、臭氧 300 DU；太阳高度 3° 为折射前输入，折射开启；`hybrid-sos`（球面一次散射 + 平面 SOS），380–780 nm / 5 nm。视图朝向太阳，yaw=0°、pitch=14°、hfov=100°，exposure=0.03、ACES、adaptation=None、保色度；无太阳标记、无地面，地平线以下像素只是 no-ground 显示约定，不是地表。原图没有坐标轴或图例，不另加伪造标记。
- **Umbrelume 口径**：同提交 metadata 中 `opac` 态的生产 `moon.png`。自由对流层 2–12 km（AOD550=0.013，50% RH 文献参考）+ 平流层背景 12–35 km（AOD550=0.005），臭氧 300 DU；月距 384400 km，月盘中心距影轴 2860 km；非事件拟合。全局 +12 EV，食外太阳 CIE Y=1；食外太阳光谱经 Bradford 适应至 D65，共同最大通道压缩高光、裁去负线性 sRGB。均匀中性屏不含月壤反射谱、BRDF、入射角明暗或观察者大气；明视觉近似，不含暗适应。保留原图上下的全部英文说明。
- 两项目曝光参数定义不同，不能比较 `0.03` 与 `+12 EV` 来推断物理亮度；压缩后的显示像素也不能替代原始光谱量。

### 物理阶梯图与科学边界补记（2026-12-05）

本轮只选择已经公开的原图，不调用上游生产或重画脚本。GitHub API 确认两仓为 PUBLIC，并确认以下固定提交可读；从固定 raw URL 下载后，逐文件与只读上游及本站资产作字节比较，三者完全相同。所有原有坐标、图例、英文脚注、比例与像素保留，未裁剪、改色或重编码；另将 SHA-256 登记到 `docs/asset-checksums.txt`。下载核对不等于重新验证物理模型。

#### Cerulea：瑞利 → 气溶胶 → 臭氧 → 暮光

公开取件版本：[`17858a87b10f7971529874bd187bf4e400c0c74f`](https://github.com/LoveDaisy/Cerulea/tree/17858a87b10f7971529874bd187bf4e400c0c74f)。同版本的 [figures/README.md](https://github.com/LoveDaisy/Cerulea/blob/17858a87b10f7971529874bd187bf4e400c0c74f/figures/README.md)、[读者主线](https://github.com/LoveDaisy/Cerulea/blob/17858a87b10f7971529874bd187bf4e400c0c74f/docs/physics/MAINLINE.zh.md)与[证据级阶梯](https://github.com/LoveDaisy/Cerulea/blob/17858a87b10f7971529874bd187bf4e400c0c74f/docs/physics/LAYER_STORY.md)承载原始场景与逐 run 来源。本站只选其中四张，不把略过的多次散射或云误写为已经不存在的组件。

| 网站文件 / media ID | 固定公开原件 | 尺寸 / bytes / SHA-256 |
|---|---|---|
| `src/assets/cerulea-rayleigh-v3.png` / `ceruleaRayleigh` | [figures/layer_story_rayleigh_v3.png](https://github.com/LoveDaisy/Cerulea/blob/17858a87b10f7971529874bd187bf4e400c0c74f/figures/layer_story_rayleigh_v3.png) | 1528×937 / 285121 / `28b668952bad39e097894dacd7641efe13c0f72ef528c22040a6e250ac11f371` |
| `src/assets/cerulea-aerosol-v3.png` / `ceruleaAerosol` | [figures/layer_story_aerosol_v3.png](https://github.com/LoveDaisy/Cerulea/blob/17858a87b10f7971529874bd187bf4e400c0c74f/figures/layer_story_aerosol_v3.png) | 1528×940 / 371676 / `2fc61516498441121d7330eb2b9ab8f07258dad0eb0bcf3aa0d76d7d2c06fb2f` |
| `src/assets/cerulea-ozone-v3.png` / `ceruleaOzone` | [figures/layer_story_ozone_v3.png](https://github.com/LoveDaisy/Cerulea/blob/17858a87b10f7971529874bd187bf4e400c0c74f/figures/layer_story_ozone_v3.png) | 1950×937 / 329823 / `3812a3e5fefaf06f95b4064f200b6286a327e80d36deb6d67d742c8785b74a4b` |
| `src/assets/cerulea-twilight-v3.png` / `ceruleaTwilight` | [figures/layer_story_twilight_v3.png](https://github.com/LoveDaisy/Cerulea/blob/17858a87b10f7971529874bd187bf4e400c0c74f/figures/layer_story_twilight_v3.png) | 1779×1013 / 451951 / `255f4a071a8f9684a8a13114ac601b0eb32e07c8465958db072f82dadc6b9468` |

- **求解身份与混合来源**：v3 使用 `experiments/layerstory/data/layer_story_v3.npz`；保留原始 11 次阶梯求解（版本 `286486e`）并加入 `l3_o3_dome_3`（预注册增补，compute-time HEAD `3b9d19c`）。臭氧图的原阶梯谱线和增补天空视图同介质、同场景，但来源不同；不能称作 12 次同版本求解。v3 图在上游由存档零求解重画，本轮连重画也未执行。
- **锁定对照**：瑞利与气溶胶在太阳 30° 场景对比；臭氧转为太阳 3°，用同场重算的上一层介质作桥接，加入 O₃=300 DU 与次要 NO₂ 项。气溶胶图的天空只显示 L2 态，两态对照由谱线承担。暮光为太阳 −4° 同场三态（球面 single、球面 MC、plane-world），不是和上一张不同场景做像素差分。
- **显示**：日景组 exposure=0.03，暮光组 10.0，ACES、adaptation=None；没有逐面板自动曝光。透视与 180° 等距鱼眼采样同一 dome，不增加物理信息；α/β 为相机相对角。太阳标注是折射前输入方向，不是日面；未绘制地面的像素遵循 no-ground 约定。不同曝光组、不同项目或压缩后的像素不可直接比较物理亮度。MC 只有一个种子、有限预算和粗网格，属于定性记录，不是收敛参考。
- **较新科学边界的独立来源**：只读本地上游 `Sky Color Simulation` 的 HEAD 为 `5a49fa743860288ff41f8ff197edaae8eaef4798`；其 `figures/README.md`、`docs/physics/MAINLINE.zh.md`、`docs/physics/SINGLE_VIEW_INTEGRATION.md` 与 `validation/data/single_view_integration/README.md` 记录 2026-11-17 球面一次散射视线积分修复及逐项重验处置，相关记录提交为 `a161d0f165405a012cec915b721be3c7d037a439`。这些较新修复说明**不在上述公开取件提交中**，不伪造公开链接，也不把本地 HEAD 当作图片生成版本。核对时本地修复文档 SHA-256 为 `44e661ded3ffe41bf5eee9b93b31beb9c9156427c8f0da29b50023fdaf39b772`，逐项处置表 SHA-256 为 `4d15e2597894149e55fc140e23ea08657711bdc4edf5438f9c7817833c23e1cf`。
- **修复后的处置**：rayleigh/aerosol/ozone 为纯平面结果，不依赖球面视线积分，可按原来源身份复用；暮光图的 `l5_single_-4` / `l5_mc_-4` 及开场 `sky_03.png` 则依赖已修正的一次项，仍为历史数值，不能代表当前核。本站显式说明未按修复后的内核重算或重验；零求解重画也不能升级它们的证据身份。绝对亮度、角向分布及观测地点差异仍有边界，不以现象图片宣称观测通过。

#### Umbrelume：分子 → 自由对流层 → 双层背景 → 剖面诊断

公开取件版本：[`5995fd06f04e39463e235296814451aed89033b8`](https://github.com/LoveDaisy/Umbrelume/tree/5995fd06f04e39463e235296814451aed89033b8)。同版本 [docs/MAINLINE.zh.md](https://github.com/LoveDaisy/Umbrelume/blob/5995fd06f04e39463e235296814451aed89033b8/docs/MAINLINE.zh.md)、[figures/mainline/README.md](https://github.com/LoveDaisy/Umbrelume/blob/5995fd06f04e39463e235296814451aed89033b8/figures/mainline/README.md)与[metadata.json](https://github.com/LoveDaisy/Umbrelume/blob/5995fd06f04e39463e235296814451aed89033b8/figures/mainline/metadata.json)分别承载科学叙事、显示约定和唯一逐态参数/输入指纹账本。metadata SHA-256 为 `ff7a6f495c06decbf8d5446eb7fdbccce63c0c3d3956eb553b5639e369b00cf5`；四图 hash 均与其 `figures` 字段一致。只读本地上游 HEAD 为 `24fff9b29616eb56466c4c27bf02d9ac3507dcdd`，上述说明及 metadata 与固定公开版本逐字节相同；不把本地 HEAD 当作公开取件版本。

| 网站文件 / media ID | 固定公开原件 | 尺寸 / bytes / SHA-256 |
|---|---|---|
| `src/assets/umbrelume-molecular.png` / `umbrelumeMolecular` | [figures/mainline/l1_molecular.png](https://github.com/LoveDaisy/Umbrelume/blob/5995fd06f04e39463e235296814451aed89033b8/figures/mainline/l1_molecular.png) | 929×1098 / 127346 / `57422665f9835283ff53a55e5ddb5b1bd8c608f7fad4a056344971c2082ade98` |
| `src/assets/umbrelume-free-troposphere.png` / `umbrelumeFreeTroposphere` | [figures/mainline/l2_free_troposphere.png](https://github.com/LoveDaisy/Umbrelume/blob/5995fd06f04e39463e235296814451aed89033b8/figures/mainline/l2_free_troposphere.png) | 929×1098 / 131247 / `41e27daeba23dc7823ba5456c0483e924b8508ec7cd695f7027d2b0d4f8a31ab` |
| `src/assets/umbrelume-eclipse.png` / `umbrelumeEclipse`（复用既有文件） | [figures/mainline/l25_stratosphere.png](https://github.com/LoveDaisy/Umbrelume/blob/5995fd06f04e39463e235296814451aed89033b8/figures/mainline/l25_stratosphere.png) | 929×1098 / 133436 / `64f33271fece2fa90cc32886ab51c39b2d0d09a9cc98aefa8e7c138ec63e1954` |
| `src/assets/umbrelume-shadow-profile.png` / `umbrelumeShadowProfile` | [figures/mainline/shadow_profile.png](https://github.com/LoveDaisy/Umbrelume/blob/5995fd06f04e39463e235296814451aed89033b8/figures/mainline/shadow_profile.png) | 1691×1174 / 116890 / `e87a4f5036cdc772711f8659329247ad5006afca4e481e0f3f117b7b924715a6` |

- 三态 `none` / `opac-ft` / `opac` 均来自生产 CLI：分子态已含臭氧；FT 为 2–12 km、AOD550=0.013 的 50% RH 文献参考，双层再加 12–35 km、AOD550=0.005 的固定平流层背景。没有事件拟合、湿度求根或 AOD override，也未改变气体折射几何。保留各层自己的路径光深和谱律，不是合成单一 AOD/谱斜率。
- 三张月盘同几何（月距 384400 km、中心影轴距 2860 km）、同尺寸、同全局 +12 EV，无逐态或逐半径提亮。食外太阳 CIE Y=1，太阳白点经 Bradford 至 D65，共同最大通道压缩高光，负线性 sRGB 裁零；这些显示选择不提供相机曝光、绝对亮度标定或暗适应预测。月面屏不含月壤光谱/BRDF/入射角明暗或观察者大气。
- 剖面直接复用 `opac` 生产 `profile.png`：曲线保留明视觉照度；臭氧 off 只移除吸收，折射和其他介质不变。共同曝光色带与最后的 equal-Y 诊断必须分开；后者逐半径去掉亮度，不是亮度预测。
- 固定先验的观测亮度残差未闭合，不是所有事件谱形都同向改善；浅冷色边缘不等于绿松石带的宽度、饱和度与亮度已获观测验证。历史单层观测快照不能和这组双层图混作同一状态验证。本轮没有运行任何上游求解、观测对照或拟合。

#### 演示实验的显示边界

两个项目的外链与参数只写在各自 frontmatter 的 `demo`，由公共模板生成入口；文案问题不是输出或验证保证。Cerulea 的相机方向、太阳高度、AOD 与 DU 是预计算总场演示的入口参数。Umbrelume 的本影中心实验有意用 `ev=14`，其他两个为 `ev=12`，项目页明确提示不能直接凭像素比较“暗了多少”；臭氧实验只改 `du`，分子实验用 `preset=none` 但仍保留 `du=300`。CLI 原有入口及完整复现边界放在可展开详情中，不用浏览器演示替代正式离线生产。

没有复制来源未确认的封面或截图。原作者将自己的素材用于个人网站，不代表为所有图片重新授予通用开源许可；本仓暂不统一添加图片许可证。

### 色彩配图返工与《绘光》全文（2026-12-17）

本轮只读已发表 Writing 快照与作者工程，未回写外仓。正式正文在 `src/content/articles/` 单点维护；七篇原发年月与修订日期分开呈现，`content-sources.ts`／`source-evidence.ts` 历史原题、URL 和散列原样保留。每张配图的处理范围与完整使用条件见 [colour-publication.md](colour-publication.md#2026-12-17-配图返工) 及其「配图出处」「绘光全文」小节。

| 当前站点图 | 来源与许可 / 变化 |
|---|---|
| `spectral-rendering/supernumerary-rainbows.jpg` | Johannes Bahrdt，[Commons 实拍原图](https://commons.wikimedia.org/wiki/File:Supernumerary-rainbows-jb.jpg)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)；等比例缩为 1600×1140，未裁切、未改色，替换 Airy 模拟示意 |
| `color-space-conversion/macadam-ellipses.png` | 作者无水印老图（快照 `e18498360baa7b374d1c2467f8c23dca.jpg`）；完整彩色马蹄图与波长刻度，替换白底蓝圈 |
| `white-balance/light-reflectance.png` | 作者老图（快照 `e93958124f598701c3ba510f9b69c682.jpg`），光谱色条和色块完整；第 2–3 节随图重整 |
| `white-balance/planck-locus.png`、`temperature-tint.svg` | PAR，[PlanckianLocus.png](https://commons.wikimedia.org/wiki/File:PlanckianLocus.png)，公有领域；保留旧文底图的 600×675 比例，方向图另叠矢量箭头 |
| `white-balance/strawberry-illusion.jpg` | © Akiyoshi Kitaoka，《Red strawberry illusion》，2017-03-07；[原作页](https://www.psy.ritsumei.ac.jp/akitaoka/colorconstancy6e.html)，[非商业视觉科普网页至多三图条款](https://www.psy.ritsumei.ac.jp/akitaoka/index-e.html#copyright)。只用一张完整原图、显眼署名与主页链接，不重新授予 CC 许可 |
| `colour/{camera-responses,target-cmf,custom-responses,camera-scene,custom-scene}.png` | 仍由 CIE／Jiang 等相机响应／CAVE 真假食物输入重生成；曲线图外置 R/G/B 图例和峰顶文字，五图不含审计脚注；自定义响应不署为 RIT 传感器数据。相机 CC BY-NC-SA 4.0、CIE CC BY-SA 4.0 只覆盖各自数据和转换；CAVE 派生场景保留其原有使用边界，原始包不公开 |
| `drawing-light/ray-trace-diagram.svg` | Henrik，[Commons 原 SVG](https://commons.wikimedia.org/wiki/File:Ray_trace_diagram.svg)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，完整保留 |
| `drawing-light/ice-crystal-ray-path.png` | 复用本站作者光路图；实查发现原资产仍有空白页边的平台印记，仅清白该区域，所有科学图形像素原样保留 |
| `drawing-light/all-sky-halo.jpg`、`halo-detail.jpg` | 作者模拟图；前者取原项目 `doc/figs/sim05E_50M.jpg` 无水印原件；后者取已发表快照顶部 1801×1680，裁去底部 121 px 的水印边缘，保留主图 |

`colour/{airy-supernumerary,macadam,light-reflectance,temperature-tint,same-pixels}.png` 已退役删除，生成器不再产生它们。杂志商业封面不嵌入；《绘光》原四节叙事与站内文章／Lumice 衔接完整保留。冰晕 13 篇同步准入、路径及原始作者稿不改。

## 历法、高山与测纬度全文（2026-12-17）

历法 1–5、高山第一篇与测纬度均为本站正式全文，接入既有系列和文章入口；现共 27 篇站内全文。唯一编辑正文、原发年月、逐图作者／许可、Google Earth 与未许可照片的取舍、原稿订正和回归范围，统一记录在 [本批正式稿说明](calendar-mountains-publication.md)，本批资产散列见 [migration-asset-checksums.txt](migration-asset-checksums.txt)。原有十三条来源的原题、URL、SHA-256 保持原样；只新增测纬度的独立记录。

首页冰晶光路图现使用正确命名的 PNG：仅清白原 JPEG 右下空白页边，晶体与光线像素逐点保留。三张既有色彩 PNG 的扩展名与 SVG 内嵌 MIME 同步订正，未改栅格内容。


## 褶皱作者稿与首页对照（2026-12-31）

四篇全文、33 项去重静图来自公开 [folds-notes](https://github.com/LoveDaisy/folds-notes/tree/af1df3f458757e587bd4b060c3ffe0cb605a4c90)，基线 `af1df3f458757e587bd4b060c3ffe0cb605a4c90`。`folds` 系列沿章号自动同步，不声明历史 URL / firstPublished。两张首页策展图直接复用该提交 `img/` 下的作者模拟原图，均为 1280×960，未裁切、重编码或改色；不复用其中第三方照片作首页图。资源哈希常驻核对原稿 manifest；作者稿中的 CC BY-SA 4.0 摄影署名和原始出处保留在富图注与图像署名表中。

| 网站资产 | 作者原件 | SHA-256 |
| --- | --- | --- |
| `src/assets/folds-walnut-top.webp` | `img/walnut-top.webp` | `505cb245049748507a9e2a24d009b74244d88a3a6a6ba00ce0534f268ce7be37` |
| `src/assets/folds-brain-top.webp` | `img/brain-top.webp` | `67c947426706d1de554b406e32ba74d68cd3d354c2fb9bab72e02112f27c6415` |

[Folds 作品仓](https://github.com/LoveDaisy/folds)与其 Pages 由独立任务交付；项目导览依据授权的展览/玩具地址和只读作品文件，不将本地存在冒充公网已上线。后续公开与反链验收由 Owner 整合，具体边界见[褶皱接入说明](folds-publication.md)。

## 首页梅里填谷取样（2027-01-01）

`public/home/meili-{0,50,100}.webp` 来自 [Altiora 固定版本 87ba11d](https://github.com/LoveDaisy/Altiora/tree/87ba11d9774e523d14a84909efac552da90d3b11) 的 `overall` 整体填谷模式，调用原实验 `setFill(0/50/100)`，完整读取1200×500的WebGL画布。同机位、投影、光照、阴影、雪与雾；未取屏幕上的按钮、标签或其他页面区域。无损WebP与原始PNG统一为RGBA后逐像素一致，未裁切、滤色、插值或合成。三帧相机矩阵完全相同；原貌与目标的前263行像素完全相同，近坡范围有204967个像素发生改变。这是渲染画面对照，不是地形算法或感知研究的新验证。

固定输入为 `public/data/meili.json` / `meili.u16`，地形SHA-256 `abcca8fe160cc0fa4bb6455fc8187c873dc433c047b96c76d8a0031637d467fe`。Copernicus GLO-30约60米抽稀、米取整的DSM；眼位28.44121°N / 98.87596°E、眼高3434.8米、朝向269.08°、俯仰+2°、垂直视场38°、画幅2.4:1、球半径6371008.8米、无折射。只把指定区域低于观察点地面的网格抬高，100%使用曲率网格变形，过渡带不强制填平；不冒充文章的同高平地比较。50%表示顶点变形一半，不是填方体积一半。首页只切换这三帧，完整实验继续在Altiora求解。

| 文件 | bytes | SHA-256 |
| --- | --- | --- |
| `meili-0.webp` | 160798 | `2e41f4af04875863a18080e31c143bfec89982979344492a418d512b48903e14` |
| `meili-50.webp` | 130118 | `ab0f8ea10d5ea82bce9b234ebb1adf5c94d1b78cacbb42f7e7f280faae3763a0` |
| `meili-100.webp` | 105346 | `ba49f3ed426a218270c4639aca3cbaca8da9628e864cd71009777679ceca5ec2` |

渲染作者章佳杰，底层数据沿用 [Altiora逐类来源与许可](https://github.com/LoveDaisy/Altiora/blob/87ba11d9774e523d14a84909efac552da90d3b11/THIRD_PARTY_NOTICES.md) 的Copernicus DEM条件，不套用软件MIT。`public/home/meili-notice.txt` 随图保留完整来源、改编、免责和不暗示背书声明，页面可展开查看；`meili-source.json` 保留相机、原始PNG指纹与编码后指纹。原始截图、执行脚本和浏览器记录留在本次外部台账。独立检查对固定取样身份做哈希核验，不能仅改素材与manifest一起让检查通过。

核桃/脑继续使用既有作者模拟原件；冰晶、天球、月食也只复用已核验完整资产及原图入口，本次未新增第三方照片，未改作者正文或任何原有科学图。

## 褶皱导读有壳与无壳对照（2027-01-01）

`/writing/folds/` 在「若把壳拿掉」的问题后展示完整对照，替代原先段末的单枚核桃图。系列 `overviewMedia: foldsCageCompare` 显式选择导读图；`media: foldsWalnut` 继续作分享图。未声明 overviewMedia 的其他系列仍沿用 media；首页、项目题图和作者正文均不变。图后读、玩入口独立编排于系列的 afterFigureLinks，正文不包含样式类名。

- 直接复用 `folds-1` 已同步的 `img/walnut-cage-compare.webp`，不增加第二份媒体或正文。原件 2200×960、243888 字节，SHA-256：`6e1485122018bd7752d1f31db520bf98ca8f88f47d56b96f9fe3b26c1d3c4c1a`。来源路径由 `src/data/media.ts` 解析至唯一作者稿资源，沿用既有完整原图与阅读图变体机制；点击图片可打开本站完整原件。
- 署名为章佳杰的 Folds 生长模拟；图注另有[展览对照原图](https://folds.wonderloom.space/web/story/media/stage2/walnut-cage-compare.webp)和[公开固定版本](https://github.com/LoveDaisy/folds/blob/18280d9f057e239450b12b1c0c62951f952b0680/web/story/media/stage2/walnut-cage-compare.webp)。公开提交、本地当前展览及固定作者稿三者原图字节一致。未裁切、改色或重算。
- 中文条件依据当前只读展览 `b64bf2a9eed3d746133c97b76849fa568b323de0` 的第二幕图注核实：左无壳、无隔板；右有壳、有隔板。指定生长规则相同，但形变改变拥挤反馈，两组最终增长量不同；不声称相同最终增长量。此图呈现模型，不等同自然核桃的定量复现。该本地提交尚未公开，因此只作核验记录，不写成可访问的来源链接。
- `https://folds.wonderloom.space/web/story/?from=wonderloom#cage` 到第二幕核桃场景的开头，对照在这一幕中，链接不冒称精确图锚点。从头三幕展览仍不带 #cage，两个玩具保留 `?from=wonderloom#canvas`。当前本地展览真实导出及公开版均核验这些入口。
- `tests/site/folds-comparison.test.mjs` 独立检查构建 HTML 的相邻顺序、原件身份、实际展示图与完整原图的像素对应、双侧中文与科学条件、来源/原图/第二幕/从头展览/玩具地址；内存负例验证单图替换、缺侧、错链接和替换字节会失败。本次未推送或部署；命令、前后截图和操作记录在本 Goal 本地台账。
