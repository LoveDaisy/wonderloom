# 历法、山川与测纬度正式稿

> 下文保留 2026-12-24 迁移时点的素材处置与计算记录；高山四篇定稿及发布边界以[高山与 Altiora](mountains-altiora-preview.md)为准，不将原 13 幅图的清单套到新稿。

更新：2026-12-24。全部 27 篇正式全文从三个公开仓库单向生成：`ice-halos`（13 篇，`LoveDaisy/ice_halo_notes`）、`calendar`（5 篇，`LoveDaisy/reinvent-nongli`）、`writing-notes`（9 篇，`LoveDaisy/writing-notes`）。本站 `src/content/articles/` 只保留冰晕第 0、6 篇的读前导言，不维护第二份正文或 `public/article-assets/`。生成稿与资源不提交。 历法五篇唯一编辑源在公开 reinvent-nongli；高山与测纬度在公开 writing-notes。旧 Writing-Lab 材料和快照保持只读；私有研究源码与原始 DEM 不进入本站。

## 内容与时间

| 本站内容 | 整理依据 | 原发年月 | 本站修订 |
|---|---|---|---|
| 重新发明农历 1–3 | `日月运行与历法/Reinvent Nongli Ch1–3` 作者稿 | 2025-01 | 2026-12-17 |
| 重新发明农历 4–5 | 同目录 Ch4–5 作者稿 | 2025-02 | 2026-12-17 |
| 寻找高山（1） | `Interesting Applications of DEM/docs/寻找高山（1）.md` | 2023-11 | 2026-12-17 |
| 我用一张纸一支笔，测量了当地纬度 | `Writing/articles/我用一张纸一支笔，测量了当地纬度.md` 已发表快照 | 2017-07 | 2026-12-17 |

历法原稿定位版本 `5c1a5d0c1e15189dc4e5c17a45e568d22392ba4e`，高山 `475a2faa23de10e14e492a7dafc60823ad4740ae`；这里只是本地只读取材定位，不据此声称研究工程已经公开。测纬度快照独立 SHA-256：`1a81f4a2e700ebab8490892910417f85d4df7f17c42c4b469971e9ec77c61e97`，标题、URL、快照定位新增到 `source-evidence.ts`；原有十三条历史证据不改。

保留原稿的推导、实验、拟合结果和叙述顺序。删除平台中转、专栏导流、重复分页及未发表第六章的制式“下一篇”入口；五章分页由既有系列目录统一生成。测纬度所引两篇尚未迁入的本人文章、历法的 MUSIC 回答及高山所引他人研究保留直达原文的引用，不能把这类参考文献误判为要求读者离站读完本文。

### 本次订正

- 历法第三篇：格里高利历名称、十年约 120 个朔望月、满月未必恰在十五及十九年生日近似关系；`365.242190 × 19 = 6939.601610`，与 `29.530589 × 235 = 6939.688415` 相差约 `0.087` 天，原稿乘积和表内差值有笔误。
- 第四篇：将经纬度投影下的大圆弯曲，准确限定为当前投影的性质；按原文起点与 29.530589 天周期订正 2020-01-25 一行的预测时刻为 02:52:18、误差为 00:33:16。原稿该行时刻与差值都有算术笔误，后续几行所用的平均周期未改。
- 第五篇：岁差主要来自地轴进动，不能把它说成黄道自身进动。
- 测纬度：一般曲线方程的常数项为 `h²(cos 2φ₀ − cos 2θ)`，旧快照误写加号。由太阳方向与纸面的三维交点独立核验；平移后的标准式、2017 年的拟合系数和实验结果保留。

这些是直接可核对的订正，未重跑原研究，也未将新计算冒充历史观测。

## 历法：27 张原图

公开 reinvent-nongli 的各章 `img/` 保存全部 26 张作者图及一张公有领域实拍，经同步器发布到 `/writing-lab-assets/calendar/original/`。作者图逐字节复制，没有重画、裁坐标、改色或添加图内说明；逐文件散列见 [migration-asset-checksums.txt](migration-asset-checksums.txt)。

| 章 | 作者原图文件（均为 `.png`） |
|---|---|
| 1 | `sun_altitude_1day`、`sun_altitude_6days`、`moon_phase_3months`、`moon_phase_1year`、`sun_transit_zoom_out` |
| 2 | `sun_transit_valleys_3years`、`sun_transit_valleys_10years`、`tropical_naive_10years`、`valley_interp`、`tropical_polyfit_10years`、`tropical_fft_basic_10years`、`tropical_fft_10years`、`tropical_spectrum_10years` |
| 3 | `synodic_curve_20months`、`synodic_spectrum_20months`、`synodic_intervals` |
| 4 | `moon_path`、`moon_speed_curve`、`anomalistic_spectrum`、`sun_path`、`sun_speed_curve` |
| 5 | `celestial_sphere_01`、`three_paths_01`、`sun_position_error`、`moon_position_error`、`moon_orbit_dynamics` |

`beijing-gnomon.jpg` 为 Kallgan 的 [Ancient Beijing observatory 05.jpg](https://commons.wikimedia.org/wiki/File:Ancient_Beijing_observatory_05.jpg)：Commons 文件页与 API 确认作者以 PD-self 释入公有领域，完整 600×800 原件逐字节保存。此图亦用于测纬度，不再重复一份相同资产。图片许可核验日期均为 2026-12-17。

## 高山：29 个原图位置逐项处理

成稿共 13 幅：四幅作者 DEM 分析图、两幅 CC 示意／统计图、七幅许可明确的实拍。实拍绝不由模拟图顶替。原稿的十二张 Google Earth 截图缺少可独立核验的完整提供方署名，未作为作者原创图或 CC 图重新发布；六张商业网站／他人转载照片没有明确许可，按下表替换或省略。位置、距离、高差和分析保留在正文与曲线里，未收录的图片不留下空框或缺图标记。

| 原图 | 本次处理 |
|---|---|
| `Topographic_prominence_sample.png` | 来源页未找到此文件的明确许可；换为 `prominence.svg`，同步把文字例子改为图中的 A 峰与 b 鞍部 |
| `topographic prominence.png` | 换为 Cmglee 的完整 `world-prominence.svg`，保留全图、图例与原生悬停信息 |
| `Monte_Aconcagua.jpg` | Daniel Peppes Gauer，CC BY 2.0；从 Commons MPO/JPEG 原件取完整首帧，等比例缩为 1600×1200 的常规 JPEG，quality=90，无裁切或改色 |
| `Mt-Everest-base-camp.jpg` | Google Earth 截图省略 |
| `Everest-Base-Camp11.jpg` | Himalayan Hikers 商业照片不收录；换为 Ggia 的前往北侧大本营途中珠峰北壁实拍，CC BY-SA 3.0 |
| `Rakaposhi-road view.jpg` | Google Earth 截图省略 |
| `Rakaposhi-road view real.jpeg` | 来自他人文章，原摄影许可未明；省略，河谷实景由下方已核许可照片呈现，不假称相同机位 |
| `Rakaposhi-from-Hunza.jpg` | Google Earth 截图省略；河谷腹地高度写入正文 |
| `3236px-View_of_Rakaposhi_from_Hunza_valley.jpg` | Wasif Mehmood Arain，CC BY-SA 4.0；全幅等比缩为 1600×1068 |
| `Namjagbarwa-max relative height.jpg` | Google Earth 截图省略；悬崖位置与高差论述保留 |
| `Namjagbarwa-popular view.jpg` | Google Earth 截图省略 |
| `Namjagbarwa-real-photo02.png` | 转载水印照片不收录；与下一张合并换为 Cherry933 的西侧直白观景台实拍，CC BY-SA 3.0；全幅等比缩为 1600×1066，不冒充原索松村机位 |
| `Namjagbarwa-real-photo.jpg` | 搜狐转载、摄影出处不明；同上 |
| `NangaParbat-fairy-meadows.jpg` | Google Earth 截图省略；观景点数据写入正文 |
| `NangaParbatView.jpg` | Hafiz Muhammad Umar，CC BY-SA 4.0；原稿全幅实拍复用 |
| `NangaParbat-flight-view.jpg` | 水印转载照不收录；Indus 河谷可视性论述保留 |
| `NangaParbat-indus-river-view.jpg` | Google Earth 截图省略；南北岸遮挡差异转为正文 |
| `Kangchenjunga-view-from-darjeeling.jpg` | Google Earth 截图省略；保留下面两张合规实拍 |
| `View_of_kanchenjunga_and_darjeeling_hills_from_st.pauls_school,darjeeling.jpg` | Chenu2607，CC BY-SA 4.0；原稿全幅复用 |
| `1622px-Darjeeling_with_the_Himalayas_and_the_Kangchenjunga_in_the_backdrop.jpg` | Judith，CC BY 2.0；原稿全幅复用 |
| `view-height-map.png` | 作者 SRTM 90 m 分析图，逐字节复制 |
| `Namjagbarwa-simulation.jpg` | Google Earth 截图省略 |
| `range-height-curve.png` | 作者距离—高差散点与包络线，逐字节复制 |
| `peaks-curve.png` | 作者四山比较曲线，逐字节复制 |
| `Gyala-Peri-photo.jpg` | 8264 转贴，原许可不明；省略，保留参考文献和对应比较曲线 |
| `Gyala-Peri.jpg` | Google Earth 截图省略，不再写“上图照片”失效指代 |
| `Gyala-Peri2.jpg` | Google Earth 截图省略 |
| `peaks-curve2.png` | 作者含加拉白垒的比较曲线，逐字节复制 |
| `Gonggar-Dadu river view.jpg` | Google Earth 截图省略；一点山尖与高差难以体现气势的结论保留 |

四张原本超大的第三方实拍统一使用完整画面等比例缩放（LANCZOS，JPEG quality=90，保留原 ICC 配置如有），不裁切、不调色。当前尺寸：阿空加瓜 1600×1200、拉卡波希 1600×1068、南迦巴瓦 1600×1066、珠峰 1600×548；四图共约 1.67 MB，单图均小于 600 kB。珠峰图片经目视核验为真实山体北壁，未沿用最初仅拍到营地建筑的候选图。

### 高山第三方图的完整出处

以下均已逐图读取 Commons `imageinfo.extmetadata`，确认作者、Credit、LicenseShortName、LicenseUrl；许可链接及署名同时随正文各图呈现。本站不把这些作品的许可覆盖为统一站点许可。

| 本站文件 | 来源文件、作者 | 许可 |
|---|---|---|
| `prominence.svg` | [ProminenceDiagram.svg](https://commons.wikimedia.org/wiki/File:ProminenceDiagram.svg)，Perey，基于 SGBailey | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `world-prominence.svg` | [World top peak prominence.svg](https://commons.wikimedia.org/wiki/File:World_top_peak_prominence.svg)，Cmglee | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `aconcagua.jpg` | [Monte Aconcagua.jpg](https://commons.wikimedia.org/wiki/File:Monte_Aconcagua.jpg)，Daniel Peppes Gauer | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |
| `everest-base-camp.jpg` | [20110810 North Face of Everest Tibet China Panoramic.jpg](https://commons.wikimedia.org/wiki/File:20110810_North_Face_of_Everest_Tibet_China_Panoramic.jpg)，Ggia | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `rakaposhi-hunza.jpg` | [View of Rakaposhi from Hunza valley.jpg](https://commons.wikimedia.org/wiki/File:View_of_Rakaposhi_from_Hunza_valley.jpg)，Wasif Mehmood Arain | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `namcha-barwa.jpg` | [Namcha Barwa from the west.jpg](https://commons.wikimedia.org/wiki/File:Namcha_Barwa_from_the_west.jpg)，Cherry933 | [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| `nanga-parbat.jpg` | [NangaParbatView.jpg](https://commons.wikimedia.org/wiki/File:NangaParbatView.jpg)，Hafiz Muhammad Umar | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `darjeeling-hills.jpg` | [View of kanchenjunga and darjeeling hills from st.pauls school,darjeeling.jpg](https://commons.wikimedia.org/wiki/File:View_of_kanchenjunga_and_darjeeling_hills_from_st.pauls_school,darjeeling.jpg)，Chenu2607 | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| `darjeeling-telephoto.jpg` | [Darjeeling with the Himalayas and the Kangchenjunga in the backdrop.jpg](https://commons.wikimedia.org/wiki/File:Darjeeling_with_the_Himalayas_and_the_Kangchenjunga_in_the_backdrop.jpg)，Judith | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0/) |

SVG 原件未执行其中附带的生成代码，未增加脚本、外部加载资源或内联网站 DOM。浏览器实测发现世界图的 ISO-8859-1 原件能独立打开，却无法作为 `<img>` 解码；本站将字符编码和 XML 声明统一转为 UTF-8，并把百分比固有尺寸改为 2100×1800，原 viewBox、坐标、图形与标签全部不变，按 CC BY-SA 3.0 保留改编许可。外链只在图独立打开时作为山峰词条链接使用。完整图入口保留图例、坐标与标签，不把手机内嵌缩图当作全部读图手段。

## 测纬度：15 个原图位置逐项处理

图像来自快照引用的原始图片文件（downloader 的本地干净副本），不是从屏幕截图再压缩；13 张作者图片逐字节复制。PNG 字节使用 `.png`，JPEG 使用 `.jpg`。这批原件的页边已无知乎印记，因此无需裁切主体或重新编码。

| 原快照图 ID | 内容 → 本站文件／处理 |
|---|---|
| `d02648a56143893e965d9ea703b9a2d1` | 自绘天球 → `celestial-sphere.png` |
| `968d4d69190f7faf63062486cb002a94` | 自拍星轨 → `star-trails.jpg` |
| `ed319384f4d281dae544eade0f25e806` | 自绘季节轨迹 → `seasonal-paths.png` |
| `6d8d7fba86266207648640e94f83ec98` | 外部博客圭表拼图（许可未明）→ 复用上述 Kallgan 公有领域圭表实拍 |
| `2442b1aa2cbe3a9ed49b1c1842431617` | 自绘春秋分日影 → `equinox-shadow.png` |
| `20ffab26963e149b9c206403ef3b315d` | 自绘夏季日影 → `summer-shadow.png` |
| `aa2cce33f68de4fcf9a93f306b50afd7` | 自绘冬季日影 → `winter-shadow.png` |
| `c70dc148bdb8f31137d2b894b93e5e13` | 自绘双曲线族 → `shadow-family.png` |
| `8adb63fd86e45b58f2b6ae941de879f8` | 自拍实验场景 → `experiment.jpg` |
| `6305ac3ff2d9488089dd99d7bee83423` | 自拍延时叠加 → `shadow-sequence.jpg` |
| `d936904c89daca73559cea7ce741186f` | 本人程序定位日影 → `detect-shadow.png` |
| `5612891d59896267d5021765b26c23af` | 本人射影变换记录 → `projective-transform.png` |
| `ce96599dca3982d66a560dd7d9f5ebba` | 本人实验结果 → `results.png` |
| `13e570031fd69574b9870742a1d06941` | 自绘圆锥与纸面 → `shadow-cone.png` |
| `f6ea3382f73c851d5f377aa9fade62ca` | 外部圆锥截面参考图未嵌入；保留原阅读资料直链，以前一幅作者圆锥图衔接解析几何解释 |

## 入口、关联与图片卫生

- 首页系列状态统一调用 `seriesIsHosted`，不再以是否启用同步 feed 判断站内全文。
- 四组系列沿原路由指向全部已迁入章节；测纬度作为独立文章列入“观测与历法”，不编造系列编号。
- 保留冰晕与颜色两条主阅读路径，只增加一条历法系列与测纬度的人工关联：天球、地轴与地面观测。无需为此增加空的主题筛选。
- 三张既有 PNG 伪 `.jpg` 文件改为正确 `.png` 名称，引用同步更新；`temperature-tint.svg` 内嵌 PNG 声明为 `data:image/png;base64`。栅格字节本身不变。
- 首页冰晶资产从原 JPEG 解码后，仅清白右下 `(1550,1900)–(2154,2167)` 的空白页边；存成 `src/assets/ice-crystal-ray-path.png`，更新媒体 import，避免 JPEG 全图重压导致科学像素变化。该区域外像素逐点与原 JPEG 解码对照相同；既有《绘光》图与正文不受本项影响。

## 验证与发布边界

`calendar-mountains-publication.test.mjs` 固定本批七篇身份、时间、图片集合和数学渲染，核对编码、尺寸、署名及真实入口，并用独立三维投影核验测纬度公式。`check-site.mjs` 检查最终 HTML 的目录、系列分页、关联和站内资源；负向测试继续拒绝全文缺失、删图、删公式、转链、专栏和离站阅读全文入口，另有正例保证真实参考文献合法。

本地构建、内容测试、站点测试与 1440／390 px 浏览器验收的实际记录见主仓本批 Goal 台账。全站目标是 27 篇：冰晕 13、色彩 6、绘光 1、历法 5、高山 1、测纬度 1。本任务提交分支，不自行推送或发布；PR、独立评审、main CI、Pages 及公网复验仍属于后续发布链，不能用本地截图声称公网已上线。

### 宽表与长公式的窄屏复核

保留已有的长公式／表内滚动规则，页面本身不横向溢出；五列以上的宽表单元格不再把日期、时刻与误差读数从中间断开。共享规则也覆盖既有冰晕第 8、9.1 篇，随本批分别以 390／1440 px 复核，不改变其正文、表格数据或其他 3–4 列表。
