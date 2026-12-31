# Writing-Lab 来源接入

## 生产边界

`src/data/manuscript-sources.ts` 是**外部公开作者稿同步的唯一准入表**，当前启用四个来源。高山四篇接入后的全文基线共 34 篇，从四个公开仓库单向生成：`ice-halos`（13 篇，`LoveDaisy/ice_halo_notes`）、`calendar`（5 篇，`LoveDaisy/reinvent-nongli`）、`writing-notes`（12 篇，`LoveDaisy/writing-notes`）、`folds`（4 篇，`LoveDaisy/folds-notes`）。本站 `src/content/articles/` 只保留冰晕第 0、6 篇的读前导言，不维护第二份正文或 `public/article-assets/`。生成稿与资源不提交。历史公开包仍可作为存档核验，外部原写作仓、候选和快照保持只读。

每个来源明确指定仓库和身份方式：系列用 `seriesId` / `routePrefix`，独立单篇用 `standalone` 的文件路径白名单。章节身份是 `(来源, 系列, 规范化章号)`；`03` 规范化为 `3`，不再把另一系列第 03 章映射到 `halo-3`。系列目录沿用 `03-名称/作者稿.md`，默认只导入 `type: directors-cut` 且 `status: published` 的已跟踪稿件，并先检查下述发布否决标记。独立单篇同样要求已发表状态，但不解析目录章号，不要求或虚构系列；每个文件显式映射 `{ routeId, sourceId?, guideSourceId? }`，其中 `guideSourceId` 升级既有导读时同样核对原 URL。声明缺文件、未登记的已发表稿与混用系列/单篇配置都直接失败。

- 默认仍只接受 `directors-cut`。来源显式声明 `publicationKind: 'historical-publication'` 时，仅接受同名 `type` 且 `status: published` 的机械历史公开输入，不能混入导演稿；同一组 veto 完全生效。生成清单携带来源身份并交叉核验，页面不设置制式版本入口。状态字段只是内容选择条件，不替代独立公开/图片证据与准入审核。
- **发布否决优先于正向状态。** `publish` / `authoritative` 出现时必须为布尔 `true`；`migration_candidate` 出现时必须为布尔 `false`；任何 `migration_status` 字段都表明仍携带迁移状态，不能进入生产（包括 `candidate-only`）。空值、字符串形式的真假也不当作授权。无这些字段的既有已发表稿兼容保留。过滤发生在身份解析及图片读取之前；被否决稿的独占资产不复制，失败/重同步也不残留旧资产。来源只剩否决稿时失败，而不是产出空的成功记录。
- `routeOverrides` 保留既有稳定路由（冰晕第 0、6 篇）；普通新章节无需人工登记。
- `guideUpgrades` 是已有外部导读升级全文的显式许可，绑定章号、旧 `routeId` 与原 `sourceId`。稿件的 `url` 必须与原人工来源 URL **逐字一致**。仅设相同路由或碰巧使用相同知乎 URL 不构成升级授权。
- 升级后无需本地导读壳文件，人工来源记录与显式升级许可、精确 URL 共同校验身份；冰晕第 0、6 篇仍保留本站导读；作者稿 H1 决定当前标题，历史来源记录及独立 `source-evidence.ts` 不被覆盖。原主题、阅读路径、关系和项目链接仍按旧作品 ID 解析。
- 系列作者稿必须属于站内存在的系列：系列可选自动 `authorFeed`（按来源系列过滤），也可使用已有人工章节目录。后者须包含该稿的 `contentSourceId`；单篇样板不补造未发表章节。writing-notes 共享源以显式路径白名单登记单篇与小系列，frontmatter 的 `routeId`、`sourceId`、可选 `seriesId` / `chapter` 必须逐字匹配；单篇没有 `seriesId` / `chapter`，面包屑返回文章索引，也不显示系列分页。

## 固定输入、链接与来源追溯

旧的 `WRITING_LAB_SOURCE_DIR` / `WRITING_LAB_SOURCE_SHA` 仍专指冰晕。多来源可用 `WRITING_LAB_CHECKOUTS`，JSON 对象的键必须已在准入表内：

```sh
# 以下仅说明结构；不要把占位符作为真实来源配置。
WRITING_LAB_CHECKOUTS='{"<已登记来源ID>":{"directory":"<干净检出目录>","sha":"<40位提交SHA>"}}' npm run build
```

环境变量只能选择检出位置与提交，不能登记或发现新来源。检出必须干净，`origin` 必须匹配准入表的 HTTPS URL（允许 `.git` 后缀）；SSH origin 请使用另一个 HTTPS 检出，不修改原始写作仓。准入表声明 `pinnedSha` 时，任何检出位置与 SHA 都必须符合该完整小写 40 位 SHA，环境变量不能覆盖它。未给目录时，仅从已登记的仓库拉取锁定或指定 SHA；未锁定且未指定 SHA 时解析其 `main`。**复验务必为每个来源同时固定目录与 SHA，并在 check/build/test:site 使用相同输入。**

同步器核对稿件与提交 blob、图片 blob 或 LFS OID/大小；拒绝未跟踪、符号链接和逃逸图片、外链图片以及不支持的媒体。只有整个来源集合成功后才交付生成目录；任一失败会清掉本轮及陈旧生成物，不退回上一次成功全文。

阅读图由同一同步器自动生成响应式多尺寸，并与原件分开校验；原图 URL、字节和点击查看入口保持兼容。格式、选图、缓存失效与预览契约见[文章阅读图](reading-images.md)。

- `manifest.json.sources[]` 与公开 `/writing-lab/source.json.sources[]` 分别记录每个来源的仓库、系列、SHA；公开记录另含各来源篇数和资源数。
- 每篇记录 `manuscriptSourceId`、`seriesId`、`contentSourceId`、源路径/摘要哈希、固定提交的源稿 URL，以及图片源路径、SHA-256、字节数、原始尺寸与类型。
- 新来源图片位于 `/writing-lab-assets/<来源ID>/original/<内容哈希>.<扩展名>`。冰晕已发表的 `/writing-lab-assets/original/…` 地址保持兼容。
- 顶层 `sourceSha` / `sourceRepository` 继续指向冰晕，供既有自动更新、部署新鲜度检查和 staleness 协议使用；**不能把这两个兼容字段当成全部来源的版本**。
- 无前缀 wikilink 的**稿件名**只解析本来源作者稿；既有人工导读的标题/路由名，以及已登记系列的显式 `aliases`，则是所有来源共享的受控别名（不是只限本来源）。同一标题、完整路径或显式别名指向两个路由直接失败；不同章节可以有同名文件，短文件名有歧义时必须用完整源内路径，实际引用歧义短名会报错。未知词保持可读文本，不猜其他仓的同名稿。相对 Markdown 稿件链接只解析到本来源本轮已选择的稿件，保留 query/fragment；目标未选中则失败，不猜公开地址。独立单篇不能声明系列别名。历史 URL 在全部稿件和人工来源间检查冲突；冲突直接报错，不采用后写覆盖。
- 主来源 `ice-halos` 必须存在且仍为正式冰晕系列；缺失时在任何网络/来源读取前失败，并清除陈旧生成物。顶层兼容字段不可静默消失。
- 新来源图片扩展名按检测到的字节格式生成（如 `.jpg` 实为 PNG 则交付 `.png`）。已发表冰晕 URL 不改名；若发现其扩展名/内容不符则报错，不能悄悄改变既有地址。
- 已移除无运行时消费者的 `compatibilityRoutes`、`seriesAliases` 导出；路由身份仍只由 `manuscriptIdentity` 实现，别名解析仍只由同步器维护。

生成目录仍只读且不提交，不能靠手改生成稿修复来源问题。

## 共享作者仓的临时发布窗口

高山接入前的发布窗口曾将 `writing-notes.pinnedSha` 锁为 `cab61dde06c9bc3da503f80423f3be4005c5ab42`，隔离共享仓对 mountains-1 的修改和新增 published。该历史配置对应 writing-notes 9 篇、四源合计 31 篇；高山四篇接入配置移除了该字段，基线为 34 篇。此处记录 pin 机制，不断言线上当前版本。实际配置以部署的网站提交及公开来源记录为准；正式发布顺序见[高山与 Altiora](mountains-altiora-preview.md#正式发布顺序)。

- **启用**：兼容变更先经正常 PR 检查、合入与部署，再允许作者仓推进。默认本地同步、CI 一次检出、生成 manifest / source.json / blob URL，以及 Pages 锁内与部署后新鲜度判断均使用准入表目标。锁定源 main 前进不会被误判为需要反复刷新；网站 main 与未锁定源的过期 artifact 仍会被拒绝并请求最新构建。锁定提交不可获取、错误 origin、错误 SHA 均失败；身份、历史 URL、published veto、LFS 与资源校验照常执行。
- **日常漂移**：`source-staleness` 继续比较实际远端 main 与部署来源，按原 24 小时历史/祖先规则告警。锁定期的预期漂移仍可见；这条巡检不自动刷新，不据此取消锁定。源仓正常通知仍可触发一次构建，但部署 settle 不会因锁定源 main 漂移自行循环。
- **解除**：先通过实验公网验收及作者稿 PR/CI、公开 main 与 LFS 核查，再在最新网站 main 上准备完整专题接入 PR，核对共享仓当时所有 published 与准入路径/身份/历史 URL、系列目录和资源一起就绪，然后只删除 writing-notes 条目的 `pinnedSha`（不是改成 `main` 字符串）。无需修改环境变量、CI 或部署脚本，即恢复跟随 main。重跑无真实源环境的同步回归、同批四源 check/build/test:site 和 PR CI；只更新针对实际锁定配置的断言，保留通用 pin 机制测试。未知 published 或已登记 published directors-cut 缺失必须报错，不能靠扩大过滤规则绕过。
- **回退**：在最新网站 main 上用正常 PR 结合选择性 revert 与兼容 pin，保护其他已接入系列。历史 `cab61dd` 仅与相应旧版准入兼容，不能作为新版四篇准入的输入；共享源若已有其他交付，应选择同时兼容它们的已核验版本。具体步骤见[兼容回退](mountains-altiora-preview.md#兼容回退)。仅退页面而不恢复兼容 pin 会继续读取前进的作者仓；仅加旧 pin 会触发缺稿失败。不要强推、重置作者仓、裸删必要锁定或重跑旧 artifact。

本地复验（依赖 `.nvmrc`、git-lfs；临时目录放台账 artifacts）：

```sh
nvm use
npm ci
npm run test:content
# 无环境变量也会遵循准入表；固定一次检出用于同批完整复验：
node --input-type=module -e 'import { checkoutManuscriptSources } from "./scripts/checkout-manuscript-sources.mjs"; import { writeFile } from "node:fs/promises"; const { checkouts, snapshots } = await checkoutManuscriptSources(process.argv[1]); await writeFile(process.argv[2], JSON.stringify({ checkouts, snapshots }, null, 2));' "$ARTIFACTS/checkouts" "$ARTIFACTS/sources.json"
WRITING_LAB_CHECKOUTS="$(node --input-type=module -e 'import { readFile } from "node:fs/promises"; console.log(JSON.stringify(JSON.parse(await readFile(process.argv[1])).checkouts));' "$ARTIFACTS/sources.json")" npm run check
# build 和 test:site 使用同一 WRITING_LAB_CHECKOUTS 值。
```

`pinned-revision.test.mjs` 用隔离合成 Git 仓真实推进 main，验证默认同步仍取旧 blob/来源、解除后跟随 main、未登记 published 恢复失败、错误来源/版本失败；同套测试覆盖 CI 快照、部署前后不循环、未锁定源推进、网站 main 过时及日常真实漂移。测试不编辑真实作者仓或共享 Git 配置。

## 可复跑的本地演练

依赖只需本站正常开发依赖和 git，不读取 Writing-Lab、vault 或其他工作树，不访问虚构的远端。样例使用保留域名 `example.test`、自建临时 git 历史、合成文字与自行生成的几何 SVG（非研究图）。

```sh
nvm use
npm ci
npm run test:content
# OUTPUT 是既有父目录下一个尚不存在的目录；请放在本地忽略的台账 artifacts 内。
node scripts/drill-manuscript-source.mjs --output "$OUTPUT"
```

脚本创建独立的 `guide/`、`full/` 站点副本，分别运行 `check`、`build`、`test:site:structure`，保留每个命令日志与 `evidence.json`。`guide/` 不登记第二来源，原地址保持导读；`full/` 仅在副本中登记合成系列第 03 章，在同一原址展示合成全文，并与合成冰晕第 03 章共存。两份站点都复用当前本站依赖，不是 git worktree；不要发布演练副本。

```sh
npm --prefix "$OUTPUT/full" run preview -- --port 4322
npm --prefix "$OUTPUT/guide" run preview -- --port 4323
# Astro 7 预览为后台服务，验完分别停止：
npm --prefix "$OUTPUT/full" run preview -- stop
npm --prefix "$OUTPUT/guide" run preview -- stop
```

演练在隔离副本中使用合成导读替换正式稿，不修改实际生成稿。浏览器复核两端的 `/writing/articles/spectral-rendering/`：桌面 1440px、窄屏 390px（另探 320px）。核原导读、全文/外部边界、行内和独立公式、图片完整显示及原图、后台源稿固定 SHA、移动目录锚点、返回本系列再进入第 03 章，以及 Cerulea / Umbrelume 两项目关联。保留截图与 DOM/链接探针；无横向溢出不等于人工审美验收。本地 Chromium 不代表真机 Safari/WebKit 已验收。

`test:content` 常驻用例还覆盖：同名同号隔离、独立源提交前进、重复路由、历史 URL 冲突、未授权导读替换、未知源、错误 origin/SHA、草稿和 note、失败后无陈旧产物，以及现有数学转换/LFS/新增冰晕章节/部署协议。`test:site` 继续独立核对页面与目录声明，且用隔离反例和新增章节/番外正例检查闸门。

## 将来接入更多来源的最少步骤

1. **先获得公开和接入授权。** 核对真实仓库公开状态、固定提交、作者稿 frontmatter、图片公开依据；不从正在并行的工作树或私人 vault 直接发布。
2. 在准入表加真实来源与系列身份；若升级已有导读，显式绑定 route/source 身份，历史 URL 不变。不得将这一步直接套到已经在本站维护的正式稿：编辑源切换需先停止旧源的并行编辑并核对所有引用。使用真实系列目录，不复制演练中的虚构系列。
3. CI 的 `checkout-manuscript-sources.mjs` 已从准入表固定全部来源（HTTPS GitHub 仓），通过 `WRITING_LAB_CHECKOUTS` 让同批检查和构建复用每源同一目录/SHA。Pages 锁内及部署后比较完整来源向量，日常 staleness 也按每仓自己的历史判定；常驻反例覆盖非冰晕来源前进和缺失来源。新增仓仍须接好原文档中的自动通知并验证真实 CI，不要把本地测试通过写成远端发布已完成。
4. 使用真实输入重跑 `npm run check`、`npm run build`、`npm run test:site` 和上述桌面/窄屏浏览器复核；记录每个源 SHA 与站点版本。正常 `npm run test:content` 无需真实源环境变量。确认冰晕全部现有篇目、旧地址、阅读路径和两项目关联仍在，再按正常 PR/部署流程发布并做公网复验。

生产来源未就绪时无需任何占位登记，保持当前导读就是合法终态。未发表真实材料的本机验收走[隔离私有预览](local-manuscript-preview.md)，不使用上述生产准入步骤，也不修改生产白名单。

## 三源迁移与富图注（2026-12-24）

历法迁移基线 `ba6b9523045c2a88857e41211837eb7b4914b196`；writing-notes 基线 `cab61dde06c9bc3da503f80423f3be4005c5ab42`，这是迁移时的固定输入，不代表后续公开 main。历史临时锁定及其解除见上文发布窗口；高山后续采用共享作者源的精确身份 authorFeed，发布依赖见[专题说明](mountains-altiora-preview.md)。历法只接受五个登记路径，`authorFeed` 自动排序；颜色三章保留人工系列目录。14 条人工来源与独立 SHA-256 证据保持原样。

源稿中图片紧接下一行的强调图注转换为 figure、可点击完整图片与 figcaption，图注保留链接、粗体、代码及其他已支持的行内格式，文本与 URL 转义；不支持的节点或不安全链接直接失败。表格外无紧邻强调图注时保持冰晕既有 figure 字节结构。摘要、原发年月和修订日期从源稿进入 schema 与页面，不改原首发事实。

GFM 表格中的图片由同一转换链按语法树位置生成行内图片与原图链接，不插入空行或块级 figure。图片保留原始尺寸、完整画幅与替代文本；触控点击图片或“查看原图”、键盘 Tab/Enter 均可打开独立原图，无需 JavaScript。图片已有作者链接时保留该链接，另附原图入口，避免嵌套链接。属性中的管道符和换行额外编码，防止再次解析 GFM 时拆成新单元格。

表头不含图片、至少两列、每个正文单元格都只有一张图片（可含作者的图片链接）且行列完整时，转换器标记为图片对照表。阅读层使其在窄屏仍按等宽列并排、按原比例显示，不裁切、不拉伸；紧随表格的署名段落保留原文及链接，不合并或重复作单图图注。混合文字/数值与图片的表格、普通科学表格保持既有窄屏表内滚动规则。合成回归见 `tests/writing-lab/table-images.test.mjs`；支持转换与阅读不代表任何候选文章获得接入或发布授权。

`test:content` 使用隔离合成仓库，不依赖外仓环境变量；真实 14 篇的图数、数学、署名和日期检查迁到 `tests/site/*publication.test.mjs`，由 `test:site` 在同步构建后执行。

生产 `test:site` 在结构检查后还执行真实正文、迁移身份基线和隔离反例；合成演练仅运行 `test:site:structure` 与各自的端到端断言，不读取生产正文。合成站显式补齐人工内容网络所需的导读与历法目录，不访问外部仓库。冰晕 13 篇是必含基线，后续章与番外须匹配章号、路由和实际全文页；恰好 27 篇仅对迁移时固定的三 SHA 来源子集断言，独立新源不取消这项保护。


## 褶皱独立来源（2026-12-31）

`folds` 接入公开 `LoveDaisy/folds-notes`，来源/seriesId/routePrefix 同名，使用 authorFeed。基线 `af1df3f458757e587bd4b060c3ffe0cb605a4c90` 含四篇、33 项去重静图；新作不声明历史 URL 和 firstPublished，四章经同一转换器解析相对稿件链接、富图注与数学。此源跟随 main；褶皱接入时保持了 writing-notes 的 `cab61dd` 临时锁，高山后续解除见上文发布窗口。完整来源、计数、同批复验与外部 Pages 交付边界见[接入说明](folds-publication.md)。CI 和日常 staleness 已从同一准入表遍历四源；源仓通知安装与真实部署由 Owner 整合验收。

## 高山四篇接入（2026-12-31）

高山接入使用 writing-notes 精确白名单与 authorFeed，移除临时 pin，保留 pin 能力与通用回归。四源 34 篇、67 次高山图片引用/65 唯一内容、七个显式 H2，以及历史固定演练向量、正式发布和兼容回退均见[高山与 Altiora](mountains-altiora-preview.md)。历史输入不代表已公开合入或已部署；未知 published、已登记定稿缺失、错身份、错历史 URL、LFS 不实或章节目标变化仍直接失败。

`tests/writing-lab/standalone.test.mjs` 直接沿用真实 writing-notes 准入表，离线合成完整输入，再删除或过滤其中一篇高山稿；必须报 `Missing standalone manuscript: writing-notes (published directors-cut)`，清除旧 manifest、公开来源及资源，恢复输入后同步成功。此回归与真实四源构建互补，不以旧稿数量或第二份白名单替代准入机制。
