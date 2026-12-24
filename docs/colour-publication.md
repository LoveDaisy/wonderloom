# 六篇色彩文章：正式稿与计算条件

更新（2026-12-24）：全部 27 篇正式全文从三个公开仓库单向生成：`ice-halos`（13 篇，`LoveDaisy/ice_halo_notes`）、`calendar`（5 篇，`LoveDaisy/reinvent-nongli`）、`writing-notes`（9 篇，`LoveDaisy/writing-notes`）。本站 `src/content/articles/` 只保留冰晕第 0、6 篇的读前导言，不维护第二份正文或 `public/article-assets/`。生成稿与资源不提交。 本文记录的内容、计算与署名规则继续有效；编辑位置统一迁到 writing-notes 的 articles/ 与 series/。
## 发布与编辑位置

Wonderloom 从建站起就是第一发表平台；新作在本站沿稳定 URL 发布，再按需要向其他平台分发。历史上先在别处发表的文章仍是旧文，本次修订不回写其首发事实。

本批六篇正式稿的唯一可编辑正文位于公开 writing-notes 的 `articles/` 与 `series/colour-space-spectral-rendering/`。它们据作者既有公开文章重新整理，补写、重算与重绘处在文中说明，不是历史快照的逐字归档，也没有将 Writing-Lab 的候选标记改成已发布。

- 当前标题来自源稿 H1，摘要、原发年月与修订日期来自 frontmatter，由同步器与 collection 校验并在页头显示。小系列成员的 `seriesId` / `chapter` 须匹配逐篇白名单及人工章节目录。
- 三章仍在原来的三个地址按 01 → 02 → 03 阅读。独立彩虹不造章号，两篇新全文也保持原地址。
- `src/data/content-sources.ts` 与 `source-evidence.ts` 保留原题名、历史地址和快照散列，作为来源记录，不要求读者去外站读完文章。
- 色彩历史包不再列入生产同步准入表，避免更新时覆盖这六篇。`getCatalogue` 拒绝同一路由同时存在站内完整稿与生成全文。
- 冰晕仍由原公开作者稿单向生成，保留原图 URL、版本校验、发布否决和部署新鲜度协议；生成物不编辑、不提交。公开 `/writing-lab/source.json` 描述全部三源，包括这六篇。

零散文章与小系列默认共享内容仓，不要求一篇一个仓。成熟到确需独立维护的系列再按需拆仓；改变编辑位置时核对引用，停止旧位置的并行编辑，保持站内地址稳定。研究工程的组织与公开内容托管可以分别安排，不以统一仓建设阻塞本批交付。

## 补图与改写

| 作品 | 当前整理 |
|---|---|
| 色彩空间基础 | 完整正文与原有四图；矩阵图改为可复制的两组公式，sRGB 与 Adobe RGB 同取 D65，说明原色、白点与编码的区别 |
| 表示与转换 | RGB/D65 参数改为文字表格，矩阵按同一组 xy 参数推导；MacAdam 椭圆恢复作者旧文完整彩色 CIE 1931 图及波长刻度，半轴放大七倍 |
| 光谱渲染 | 附属虹改用 Johannes Bahrdt 的真实实拍图，从主虹内侧的条纹引入波动光学；接通蓝天小节与 Cerulea |
| 独立彩虹 | 保留八张作者计算图与完整公式，直接取作者工程的无平台水印原图；说明单分散球形水滴、角度、曝光及滴径分布限制，不把旧图称为本次复算 |
| 白平衡 | 恢复作者光源×反射率图及 PAR 彩色普朗克轨迹底图，以矢量重标色温／色调方向；北冈明佳完整草莓图直接展示色彩恒常性；另算数值例子保留于表格 |
| 相机颜色 | 两机原始与校正响应、CIE 目标、实际场景前后比较，以及窄带／宽带构造；重新算矩阵与残差，不沿用未知尺度的旧实验矩阵；五图仅保留画面与阅读标签，数据条件收在文末 |

作者图可直接复用，不以找回脚本作条件。历史实验精确复现是独立研究问题；本次计算只承担文中明确限定的论证。

## 新计算

可选生成器为 `writing-notes/articles/camera-colour/code/render_figures.py`，不参与网站构建，只重生成相机文章的五张图。需要科学 Python 环境中的 NumPy ≥ 2.0、SciPy、Matplotlib、Pillow、Colour Science；输出为静态图和一个可指定位置的数值记录（含全部 31 张场景波段的文件名与 SHA-256），网页不需要这些 Python 依赖。

```sh
python -I articles/camera-colour/code/render_figures.py \
  --cie "$CIE_CSV" --cameras "$CAMERA_DATABASE" \
  --scene "$CAVE_SCENE_DIRECTORY" \
  --output articles/camera-colour/img --metrics "$NUMERICAL_RESULT"
```

只读输入应预先取得，不从下载目录执行解释器或来源脚本。不要将原始相机数据库、多光谱数据包或数值记录复制到 `public/`。图的显示色彩承担科学含义，不能套网站调色板改变像素。响应曲线固定按 R／G／B 排列，使用红／绿／蓝实线、图外图例和峰顶文字标识，不靠颜色单独辨认。所有审计、许可与条件文字均放在正文图注或说明中，不硬烤进图片。

### 白平衡

- CIE 1931 2°，360–830 nm／1 nm；普朗克常数项取第二辐射常数 0.01438776877 m K。
- D65 标准表与 2856 K 黑体均归一到理想白表面 Y=1，反射率函数在文末完整给出；数值例子对应第 3 节表格，与第 2 节作者旧图的示例分开说明。
- 以线性 sRGB 的对角增益作为简化例子，让中性表面回到中性。
- 普朗克轨迹采用 PAR 的公有领域 CIE 1931 xy 彩色底图，保留完整比例与刻度；方向图只叠加简洁矢量箭头，沿用旧文图示的局部方向约定。

### 相机

- 相机响应来自 Jiang 等／RIT；目标来自 CIE 1931 2°，使用 sRGB 原色与 D65 xy 推导矩阵。
- 统一裁取 400–700 nm／10 nm 网格，不逐通道归一化；逐波长等权最小二乘，不用场景训练。QR 与 SVD 的系数交叉检查，线性组合与积分交换的逐像素误差检查也由生成器执行。
- CAVE《Fake and Real Food》31 波段视作相对反射率，乘 D65，梯形积分并以白表面 Y=1 归一。曝光统一乘 0.85，最后才裁切和 sRGB 编码。未校正图仅作白表面最大通道的标量归一化。
- 场景 RGB 参考照片不充当人眼真值；数值指标在线性、未裁切、未乘显示曝光时计算，不冒称 ΔE。
- 窄带为三个 σ=12 nm 的高斯函数；宽带为 XYZ 的明确可逆线性组合，特意满足采样网格上的 Luther 条件。无噪声例子不用于给真实品牌排名，也不证明实际相机对任意光谱都准确。

### 2026-12-17 配图返工

退役 `colour/{macadam,airy-supernumerary,light-reflectance,temperature-tint,same-pixels}.png` 及其生成分支。恢复彩色旧图与真实实拍；生成器只维护仍使用的五张相机图，避免再生出废弃配图。

- `color-space-conversion/macadam-ellipses.png`：作者旧图，来自 Writing 快照 `e18498360baa7b374d1c2467f8c23dca.jpg`，与 Writing-Lab 的 `MacAdam_Ellipse.png` 图意一致。保留完整 CIE 1931 背景、波长与七倍椭圆。
- `white-balance/light-reflectance.png`：作者旧图 `e93958124f598701c3ba510f9b69c682.jpg`，保留光谱色条、嵌入色块、全部坐标。
- `white-balance/planck-locus.png`：PAR 的 [PlanckianLocus.png](https://commons.wikimedia.org/wiki/File:PlanckianLocus.png)，公有领域；沿用旧文 `21eccd519cce5a056ce2f2073bf4f7b6.jpg`。`temperature-tint.svg` 嵌入完整底图并叠加矢量箭头，显示比例固定 600×675。
- 相机曲线图外置图例、峰顶 R/G/B 文字，红绿蓝实线；场景面板保持完整 1:1，不改数值条件。删除所有图内审计脚注，自定义响应图不再误署相机数据库。

## 配图出处与适用范围

既有署名随图保留：BenRG／cmglee、Adoniscik、Michael Horvath／Christoph Lipka、Jacob Rus 与 ESO／M. Kornmesser。各图按原声明使用，不被整站版权覆盖。

- [CIE 1931 数据](https://doi.org/10.25039/CIE.DS.xvudnb9b)：CIE (2019)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)，转换条件见各图。
- [相机数据库](https://www.gujinwei.org/research/camspec/db.html)：Jiang／Liu／Gu／Süsstrunk、RIT，[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)，响应图按同许可改编。
- [CAVE 数据库](https://cave.cs.columbia.edu/repository/Multispectral)：Yasuma／Mitsunaga／Iso／Nayar，《Fake and Real Food》。网页仅在直接分析响应与校正所需的范围内引用经过处理并缩小的对照图，不将它声明为开放许可图，也不分发原始数据包；相机数据许可不能覆盖场景本身。
- `spectral-rendering/supernumerary-rainbows.jpg`：[Supernumerary-rainbows-jb](https://commons.wikimedia.org/wiki/File:Supernumerary-rainbows-jb.jpg)，Johannes Bahrdt，2020-04-30 柏林实拍，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。由 Commons 原件等比例缩小为 1600×1140，JPEG quality=90，未裁切或改色；原件和当前许可元数据核验于 2026-12-17，署名、来源、许可和缩放说明随图。
- `white-balance/strawberry-illusion.jpg`：Akiyoshi Kitaoka，《Red strawberry illusion》，2017-03-07；[作品页](https://www.psy.ritsumei.ac.jp/akitaoka/colorconstancy6e.html)，[原图](https://www.psy.ritsumei.ac.jp/akitaoka/ichigo-IMG_20160227_220021ps-strong-AC50-gamma1.jpg)。完整 857×857 原件，未裁切、未重编码、未改色。依据作者[版权条款](https://www.psy.ritsumei.ac.jp/akitaoka/index-e.html#copyright)关于非商业视觉／错觉科普网页可转载至多三张、须署名并链接主页的明确许可，本网站仅用这一张。它保留作者版权，不套用本站或 CC 许可；此图不是异常运动错觉。裙子照片仍只链接报道。

## 《绘光》全文与冰晕衔接（2026-12-17）

`drawing-light.md` 据作者 2018-07-15 快照整理为本站全文，原路由及 `sourceId: halo-origin` 不变；历史来源表原题和 URL 不变。保留开发故事四节，杂志商业封面仅提及不嵌入，云端界面计划用独立编注接回 Lumice 当前项目页。

- `drawing-light/ray-trace-diagram.svg`：Henrik，[Ray trace diagram](https://commons.wikimedia.org/wiki/File:Ray_trace_diagram.svg)，[CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)。Commons 完整 SVG 原件，875×582；按文件页当前提供的 4.0 授权使用，原 SVG 元数据保留历史 3.0 许可文字。
- `drawing-light/ice-crystal-ray-path.png`：复用本站作者图。实际检查发现 `src/assets/ice-crystal-ray-path.jpg` 仍有右下页边的平台印记；派生 PNG 只将空白页边区域 `(1550,1900)–(2154,2167)` 恢复白色，晶体和光线的像素保留不变。原轮次源资产保持原样；后续首页清理直接从原 JPEG 解码，仅改同一页边并改为正确命名的 PNG，详见 [本批素材卫生说明](calendar-mountains-publication.md#入口关联与图片卫生)。
- `drawing-light/all-sky-halo.jpg`：作者原项目 `doc/figs/sim05E_50M.jpg`，800×800 无水印原件，逐字节复制；与原文全天空图的弧环布局对应。
- `drawing-light/halo-detail.jpg`：未找到原文局部模拟的同图无水印原件，按授权从快照 `c7bbb386042c834ac03c746f07d320d6.jpg` 的 1801×1801 图取 `(0,0)–(1801,1680)`，仅去底部水印边缘，主虹圈及凸起完整；quality=95、无改色。作者保留两张模拟图版权。

原发年月：基础／转换／光谱渲染 2016-12，白平衡 2017-05，绘光 2018-07，相机 2021-10，独立彩虹 2022-10；本站本轮修订日期 2026-12-17。首页全文状态与写作索引状态从 catalogue 派生，既有历史事实不改写。独立彩虹作为人工第 4 站加入「从光谱到颜色」，主题成员和与光谱渲染的直接关系另行显式记录，让局部经纬图有真实路径位置。

## 回归与发布

构建后的 `tests/site/*publication.test.mjs` 独立固定文章身份，核对正文结构、精确图数、实际图片尺寸、严格数学渲染及主要互链。`test:content` 使用隔离合成来源测试同步机制，无需真实检出。`test:site` 核对最终 HTML 的图与公式覆盖、目录与系列导航，拒绝知乎中转、专栏和制式版本入口；隔离反例覆盖删全文、删图、删公式及平台入口回流。原冰晕同步、失败清理、防私有输入泄漏和既有路径检查继续运行。

实际浏览器仍需以 390／1440 两档逐篇联读，包含图表大图、公式、移动目录、局部经纬图、三章分页、蓝天与 Cerulea 往返、两篇彩虹往返和两篇新全文。测试、构建、浏览器通过只是本地验收；上线必须经 PR、独立评审、受保护 main、CI 与 Pages，合入后另核对部署和六个公网地址。
