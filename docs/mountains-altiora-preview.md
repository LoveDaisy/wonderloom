# 寻找高山与 Altiora：来源、发布与回退

本文维护高山四篇的接入契约、发布顺序和回退方法，并保留 2026-12-31 隔离预览的固定输入。隔离站点 `3b5fa9f` 已通过预览评审；本地构建与跨站拦截演练不证明公网 DNS、TLS、实验部署或主站发布成功。正式实验地址为 <https://altiora.wonderloom.space/>。发布状态须由对应 PR、CI、Pages 部署和公网复验记录确认，不能由本文的接入说明推断。

## 输入与内容边界

高山四篇接入后的基线为四源 34 篇、五个系列：冰晕 13 篇、历法 5 篇、writing-notes 12 篇、folds 4 篇。高山接入前的 31 篇是历史基线，其中 writing-notes 为 9 篇；27 篇则是更早的三源迁移基线，不能用来描述本次接入结果。准入路径与身份只由 [`manuscript-sources.ts`](../src/data/manuscript-sources.ts) 维护，后续新增文章时以实际准入与生成清单核对。

四篇高山共 67 次图片引用、65 项唯一内容，正文、图注和原图只由作者源单向生成。跨篇复用普雷圣迪迪耶路灯照和大吉岭学校照；专题也引用第一篇同一个学校照生成地址，不保存第二份原件。大图按原比例显示，原图链接保持字节与 LFS OID/大小一致。

第一篇沿用 `/writing/articles/mountains-1/`、人工历史身份、2023-11 首发和知乎 `666675246` 的独立证据。二至四篇没有历史发表 URL / firstPublished，以本站为第一发表平台；`status: published` 是作者稿的准入条件，不是本站已经上线的证据。第一篇直接展示定稿，没有第零篇、独立旧版或重制开场；旧读者提示只在专题末尾。

隔离演练核对的 Altiora 研究契约来自 `LoveDaisy/Altiora` 的 `87ba11d9774e523d14a84909efac552da90d3b11`：`public/article-links.json` 的七个 ID 绑定原 H2，目录使用同一 ID；标题消失或歧义直接失败。`docs/article-source-links.json` 的 16 项研究链接仍由研究仓维护，站点不复制资料。章节末的本站实验旁注与正文分开，说明峰高、折射、站位间隔、填谷或角域差异，链接正式实验和方法页。文章第四篇的末节、强调、末三幅图位置及「窗框也拍进去吧。」后的源码留白保留。

## 历史固定输入与本地复跑

下表是 2026-12-31 预览演练的输入，不是生产 pin，也不声称这些版本仍为各仓公开 main：

| 来源 | 演练固定 SHA | 文章数 |
| --- | --- | --- |
| ice-halos | `5ef893bb4ab1c04083630fd758beb746da2e0f96` | 13 |
| calendar | `ba6b9523045c2a88857e41211837eb7b4914b196` | 5 |
| writing-notes | `423222b085cb5cc34cbb9fb5f445b0d3fb8c84a6` | 12 |
| folds | `af1df3f458757e587bd4b060c3ffe0cb605a4c90` | 4 |

使用 `.nvmrc`，不改系统默认 Node。固定目录必须干净、origin 是准入表 HTTPS 地址，SHA 与目录成对；结构见[固定输入说明](manuscript-sources.md#固定输入链接与来源追溯)。临时检出、日志、截图放到外部台账 artifacts，不提交个人路径、生成稿、测试导出或本地台账。

```sh
nvm use
npm ci
# 合成回归不注入真实来源环境。
npm run test:content
# SOURCES_JSON 保存上述四源的干净 checkout 及其 SHA，含 checkouts 对象。
export WRITING_LAB_CHECKOUTS="$(node -p 'JSON.stringify(require(process.argv[1]).checkouts)' "$SOURCES_JSON")"
npm run check
npm run build
npm run test:site
git diff --check
python3 -m http.server 4329 --bind 127.0.0.1 --directory dist
```

演练时 writing-notes 公开 main 的观测值为 `cab61dd`，候选定稿使用隔离输入 `423222b`。前者缺少已登记的后续高山稿，不能作为新版接入的生产输入。Owner 已用四源向量换入旧 `cab61dd` 实测：同步以 `Missing standalone manuscript: writing-notes (published directors-cut)` 失败且未生成清单。这条失败机制在 [`standalone.test.mjs`](../tests/writing-lab/standalone.test.mjs) 中有非联网回归：直接使用真实 writing-notes 准入表生成合成稿，在其余已发表稿仍存在时，删除一篇高山稿，或将其改为 draft、note、publish 否决，均须失败并清除旧清单、公开来源记录和资源；恢复正常输入后同步成功。不另设数量过滤器，也不允许静默退回旧正文。

另以 loopback 启动已验收的 Altiora 静态 export。浏览器可将 `https://wonderloom.space/**` 与 `https://altiora.wonderloom.space/**` 分别拦截到两个 loopback 服务，保留路径、query、hash；页面源链接不改成测试地址。逐个点击七个章节入口和实验页“文章”/方法页返回链接，检查落到真实 H2，记录映射边界。填谷/局部/山墙、贡嘎、南迦多站/六眼位和三山方法均需覆盖。此操作不访问生产 DNS，不说明公网资源、TLS 或部署就绪。

桌面与手机触控模拟需覆盖首页、探索、专题、项目、四篇连读和前后分页、两种目录、七锚点、图注和原图、数学、400/95 毫米并排署名、第三篇路灯、第四篇末三图与结尾留白；同时复核 folds 入口、正文和原有两条光学路径。截图与实际浏览器记录写台账，模拟触控不等同于真机 Safari 或作者审美验收。

## 正式发布顺序

以下是发布操作的前置闸；执行者须有相应远端授权，逐项保留真实证据。隔离演练的 SHA 和日志不能替代正式 main 上的取证。

1. **先验 Altiora 公网。** 核对真实域名的权威及公共 DNS、正常证书校验的 HTTPS、静态资源加载、桌面/窄屏交互、七个章节实验入口、文章与方法页反链，以及研究资料的 16 项链接和参数条件。记录实际研究版本、部署版本与响应，不用 loopback、路由拦截或定向 IP 代替公共解析和 TLS 证据。尚未上线的主站目标先核对 URL/锚点契约，完整跨站落点在主站发布后复验。
2. **再交付公开作者稿。** 通过 writing-notes 正常 PR 与 CI 合入定稿；核对公开 main 的真实 SHA、全部 published 稿件与本站准入的精确路径/身份/历史 URL，确认原图公开且 LFS 对象可获取、OID/大小一致。不能把本地 checkout 或 PR 分支当成公开 main。旧站的兼容 pin 应在这一步期间维持隔离；未知 published 直接失败，不扩大过滤规则绕过。
3. **在最新网站 main 上准备接入 PR。** 保留其他已合入系列，纳入高山接入并只删除 writing-notes 的 `pinnedSha` 字段；pin 能力、通用测试、历史身份、published veto、LFS 和 freshness 机制保留。按准入表对四源当时的公开目标一次固定检出，先运行不注入真实源环境的同步回归，再用同一向量运行 check/build/test:site，核对 34 篇基线与后续合法增量、来源与图片清单，并让真实 PR CI 通过。不要在 main 直接改动，也不以历史固定输入替代 CI 的公开输入。
4. **合入、Pages 与公网复验。** PR 合入后确认 main CI、Pages 部署成功及对应网站/四源 SHA；检查公开 `/writing-lab/source.json`、新路由、七个 H2、四篇连读、跨站往返和原图，并复核 folds、历法及原有光学路径。部署新鲜度检查必须通过；过期 artifact 不重放。将 PR/run/部署链接、来源向量、DNS/HTTPS/交互结果和时间写入发布验收记录后，才能声明该批公网验收完成。

## 兼容回退

未合入的接入候选可关闭 PR 并丢弃隔离分支；已发布版本通过最新网站 main 上的正常 PR 回退，沿用[部署与回退](deployment.md#失败诊断重新部署与回退)的检查与 Pages 流程。

回退前先核对目标网站准入与共享作者仓的兼容版本，再把专题接入的选择性 revert 与 writing-notes 的兼容 `pinnedSha` 放进同一 PR。历史旧版输入是 `cab61dde06c9bc3da503f80423f3be4005c5ab42`，仅当回退后准入路径和内容仍与它兼容时才能使用；它缺少新版高山二至四篇，不能只给新版准入补上这个 pin。若共享源已接入其他系列或新稿，应选择同时兼容这些交付的已核验提交，必要时收窄回退差异，保留并行系列与其他三源的登记和更新。不要整体恢复旧站快照或默认回退其他系列。

不注入真实源环境运行 test:content，再以同批四源运行 check/build/test:site，审核实际差异与来源向量；PR/CI 通过后再合入，确认 Pages 部署及回退路由、来源记录和并行系列的公网结果。仅退页面而不锁定兼容作者输入仍会读取前进的 main；仅恢复旧 pin 而不调整准入会按缺稿机制失败。不要强推或重置作者仓、修改 DNS、绕过 freshness 或重放旧 artifact 代替回退。
