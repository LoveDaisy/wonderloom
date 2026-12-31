# 《万物成形 · 褶皱》接入

2026-12-31 在独立工作树准备主站接入；本文记录本地交付范围，不代表主站或作品站已经发布。

## 来源与内容边界

作者唯一正文来自公开 `LoveDaisy/folds-notes`，接入基线 `af1df3f458757e587bd4b060c3ffe0cb605a4c90`：四篇 `directors-cut + published`，33 项去重静图（各章引用 12 / 10 / 11 / 9 次）。来源、seriesId、routePrefix 均为 `folds`，系列 `authorFeed: true`，生成 `/writing/folds/` 与 `/writing/articles/folds-1/` 至 `folds-4/`。新作无历史 URL / firstPublished，不补造首发年月。

只提交系列与项目导览、人工关系、首页策展和两张作者模拟图，不提交生成正文、生成资源或实验站副本。两张首页原件的身份、字节校验与模拟说明见[内容来源](content-sources.md#褶皱作者稿与首页对照2026-12-31)。图片完整展示；第三方照片和 CC BY-SA 4.0 署名保留在正文富图注与署名表内。

`/projects/folds/` 为精简研究导览，直达作品仓、三幕展览和两个具体问题的生长玩具。`/explore/topics/morphogenesis/` 是「万物成形」长期主题，目前人工连接系列与项目。保留两条既有光学阅读路径；不把四章再复制为路径，无路径主题不显示空区。探索图只为实际图中有节点的主题显示筛选按钮，完整主题列表保持可达。

## 同批来源与验证

真实检出来自干净 HTTPS GitHub origin，使用 CI 的 `checkoutManuscriptSources` 含 LFS 流程，一次取得 SHA 后在 check/build/test:site 共用目录和 SHA：

| 来源 | 本地复验 SHA | 文章 / 去重资源 |
| --- | --- | --- |
| ice-halos | `5ef893bb4ab1c04083630fd758beb746da2e0f96` | 13 / 84 |
| calendar | `ba6b9523045c2a88857e41211837eb7b4914b196` | 5 / 27 |
| writing-notes | `cab61dde06c9bc3da503f80423f3be4005c5ab42` | 9 / 77 |
| folds | `af1df3f458757e587bd4b060c3ffe0cb605a4c90` | 4 / 33 |

全站 31 篇，跨源去重共 220 项资源（分源合计 221，既有来源间共享一项）。`writing-notes` 仍保留 PR #38 临时 pinnedSha 和严格反例；其他三源跟随 main。来源 manifest、公开 source.json、实际 blob/LFS OID、字节哈希、尺寸、固定提交源稿 URL 和本地资源都经过原有校验。旧三源的固定迁移快照仍独立要求 27 篇；四源身份检查增加 folds 四章必含基线，允许已发表的后续章增长。

本地 `npm run test:content` 76 项通过，`npm run check` 无 errors/warnings/hints，`npm run build` 生成 53 页，`npm run test:site` 33 项真实发布测试通过及 75 个隔离结构反例拒绝。新增四源 checkout/freshness/staleness 覆盖不替代原有锁定、资源、链接或部署门禁。第四章合法 alt 含 `K>0`，结构扫描改为识别带引号属性，仍严格拒绝缺失 alt/尺寸，并有带尖括号 alt 的负例。

额外 `npm run test:preview` 的合成私有预览全流程通过；合成演练显式指定副本自己的 Vite tsconfig，避免台账父工作树的依赖状态影响隔离复验。

Chromium 实读覆盖首页、文章/项目导航、系列、四章、项目、主题和探索，1440 / 390 / 320 三档共 33 个页面状态：无页面横向溢出、坏图或 KaTeX 错误；宽公式在自身区域滚动。实际点通首页→系列→首章→四章分页、手机目录锚点、上一章、原图、探索→主题→项目→系列与原有冰晕筛选。读各章开头、中部图表/图注、公式与结尾，截图和 DOM/交互记录存 Goal 台账 artifacts；审美最终裁定与真机 Safari 不由自动探针代替。

## 并行外部交付与 Owner 后续

匿名 GitHub API 已确认 `LoveDaisy/folds-notes`、`LoveDaisy/folds` 为 public、默认 main。对照只读作品交付树，作者稿 12 个作品深链都有本地目标；story 的 top/free、玩具的 canvas 锚存在，ring/grow 的 hash 为应用状态。

**本轮 HTTPS/TLS 探针中，展览、实验台与四段视频均为 HTTP 404（包括展览基础入口，共 13 次请求）。** 这些地址是已约定的并行 Pages 交付目标；本站保留准确出站地址，不将本地文件存在或仓库公开冒充 Pages 上线。外部交互、参数恢复、视频播放、`from=wonderloom` 反链和 first-edition 研究链接尚未作公网验收。

Owner 需在作品 Pages 交付后复验这些入口与反链，配置/核对作者源通知，再完成主站 PR、并发整合、main 发布与公网验收。本任务未修改其他仓、全局配置、secret 或主仓 main，未 push、dispatch 或部署。
